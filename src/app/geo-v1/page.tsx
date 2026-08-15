import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { GeoGebraTutor } from '@/components/geogebra/GeoGebraTutor';
import { areLegacyToolsEnabled } from '@/core/config/legacyTools';

export default function GeoV1Page() {
  if (!areLegacyToolsEnabled()) redirect('/dashboard');

  return (
    <div className="min-h-dvh">
      <Suspense>
        <GeoGebraTutor />
      </Suspense>
      <footer className="px-4 pb-8 pt-2 text-center text-xs text-[var(--color-ink)]/40">
        MxBot · Giải thích Toán bằng tiếng Việt
      </footer>
    </div>
  );
}
