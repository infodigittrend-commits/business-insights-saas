import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'رؤى الأعمال — تحليلات بالذكاء الاصطناعي',
  description:
    'قم برفع بيانات مبيعاتك أو عملياتك واحصل على رؤى مدعومة بالذكاء الاصطناعي لتنمية عملك.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="font-cairo">{children}</body>
    </html>
  );
}
