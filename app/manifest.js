export default function manifest() {
  return {
    name: 'Closing Banks',
    short_name: 'Closing Banks',
    description:
      'Tracking how long it has been since the FDIC closed a bank, with a searchable ledger of every U.S. bank closure since 2000.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f9f8f5',
    theme_color: '#f9f8f5',
    icons: [
      {
        src: '/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/android-chrome-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/favicon-16x16.png',
        sizes: '16x16',
        type: 'image/png',
      },
      {
        src: '/favicon-32x32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
