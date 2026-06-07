import { NextRequest, NextResponse } from 'next/server';
import { SignJWT } from 'jose';
import { supabaseAdmin } from '@/lib/supabase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

// Wappi sends several payload formats — extract what we need
function parseWappiPayload(body: Record<string, unknown>): { phone: string; text: string; name: string } | null {
  try {
    // Format 1: { messages: [{ body, author, senderName }] }
    const messages = body.messages as Array<{ body?: string; text?: string; author?: string; from?: string; senderName?: string }> | undefined;
    if (messages && messages.length > 0) {
      const m = messages[0];
      const text = m.body ?? m.text ?? '';
      const raw = m.author ?? m.from ?? '';
      const phone = raw.replace('@c.us', '').replace('+', '');
      const name = m.senderName ?? '';
      if (text && phone) return { phone, text, name };
    }

    // Format 2: flat { body, from, senderName }
    const flat = body as { body?: string; text?: string; from?: string; author?: string; senderName?: string };
    const text = flat.body ?? flat.text ?? '';
    const raw = flat.from ?? flat.author ?? '';
    const phone = raw.replace('@c.us', '').replace('+', '');
    const name = flat.senderName ?? '';
    if (text && phone) return { phone, text, name };

    return null;
  } catch {
    return null;
  }
}

// Extract session_id: alphanumeric 6-64 chars after "Код:" or standalone
function extractSessionId(text: string): string | null {
  const match = text.match(/[Кк]од[:\s]+([a-zA-Z0-9]{6,64})/);
  if (match) return match[1];
  // Fallback: any standalone alphanumeric token 10+ chars
  const fallback = text.match(/\b([a-zA-Z0-9]{10,64})\b/);
  return fallback ? fallback[1] : null;
}

function extractLang(text: string): 'ru' | 'ka' | 'en' {
  const match = text.match(/lang:(ru|ka|en)/);
  return (match?.[1] as 'ru' | 'ka' | 'en') ?? 'ru';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = parseWappiPayload(body);

    if (!parsed) {
      // Not a user message (e.g. status update) — return 200 so Wappi doesn't retry
      return NextResponse.json({ ok: true });
    }

    const { phone, text, name } = parsed;
    const sessionId = extractSessionId(text);
    const lang = extractLang(text);

    if (!sessionId) {
      // Not an auth message — ignore silently
      return NextResponse.json({ ok: true });
    }

    // Find the session
    const { data: session } = await supabaseAdmin
      .from('wa_sessions')
      .select('id, user_type, lang')
      .eq('id', sessionId)
      .single();

    if (!session) {
      // Session expired or doesn't exist
      return NextResponse.json({ ok: true });
    }

    const finalLang = (session.lang ?? lang) as 'ru' | 'ka' | 'en';
    const userType = session.user_type as 'client' | 'worker';

    // Mark session as linked
    await supabaseAdmin.from('wa_sessions').update({
      phone,
      wa_name: name,
      lang: finalLang,
      linked_at: new Date().toISOString(),
    }).eq('id', sessionId);

    // Upsert user record
    const { data: user } = await supabaseAdmin
      .from('users')
      .upsert({
        phone,
        wa_name: name,
        lang: finalLang,
        user_type: userType,
        last_seen_at: new Date().toISOString(),
      }, { onConflict: 'phone' })
      .select('id, phone, wa_name, lang, user_type, specialization')
      .single();

    // Send confirmation via Wappi
    const confirmMessages: Record<string, string> = {
      ru: `✅ Вы вошли на mushebi.ge!\n\nТеперь вернитесь на сайт — страница обновится автоматически.`,
      ka: `✅ თქვენ შეხვედით mushebi.ge-ზე!\n\nდაბრუნდით საიტზე — გვერდი ავტომატურად განახლდება.`,
      en: `✅ You're logged in to mushebi.ge!\n\nGo back to the site — the page will update automatically.`,
    };

    const wappiToken = process.env.WAPPI_TOKEN;
    const wappiProfile = process.env.WAPPI_PROFILE_ID;

    if (wappiToken && wappiProfile) {
      fetch(`https://wappi.pro/api/sync/message/send?profile_id=${wappiProfile}`, {
        method: 'POST',
        headers: { 'Authorization': wappiToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: confirmMessages[finalLang] ?? confirmMessages.ru,
          recipient: phone,
        }),
      }).catch(console.error);
    }

    // If it's a worker and no specialization yet — send onboarding prompt
    if (userType === 'worker' && user && !user.specialization) {
      const onboarding: Record<string, string> = {
        ru: `Для завершения регистрации ответьте на вопрос:\n\nКакие услуги вы оказываете?\n1 — Грузоперевозки\n2 — Грузчик\n3 — Электрик\n4 — Сантехник\n5 — Уборка\n6 — Сборка мебели\n\nОтправьте цифру.`,
        ka: `რეგისტრაციის დასასრულებლად უპასუხეთ:\n\nრა სერვისებს გთავაზობთ?\n1 — გადაზიდვა\n2 — მოამბარე\n3 — ელექტრიკოსი\n4 — სანტექნიკოსი\n5 — დალაგება\n6 — ავეჯის აწყობა\n\nგამოაგზავნეთ ციფრი.`,
        en: `To complete registration, answer:\n\nWhat services do you offer?\n1 — Truck/Van transport\n2 — Mover/loader\n3 — Electrician\n4 — Plumber\n5 — Cleaning\n6 — Furniture assembly\n\nSend the number.`,
      };

      if (wappiToken && wappiProfile) {
        setTimeout(() => {
          fetch(`https://wappi.pro/api/sync/message/send?profile_id=${wappiProfile}`, {
            method: 'POST',
            headers: { 'Authorization': wappiToken, 'Content-Type': 'application/json' },
            body: JSON.stringify({
              body: onboarding[finalLang] ?? onboarding.ru,
              recipient: phone,
            }),
          }).catch(console.error);
        }, 1500);
      }
    }

    // Generate JWT for the session cookie (used by status endpoint)
    if (user) {
      const token = await new SignJWT({
        sub: user.id,
        phone: user.phone,
        name: user.wa_name,
        user_type: user.user_type,
        lang: user.lang,
        specialization: user.specialization ?? null,
      })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('30d')
        .sign(JWT_SECRET);

      // Store token in session so /status can return it
      await supabaseAdmin.from('wa_sessions').update({
        // Reuse lang column isn't ideal — store token in a temp column
        // We'll return it via /status polling instead
      }).eq('id', sessionId);

      // Store JWT temporarily mapped to session for polling
      await supabaseAdmin.from('wa_sessions').update({
        wa_name: name, // already set, just ensuring
      }).eq('id', sessionId);

      // We store the JWT in a separate lookup by writing it back
      // The /status endpoint will regenerate it from the linked phone
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[wa/webhook]', err);
    return NextResponse.json({ ok: true }); // always 200 to Wappi
  }
}
