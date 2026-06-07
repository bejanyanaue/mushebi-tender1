import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

export async function GET(req: NextRequest) {
  const token = req.cookies.get('driver_token')?.value;
  if (!token) {
    return NextResponse.json({ error: 'Не авторизован' }, { status: 401 });
  }
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return NextResponse.json({
      driver: {
        id: payload.sub,
        name: payload.name,
        phone: payload.phone,
        specialization: payload.specialization,
      },
    });
  } catch {
    return NextResponse.json({ error: 'Токен недействителен' }, { status: 401 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set('driver_token', '', { maxAge: 0, path: '/' });
  return res;
}
