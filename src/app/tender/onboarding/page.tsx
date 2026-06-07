import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';
import { redirect } from 'next/navigation';
import OnboardingClient from './OnboardingClient';

export const metadata: Metadata = { robots: { index: false, follow: false } };

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET ?? 'tender-driver-secret-change-in-production'
);

export default async function OnboardingPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get('user_token')?.value;

  if (!token) redirect('/tender/login');

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (payload.specialization) redirect('/tender/dashboard');
    return (
      <OnboardingClient
        userId={payload.sub as string}
        name={(payload.name as string) ?? ''}
        lang={(payload.lang as 'ru' | 'ka' | 'en') ?? 'ru'}
      />
    );
  } catch {
    redirect('/tender/login');
  }
}
