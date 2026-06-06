'use client';

import { useState, useRef } from 'react';
import { supabaseBrowser } from '@/lib/supabase-browser';

interface Translations {
  title: string;
  subtitle: string;
  address_from: string;
  address_to: string;
  cargo: string;
  workers: string;
  vehicles: string;
  datetime: string;
  name: string;
  phone: string;
  media: string;
  media_hint: string;
  submit: string;
  submitting: string;
  success: string;
  success_hint: string;
  copy_link: string;
  copied: string;
  error_required: string;
  placeholder_from: string;
  placeholder_to: string;
  placeholder_cargo: string;
}

interface FormData {
  address_from: string;
  address_to: string;
  cargo_description: string;
  workers_needed: string;
  vehicles_needed: string;
  scheduled_at: string;
  client_name: string;
  client_phone: string;
}

const EMPTY: FormData = {
  address_from: '',
  address_to: '',
  cargo_description: '',
  workers_needed: '0',
  vehicles_needed: '1',
  scheduled_at: '',
  client_name: '',
  client_phone: '',
};

export default function TenderCreateClient({ t }: { t: Translations }) {
  const [form, setForm] = useState<FormData>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [clientUrl, setClientUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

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
    const { address_from, address_to, client_name, client_phone } = form;
    if (!address_from || !address_to || !client_name || !client_phone) {
      alert(t.error_required);
      return;
    }

    setSubmitting(true);
    try {
      const media_urls = await uploadFiles();

      const res = await fetch('/api/tender/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          workers_needed: Number(form.workers_needed),
          vehicles_needed: Number(form.vehicles_needed),
          scheduled_at: form.scheduled_at || undefined,
          media_urls: media_urls.length > 0 ? media_urls : undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        alert(json.error ?? 'Error');
        return;
      }
      setClientUrl(json.client_url);
      setForm(EMPTY);
      setFiles([]);
      setPreviews([]);
      setUploadProgress(0);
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
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (clientUrl) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center flex flex-col gap-4">
          <div className="text-5xl">🎉</div>
          <h2 className="text-2xl font-bold text-gray-900">{t.success}</h2>
          <p className="text-gray-500">{t.success_hint}</p>
          <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600 break-all border border-gray-200">
            {clientUrl}
          </div>
          <button
            onClick={copyLink}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-xl transition-colors"
          >
            {copied ? t.copied : t.copy_link}
          </button>
          <a
            href={clientUrl}
            className="text-orange-500 hover:underline text-sm"
          >
            Открыть страницу заказа →
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 to-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 shadow-sm px-4 py-5 text-center">
        <h1 className="text-2xl font-bold text-gray-900">🚛 {t.title}</h1>
        <p className="text-gray-500 text-sm mt-1">{t.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-4">

        {/* Адреса */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
          <Field label={t.address_from} required>
            <input
              type="text"
              placeholder={t.placeholder_from}
              value={form.address_from}
              onChange={(e) => setForm({ ...form, address_from: e.target.value })}
              required
              className={inputCls}
            />
          </Field>
          <Field label={t.address_to} required>
            <input
              type="text"
              placeholder={t.placeholder_to}
              value={form.address_to}
              onChange={(e) => setForm({ ...form, address_to: e.target.value })}
              required
              className={inputCls}
            />
          </Field>
          <Field label={t.cargo}>
            <input
              type="text"
              placeholder={t.placeholder_cargo}
              value={form.cargo_description}
              onChange={(e) => setForm({ ...form, cargo_description: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>

        {/* Детали */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label={t.workers}>
              <input
                type="number" min={0} max={20}
                value={form.workers_needed}
                onChange={(e) => setForm({ ...form, workers_needed: e.target.value })}
                className={inputCls}
              />
            </Field>
            <Field label={t.vehicles}>
              <input
                type="number" min={1} max={10}
                value={form.vehicles_needed}
                onChange={(e) => setForm({ ...form, vehicles_needed: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>
          <Field label={t.datetime}>
            <input
              type="datetime-local"
              value={form.scheduled_at}
              onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>

        {/* Контакт */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-4">
          <Field label={t.name} required>
            <input
              type="text"
              placeholder="Giorgi"
              value={form.client_name}
              onChange={(e) => setForm({ ...form, client_name: e.target.value })}
              required
              className={inputCls}
            />
          </Field>
          <Field label={t.phone} required>
            <input
              type="tel"
              placeholder="+995 5XX XXX XXX"
              value={form.client_phone}
              onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
              required
              className={inputCls}
            />
          </Field>
        </div>

        {/* Медиа */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 flex flex-col gap-3">
          <Field label={t.media}>
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-orange-300 hover:bg-orange-50 transition-colors"
            >
              <div className="text-3xl mb-2">📷</div>
              <p className="text-sm text-gray-500">{t.media_hint}</p>
              <p className="text-xs text-gray-400 mt-1">{files.length > 0 ? `${files.length} файл(ов) выбрано` : 'JPG, PNG, MP4...'}</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFiles}
              className="hidden"
            />
          </Field>

          {/* Превью */}
          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((src, i) => (
                files[i]?.type.startsWith('video') ? (
                  <video key={i} src={src} className="w-full h-24 object-cover rounded-lg" muted />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt="" className="w-full h-24 object-cover rounded-lg" />
                )
              ))}
            </div>
          )}

          {/* Прогресс загрузки */}
          {submitting && files.length > 0 && uploadProgress < 100 && (
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="bg-orange-400 h-2 rounded-full transition-all"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl text-lg transition-colors shadow-md"
        >
          {submitting ? t.submitting : t.submit}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-semibold text-gray-700">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputCls = 'border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-900 w-full focus:outline-none focus:ring-2 focus:ring-orange-300 transition-shadow bg-gray-50';
