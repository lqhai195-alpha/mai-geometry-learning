import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hình học 3D - Phòng thí nghiệm hình học',
    short_name: 'Hình học 3D',
    description: 'Học hình học Khối 7-9 bằng mô hình tương tác và luyện tập theo tiến trình.',
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    background_color: '#f3f7fb',
    theme_color: '#f3f7fb',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  }
}
