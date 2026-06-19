'use client';

import { useState, useRef } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

interface Translations {
  title: string;
  subtitle: string;
  description_label: string;
  description_placeholder: string;
  phone_label: string;
  media_hint: string;
  submit: string;
  submitting: string;
  success: string;
  success_hint: string;
  copy_link: string;
  copied: string;
  open_order: string;
  error_required: string;
}

export default function TenderCreateClient({ t }: { t: Translations }) {
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [clientUrl, setClientUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Бюджет: 'market' = рынок предложит, 'fixed' = клиент ставит бюджет
  const [pricingMode, setPricingMode] = useState<'market' | 'fixed' | null>(null);
  const [budget, setBudget] = useState('');

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    setFiles(selected);
    setPreviews(selected.map((f) => URL.createObjectURL(f)));
  };

  const uploadFiles = async (): Promise<string[]> => {
    if (files.length === 0) return [];
    const urls: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabaseBrowser.storage
        .from('tender-media')
        .upload(path, file, { upsert: false });
      if (!error) {
        const { data } = supabaseBrowser.storage.from('tender-media').getPublicUrl(path);
        urls.push(data.publicUrl);
      }
      setUploadProgress(Math.round(((i + 1) / files.length) * 100));
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || !phone.trim()) {
      alert(t.error_required);
      return;
    }

    if (!pricingMode) {
      alert('Пожалуйста, выберите вариант ценообразования');
      return;
    }

    setSubmitting(true);
    try {
      const media_urls = await uploadFiles();
      const budgetVal = pricingMode === 'fixed' && budget ? parseInt(budget) : null;

      const res = await fetch('/api/tender/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address_from: '-',
          address_to: '-',
          cargo_description: description.trim(),
          client_name: 'Клиент',
          client_phone: phone.trim(),
          media_urls: media_urls.length > 0 ? media_urls : undefined,
          category: 'general',
          client_budget: budgetVal,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error ?? 'Error');
        return;
      }
      setClientUrl(json.client_url);
    } catch {
      alert('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = () => {
    if (!clientUrl) return;
    navigator.clipboard.writeText(clientUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  // ── Экран успеха ───────────────────────────────────────────────────────────
  if (clientUrl) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl p-8 max-w-sm w-full flex flex-col items-center gap-5 text-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center text-4xl">
            🎉
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{t.success}</h2>
            <p className="text-gray-500 text-sm mt-1">{t.success_hint}</p>
          </div>
          <div className="w-full bg-gray-50 rounded-2xl p-4 border border-gray-100 text-xs text-gray-500 break-all">
            {clientUrl}
          </div>
          <button
            onClick={copyLink}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-3.5 rounded-2xl transition-colors text-sm"
          >
            {copied ? t.copied : t.copy_link}
          </button>
          <a href={clientUrl} className="text-orange-500 text-sm hover:underline">
            {t.open_order} →
          </a>
        </div>
      </div>
    );
  }

  // ── Форма ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-gray-50 flex flex-col">
      {/* Header */}
      <div className="pt-10 pb-4 px-6 text-center">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{t.title}</h1>
        <p className="text-gray-500 mt-2 text-sm max-w-xs mx-auto">{t.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex-1 flex flex-col gap-4 max-w-lg w-full mx-auto px-4 pb-8 pt-2"
      >
        {/* Описание задачи — главное поле */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            {t.description_label} <span className="text-red-400">*</span>
          </label>
          <textarea
            rows={5}
            placeholder={t.description_placeholder}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-orange-300 transition-shadow leading-relaxed"
          />
        </div>

        {/* Бюджет */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-3">💰 Как определить цену?</p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setPricingMode('market')}
              className={`flex items-start gap-3 p-4 rounded-2xl border-2 text-left transition-all ${
                pricingMode === 'market'
                  ? 'border-orange-400 bg-orange-50'
                  : 'border-gray-100 hover:border-orange-200'
              }`}
            >
              <span className="text-2xl">🏆</span>
              <div>
                <p className="font-semibold text-gray-900 text-sm">Рынок предложит цену</p>
                <p className="text-xs text-gray-500 mt-0.5">Исполнители сами назовут стоимость — вы выберете лучшее предложение</p>
              </div>
              {pricingMode === 'market' && <span className="ml-auto text-orange-500 text-lg">✓</span>}
            </button>

            <button
              type="button"
              onClick={() => setPricingMode('fixed')}
              className={`flex items-start gap-3 p-4 rounded-2xl border-2 text-left transition-all ${
                pricingMode === 'fixed'
                  ? 'border-orange-400 bg-orange-50'
                  : 'border-gray-100 hover:border-orange-200'
              }`}
            >
              <span className="text-2xl">🎯</span>
              <div>
                <p className="font-semibold text-gray-900 text-sm">Укажу свой бюджет</p>
                <p className="text-xs text-gray-500 mt-0.5">Исполнители увидят ваш максимум и предложат в его рамках</p>
              </div>
              {pricingMode === 'fixed' && <span className="ml-auto text-orange-500 text-lg">✓</span>}
            </button>
          </div>

          {pricingMode === 'fixed' && (
            <div className="mt-3">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Максимальный бюджет (₾)</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  placeholder="например: 500"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-300"
                />
                <span className="text-gray-500 font-bold text-lg">₾</span>
              </div>
            </div>
          )}
        </div>

        {/* Телефон */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            {t.phone_label} <span className="text-red-400">*</span>
          </label>
          <input
            type="tel"
            placeholder="+995 5XX XXX XXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-300 transition-shadow"
          />
        </div>

        {/* Медиа */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3">
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-gray-200 rounded-2xl p-5 text-center cursor-pointer hover:border-orange-300 hover:bg-orange-50 transition-colors"
          >
            <div className="text-3xl mb-1">📷</div>
            <p className="text-sm font-medium text-gray-600">{t.media_hint}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {files.length > 0 ? `${files.length} файл(ов) прикреплено` : 'JPG · PNG · MP4'}
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={handleFiles}
            className="hidden"
          />

          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((src, i) =>
                files[i]?.type.startsWith('video') ? (
                  <video key={i} src={src} className="w-full h-24 object-cover rounded-xl" muted />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt="" className="w-full h-24 object-cover rounded-xl" />
                )
              )}
            </div>
          )}

          {submitting && files.length > 0 && uploadProgress < 100 && (
            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-orange-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-orange-500 hover:bg-orange-600 active:scale-95 disabled:bg-gray-300 text-white font-bold py-4 rounded-3xl text-base transition-all shadow-lg shadow-orange-200 mt-1"
        >
          {submitting ? t.submitting : t.submit}
        </button>
      </form>
    </div>
  );
}
