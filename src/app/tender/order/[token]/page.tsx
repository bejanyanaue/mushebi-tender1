import { Metadata } from 'next';
import TenderOrderClient from './TenderOrderClient';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

interface Props {
  params: Promise<{ token: string }>;
}

export default async function TenderOrderPage({ params }: Props) {
  const { token } = await params;
  return <TenderOrderClient token={token} />;
}
