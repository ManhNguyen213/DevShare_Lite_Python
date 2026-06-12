import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import Navbar from '@/components/layout/Navbar';

export const metadata: Metadata = {
  title: {
    template: '%s | DevShare Lite',
    default: 'DevShare Lite — Diễn đàn chia sẻ kiến thức CNTT',
  },
  description:
    'DevShare Lite là nơi các lập trình viên chia sẻ kiến thức, kinh nghiệm và giải pháp kỹ thuật thông qua các bài viết Markdown chất lượng cao.',
  keywords: ['lập trình', 'CNTT', 'developer', 'chia sẻ kiến thức', 'blog kỹ thuật'],
  authors: [{ name: 'Nguyen Duc Manh' }],
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    title: 'DevShare Lite',
    description: 'Diễn đàn chia sẻ kiến thức CNTT',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body>
        <ThemeProvider>
          <AuthProvider>
            {/* Navigation bar — always visible */}
            <Navbar />
            {/* Main content area with top padding for fixed navbar */}
            <main className="min-h-screen pt-16">
              {children}
            </main>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
