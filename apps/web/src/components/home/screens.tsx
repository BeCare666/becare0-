'use client';

import { Pause, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';

/** Une image : numéro du fichier, puis zoom et point visé (en %), comme une caméra qui s'approche de l'action. */
export type Frame = [n: number, zoom?: number, x?: number, y?: number];
export const SCENES = {
  diagnostic: [[1, 1.25, 0, 60], [2, 1.25, 0, 60], [3], [4, 1.2, 0, 40]],
  devis: [[1], [2, 1.5, 100, 0], [3, 1.5, 100, 0]],
  espace: [[1], [2, 1.5, 0, 55], [3, 1.5, 0, 55], [4]],
  pilotage: [[1], [2], [3, 1.25, 60, 60]],
} satisfies Record<string, Frame[]>;
export type Scene = keyof typeof SCENES;

/** Vrais écrans de la plateforme, enchaînés en boucle. À l'arrêt hors de l'écran, sur demande, ou si le visiteur limite les animations. */
export function Screens({ scene, lang, alt, pause, play, eager }: { scene: Scene; lang: string; alt: string; pause: string; play: string; eager?: boolean }) {
  const frames: Frame[] = SCENES[scene];
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // L'administration existe seulement en français.
  const file = (n: number) => `/plateforme/${scene}-${scene === 'pilotage' ? 'fr' : lang}-${n}.webp`;

  useEffect(() => { setOn(!matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.25 });
    if (box.current) o.observe(box.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!on || !seen) return;
    const t = setInterval(() => setAt((i) => (i + 1) % frames.length), 2600);
    return () => clearInterval(t);
  }, [on, seen, frames.length]);

  return (
    <div ref={box} className="overflow-hidden rounded-2xl border border-night-line bg-night-2 shadow-[0_40px_80px_-40px_rgb(0_0_0/.7)]">
      <div className="flex h-11 items-center justify-between pl-4 pr-1">
        <span aria-hidden className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-night-line" />)}</span>
        <button type="button" aria-label={on ? pause : play} onClick={() => setOn(!on)} className="grid h-11 w-11 place-items-center rounded-lg text-haze hover:text-mist">{on ? <Pause size={16} /> : <Play size={16} />}</button>
      </div>
      <div role="img" aria-label={alt} className="relative aspect-[8/5] overflow-hidden bg-mist">
        {frames.map(([n, zoom = 1, x = 50, y = 50], i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={n} src={file(n)} alt="" width={1680} height={1050} loading={eager && i === 0 ? 'eager' : 'lazy'} fetchPriority={eager && i === 0 ? 'high' : undefined}
            className={cn('absolute inset-0 h-full w-full transition-[opacity,transform] duration-700 ease-out', i === at ? 'opacity-100' : 'opacity-0')}
            style={{ transformOrigin: `${x}% ${y}%`, transform: i === at ? `scale(${zoom})` : 'scale(1)' }} />
        ))}
      </div>
    </div>
  );
}
