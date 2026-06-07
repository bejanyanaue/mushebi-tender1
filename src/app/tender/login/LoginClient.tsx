'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

const WaLoginModal = dynamic(() => import('@/components/WaLoginModal'), { ssr: false });

export default function LoginClient() {
  const [modal, setModal] = useState<'client' | 'worker' | null>(null);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 w-full max-w-sm p-6">

        <div className="text-center mb-8">
          <span className="text-5xl">🛠️</span>
          <h1 className="text-2xl font-bold text-gray-900 mt-3">mushebi.ge</h1>
          <p className="text-gray-400 text-sm mt-1">Войдите через WhatsApp — без паролей</p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => setModal('client')}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold py-4 rounded-2xl transition-colors text-base flex items-center justify-center gap-2"
          >
            🔍 Я ищу мастера
          </button>
          <button
            onClick={() => setModal('worker')}
            className="w-full bg-white border-2 border-gray-200 hover:border-orange-300 text-gray-800 font-bold py-4 rounded-2xl transition-colors text-base flex items-center justify-center gap-2"
          >
            💼 Я мастер / исполнитель
          </button>
        </div>

        <p className="text-center text-gray-300 text-xs mt-6">
          Нажимая кнопку, вы соглашаетесь с правилами сервиса
        </p>
      </div>

      {modal && (
        <WaLoginModal
          userType={modal}
          lang="ru"
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
