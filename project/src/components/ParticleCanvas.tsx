import { useEffect, useImperativeHandle, useRef } from "react";
import type { Ref } from "react";

export interface ParticlesApi {
  burst: (x: number, y: number, opts?: { n?: number; colors?: string[]; power?: number }) => void;
}

interface P {
  x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; rot: number; vr: number; kind: 0 | 1;
}

export default function ParticleCanvas({ apiRef }: { apiRef: Ref<ParticlesApi> }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const parts = useRef<P[]>([]);
  const raf = useRef(0);
  const loopRef = useRef<() => void>(() => {});
  const last = useRef(0);

  useImperativeHandle(
    apiRef,
    () => ({
      burst(x, y, opts) {
        // Уважаем системную настройку уменьшения анимации.
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        const n = opts?.n ?? 8;
        const colors = opts?.colors ?? ["#ffd34e", "#ff9a1f", "#ffffff"];
        const power = opts?.power ?? 1;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = (90 + Math.random() * 260) * power;
          parts.current.push({
            x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90 * power,
            life: 0, max: 0.45 + Math.random() * 0.5, size: 1.4 + Math.random() * 2.4,
            color: colors[Math.floor(Math.random() * colors.length)], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
            kind: Math.random() < 0.3 ? 1 : 0,
          });
        }
        if (parts.current.length > 220) parts.current.splice(0, parts.current.length - 220);
        if (!raf.current) {
          last.current = performance.now();
          raf.current = requestAnimationFrame(loopRef.current);
        }
      },
    }),
    [],
  );

  useEffect(() => {
    const canvas = cv.current!;
    const ctx = canvas.getContext("2d")!;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.floor(r.width * dpr));
      canvas.height = Math.max(1, Math.floor(r.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    loopRef.current = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last.current) / 1000);
      last.current = now;
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      const ps = parts.current;
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.life += dt;
        if (p.life >= p.max) {
          ps.splice(i, 1);
          continue;
        }
        p.vy += 620 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const k = 1 - p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 1.4);
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        if (p.kind === 0) {
          ctx.lineWidth = p.size;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
          ctx.stroke();
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const s = p.size * 1.8 * (0.5 + k * 0.5);
          ctx.fillRect(-s / 2, -s / 2, s, s);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      raf.current = ps.length ? requestAnimationFrame(loopRef.current) : 0;
    };
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, []);

  return <canvas ref={cv} className="pointer-events-none absolute inset-0 z-20 h-full w-full" />;
}
