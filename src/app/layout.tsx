import type { Metadata, Viewport } from 'next';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import './globals.css';
import 'katex/dist/katex.min.css';
import './mobile-app.css';
import { ProfileIdentityModalHost } from '@/components/account/ProfileIdentityModalHost';

export const metadata: Metadata = {
  title: 'Hình khối trong thực tiễn',
  description: 'Học hình học Khối 7-9 bằng quan sát, thao tác, dự đoán và kiểm chứng trên mô hình tương tác.',
  applicationName: 'Hình khối trong thực tiễn',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Hình khối trong thực tiễn',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f3f7fb',
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body>
        <a href="#main-content" className="skip-link">Bỏ qua đến nội dung chính</a>
        {children}
        <ProfileIdentityModalHost />
        <footer className="site-footer">
          <p>© 2026 Phan Thị Mai · Hình học tương tác dành cho Khối 7–9.</p>
          <nav aria-label="Thông tin pháp lý">
            <a href="/privacy">Quyền riêng tư</a>
            <a href="/terms">Điều khoản sử dụng</a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
