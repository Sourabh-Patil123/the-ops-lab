import './globals.css';
import type { Metadata } from 'next';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'The Ops Lab',
  description: 'Animated, narrated DevOps lessons: Linux, Networking, Git, Docker, Kubernetes, CI/CD, AWS, Terraform, Prometheus and Grafana.',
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
      <body>{children}<Footer /></body>
    </html>
  );
}
