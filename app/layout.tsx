import type {Metadata} from 'next';
import {Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono} from 'next/font/google';
import './globals.css';
import {AuthProvider} from '@/components/auth/AuthProvider';
import {FloatingWhatsApp} from '@/components/public/FloatingWhatsApp';
import {MotionProvider} from '@/components/motion/MotionPrimitives';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
  ? process.env.APP_URL
  : 'https://www.adgodigital.co';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Digital Marketing Agency in Islamabad Pakistan | Adgo Digital',
    template: '%s | Adgo Digital',
  },
  description:
    'Adgo Digital is a leading Digital Marketing Agency Islamabad offering social media marketing, google ads & digital marketing services across Pakistan.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Digital Marketing Agency in Islamabad Pakistan | Adgo Digital',
    description:
      'Adgo Digital is a leading Digital Marketing Agency Islamabad offering social media marketing, google ads & digital marketing services across Pakistan.',
    type: 'website',
    siteName: 'Adgo Digital',
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Digital Marketing Agency in Islamabad Pakistan | Adgo Digital',
    description:
      'Adgo Digital is a leading Digital Marketing Agency Islamabad offering social media marketing, google ads & digital marketing services across Pakistan.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-white text-[#161412] antialiased selection:bg-[#B48453] selection:text-white" suppressHydrationWarning>
        <MotionProvider>
          <AuthProvider>
            {children}
            <FloatingWhatsApp />
          </AuthProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
