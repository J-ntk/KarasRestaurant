import type { Metadata, Viewport } from 'next';
import { fontVars } from '../fonts';
import './admin.css';

export const metadata: Metadata = { title: 'Karas admin', robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: '#f4f1eb', width: 'device-width', initialScale: 1 };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body>{children}</body>
    </html>
  );
}
