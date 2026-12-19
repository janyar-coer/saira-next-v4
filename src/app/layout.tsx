import type { Metadata, Viewport } from 'next';
import './globals.css';

const SITE_URL = 'https://sairashop.ir';

export const metadata: Metadata = {
  title: 'SAIRA SHOP | فروشگاه آنلاین پوشاک و اکسسوری سایرا شاپ',
  description:
    'مجموعه‌ای منتخب از پوشاک، کفش، کیف و اکسسوری با طراحی مینیمال و کیفیت ماندگار در سایرا شاپ.',
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'SAIRA SHOP | فروشگاه آنلاین پوشاک و اکسسوری سایرا شاپ',
    description:
      'مجموعه‌ای منتخب از پوشاک، کفش، کیف و اکسسوری با طراحی مینیمال و کیفیت ماندگار در سایرا شاپ.',
    url: SITE_URL,
    siteName: 'سایرا شاپ',
    images: [
      {
        url: `${SITE_URL}/uploads/pic/og-image.webp`,
        width: 1200,
        height: 630,
        alt: 'سایرا شاپ',
      },
    ],
    locale: 'fa_IR',
    type: 'website',
  },
  icons: {
    icon: '/uploads/pic/favicon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#304b3d',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'سایرا شاپ',
    alternateName: 'SAIRA SHOP',
    url: SITE_URL,
    logo: `${SITE_URL}/uploads/pic/logo.webp`,
    sameAs: [SITE_URL],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'سایرا شاپ',
    alternateName: 'SAIRA SHOP',
    url: SITE_URL,
    inLanguage: 'fa-IR',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang="fa" dir="rtl">
      <head>
        <link
          rel="preload"
          href="/fonts/vazirmatn/Vazirmatn-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/vazirmatn/Vazirmatn-Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
  dangerouslySetInnerHTML={{
    __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }`,
  }}
/>
      </head>
      <body className="min-h-screen bg-[#f7f8f5] text-[#242722] antialiased selection:bg-[#304b3d] selection:text-white">
        {children}
      </body>
    </html>
  );
}
