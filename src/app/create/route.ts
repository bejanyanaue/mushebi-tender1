import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.redirect('https://mushebi.ge/ru/tender/create-client', { status: 302 });
}
