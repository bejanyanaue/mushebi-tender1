import '../globals.css';

export const metadata = {
  title: 'Создать заявку — mushebi.ge',
  description: 'Опубликуйте задачу и получите предложения от исполнителей',
};

export default function FeedLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka">
      <body>{children}</body>
    </html>
  );
}
