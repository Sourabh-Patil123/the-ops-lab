import './globals.css';
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import { SITE_URL, SITE_NAME, SITE_DESC, OG } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  description: SITE_DESC,
  applicationName: SITE_NAME,
  keywords: ['DevOps', 'Linux', 'Docker', 'Kubernetes', 'CI/CD', 'Jenkins', 'AWS', 'Terraform', 'Ansible', 'Prometheus', 'Grafana', 'Git', 'DevOps interview questions', 'learn DevOps'],
  openGraph: { type: 'website', siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESC, url: '/', locale: 'en_IN', images: [OG] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESC, images: ['/og.png'] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
        {/* apply the saved day/night choice before paint, so the page never flashes the wrong theme */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('opslab-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}" }} />
      </head>
      <body><a className="skip" href="#main">Skip to content</a>{children}<Footer /></body>
    </html>
  );
}
