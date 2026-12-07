import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'উত্তর পানবর হাফেজ নেছার উদ্দিন দারুসসুন্নাহ এতিমখানা — MMS',
    short_name: 'দারুসসুন্নাহ MMS',
    description:
      'Darus Sunnah Madrasa Management System for administrators, teachers, and guardians.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#F7F8F6',
    theme_color: '#0F6E52',
    lang: 'bn',
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
