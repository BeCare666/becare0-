'use client';

import { BarChart3, CalendarCheck, Check, MessagesSquare, Mail, Pause, Play, ReceiptText, ShoppingCart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const ICONS = [Mail, ReceiptText, MessagesSquare, ShoppingCart, CalendarCheck, BarChart3];
const COUNT = 380;
type V3 = [number, number, number];

/** Sphère de points régulière, et les liens vers les voisins proches. Calculés une seule fois. */
function mesh() {
  const pts: V3[] = Array.from({ length: COUNT }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / COUNT, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  const links: [number, number][] = [];
  for (let i = 0; i < COUNT; i++) for (let j = i + 1; j < COUNT; j++) {
    const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2]);
    if (d < 0.2) links.push([i, j]);
  }
  return { pts, links };
}

/** Le réseau du héros : chaque tâche part d'une icône, entre dans la sphère, et l'icône revient cochée. */
export function Core({ alt, pause, play }: { alt: string; pause: string; play: string }) {
  const [on, setOn] = useState(true);
  const running = useRef(true);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const tiles = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => { running.current = on; }, [on]);
  useEffect(() => {
    const el = box.current, cv = canvas.current, g = cv?.getContext('2d');
    if (!el || !cv || !g) return;
    const { pts, links } = mesh();
    const proj = pts.map(() => ({ x: 0, y: 0, z: 0, hot: 0 }));
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) setOn(false);
    let w = 0, h = 0, t = 2, last = 0, raf = 0, seen = true, next = 2.4, turn = 0;
    let packets: { tile: number; t0: number }[] = [];
    let waves: { dir: V3; t0: number }[] = [];
    const done = ICONS.map(() => -9);
    const TRAVEL = 1.15;

    const orbit = (i: number, rx: number) => {
      const a = t * 0.2 + (i * Math.PI * 2) / ICONS.length, x = Math.cos(a), z = Math.sin(a);
      return { x: w / 2 + x * rx, y: h / 2 + (z * 0.36 - x * 0.16) * rx, z };
    };
    const draw = () => {
      const R = Math.min(w * 0.3, h * 0.36), rx = Math.min(w / 2 - 34, R * 2.15), cx = w / 2, cy = h / 2;
      g.clearRect(0, 0, w, h);
      // Lueur au cœur du réseau.
      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
      glow.addColorStop(0, 'rgba(255,74,23,.30)'); glow.addColorStop(0.45, 'rgba(255,74,23,.07)'); glow.addColorStop(1, 'rgba(255,74,23,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
      // Orbite des icônes.
      g.strokeStyle = 'rgba(169,188,200,.22)'; g.lineWidth = 1; g.beginPath();
      for (let k = 0; k <= 90; k++) { const a = (k / 90) * Math.PI * 2, x = cx + Math.cos(a) * rx, y = cy + (Math.sin(a) * 0.36 - Math.cos(a) * 0.16) * rx; if (k) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke();

      waves = waves.filter((v) => t - v.t0 < 2.2);
      const c = Math.cos(t * 0.28), s = Math.sin(t * 0.28), ct = Math.cos(0.38), st = Math.sin(0.38);
      pts.forEach(([x, y, z], i) => {
        const X = x * c + z * s, Z0 = z * c - x * s, Y = y * ct - Z0 * st, Z = y * st + Z0 * ct;
        let hot = 0;
        for (const v of waves) {
          const age = t - v.t0, ang = Math.acos(Math.max(-1, Math.min(1, X * v.dir[0] + Y * v.dir[1] + Z * v.dir[2])));
          hot = Math.max(hot, Math.exp(-((ang - age * 1.7) ** 2) / 0.035) * (1 - age / 2.2));
        }
        const r = R * (1 + hot * 0.16), p = 1 / (1 - Z * 0.22), q = proj[i];
        q.x = cx + X * r * p; q.y = cy + Y * r * p; q.z = Z; q.hot = hot;
      });
      // Liens, regroupés par profondeur pour limiter le nombre de tracés.
      for (let b = 0; b < 3; b++) {
        g.strokeStyle = `rgba(169,188,200,${[0.07, 0.17, 0.36][b]})`; g.lineWidth = 1; g.beginPath();
        for (const [i, j] of links) { const z = proj[i].z; if ((z < -0.3 ? 0 : z < 0.35 ? 1 : 2) !== b || proj[i].hot > 0.2) continue; g.moveTo(proj[i].x, proj[i].y); g.lineTo(proj[j].x, proj[j].y); }
        g.stroke();
      }
      g.strokeStyle = 'rgba(255,106,63,.85)'; g.lineWidth = 1.3; g.beginPath();
      for (const [i, j] of links) if (proj[i].hot > 0.2 && proj[i].z > -0.3) { g.moveTo(proj[i].x, proj[i].y); g.lineTo(proj[j].x, proj[j].y); }
      g.stroke();
      for (const q of proj) {
        const near = (q.z + 1) / 2, size = 0.7 + near * 1.5 + q.hot * 2.2;
        g.fillStyle = q.hot > 0.15 ? `rgba(255,106,63,${0.35 + near * 0.65})` : `rgba(243,246,247,${0.1 + near * 0.8})`;
        g.beginPath(); g.arc(q.x, q.y, size, 0, 7); g.fill();
      }
      // Tâches en route vers le cœur, avec leur traînée.
      for (const k of packets) {
        const a = orbit(k.tile, rx), f = (t - k.t0) / TRAVEL, mx = (a.x + cx) / 2, my = Math.min(a.y, cy) - R * 0.5;
        for (let n = 0; n < 16; n++) {
          const u = f - n * 0.018; if (u < 0 || u > 1) continue;
          const e = u * u * (3 - 2 * u), x = (1 - e) ** 2 * a.x + 2 * (1 - e) * e * mx + e * e * cx, y = (1 - e) ** 2 * a.y + 2 * (1 - e) * e * my + e * e * cy;
          g.fillStyle = `rgba(255,106,63,${1 - n / 16})`; g.beginPath(); g.arc(x, y, 4.2 * (1 - n / 18), 0, 7); g.fill();
        }
      }
      ICONS.forEach((_, i) => {
        const e = tiles.current[i]; if (!e) return;
        const o = orbit(i, rx), near = (o.z + 1) / 2;
        e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%) scale(${(0.74 + near * 0.38).toFixed(3)})`;
        e.style.opacity = (0.4 + near * 0.6).toFixed(2); e.style.zIndex = o.z > 0 ? '2' : '0';
        e.dataset.state = t - done[i] < 2.4 ? 'done' : packets.some((k) => k.tile === i) ? 'sent' : '';
      });
    };
    const step = () => {
      if (t > next) { packets.push({ tile: turn, t0: t }); turn = (turn + 5) % ICONS.length; next = t + 1.25; }
      packets = packets.filter((k) => {
        if (t - k.t0 < TRAVEL) return true;
        const R = Math.min(w * 0.3, h * 0.36), a = orbit(k.tile, Math.min(w / 2 - 34, R * 2.15)), x = a.x - w / 2, y = a.y - h / 2, z = a.z * R, n = Math.hypot(x, y, z) || 1;
        waves.push({ dir: [x / n, y / n, z / n], t0: t }); done[k.tile] = t + 0.5;
        return false;
      });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // 30 images par seconde sur petit écran, pour ménager la batterie.
      if (!seen || !running.current || (w < 600 && now - last < 30)) return;
      t += Math.min(0.05, (now - last) / 1000); last = now;
      step(); draw();
    };
    const size = new ResizeObserver(() => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = el.clientWidth; h = el.clientHeight; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    });
    size.observe(el);
    const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    view.observe(el);
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); size.disconnect(); view.disconnect(); };
  }, []);

  return (
    <div className="relative">
      <div ref={box} role="img" aria-label={alt} className="relative isolate aspect-square w-full sm:aspect-[8/5]">
        <svg aria-hidden viewBox="0 0 36 36" className="absolute left-1/2 top-1/2 z-0 h-[19%] -translate-x-1/2 -translate-y-1/2"><rect width="36" height="36" rx="9" fill="#FF4A17" /><path d="M12 21V9h7.2a4.5 4.5 0 0 1 0 9H12m7.2 0h1a4.75 4.75 0 0 1 0 9.5h-2.4" fill="none" stroke="#15222B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="27.3" r="2.7" fill="#15222B" /></svg>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 z-1 h-full w-full" />
        {ICONS.map((Icon, i) => (
          <span key={i} ref={(e) => { tiles.current[i] = e; }} aria-hidden className="group absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-2xl border border-haze/50 bg-night-2 text-mist opacity-0 transition-colors duration-300 data-[state=done]:border-flame data-[state=done]:bg-flame data-[state=sent]:border-flame data-[state=done]:text-night sm:h-16 sm:w-16">
            <Icon className="h-5 w-5 group-data-[state=done]:hidden sm:h-7 sm:w-7" strokeWidth={1.7} />
            <Check className="hidden h-5 w-5 group-data-[state=done]:block sm:h-7 sm:w-7" strokeWidth={2.6} />
          </span>
        ))}
      </div>
      <button type="button" aria-label={on ? pause : play} onClick={() => setOn(!on)} className="absolute bottom-0 right-0 z-3 grid h-11 w-11 place-items-center rounded-lg text-haze hover:text-mist">{on ? <Pause size={16} /> : <Play size={16} />}</button>
    </div>
  );
}
