import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { redirect } from 'next/navigation';
import DashboardClient from './DashboardClient';

export const metadata: Metadata = { robots: { index: false, follow: false } };

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('driver_token')?.value;

  if (!token) redirect('/tender/login');

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    const lang = (payload.driver_language as string | undefined) ?? 'ru';
    const validLang = (['ru', 'ka', 'en'].includes(lang) ? lang : 'ru') as 'ru' | 'ka' | 'en';
    return (
      <DashboardClient
        driverId={payload.sub as string}
        driverName={payload.name as string}
        specialization={payload.specialization as string}
        driverLanguage={validLang}
      />
    );
  } catch {
    redirect('/tender/login');
  }
}
