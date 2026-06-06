import { Metadata } from 'next';
import AdminClient from './AdminClient';

export const metadata: Metadata = {
  title: 'Тендер — Админ-панель',
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminClient />;
}
