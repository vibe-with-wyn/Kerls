import { MutableRefObject, useEffect, useRef } from 'react';

interface TwilightOceanCanvasProps {
  isPlaying: boolean;
  audioEnergyRef: MutableRefObject<number>;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  tint: 'cobalt' | 'mist' | 'rose';
}

export function TwilightOceanCanvas({
  isPlaying,
  audioEnergyRef,
}: TwilightOceanCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);
  const pointerRef = useRef({ x: -9999, y: -9999, active: false });

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let width = 0;
    let height = 0;
    let rafId = 0;
    let time = 0;
    let smoothedEnergy = 0;

    const motes: Mote[] = Array.from({ length: 36 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00011,
      vy: -0.00004 - Math.random() * 0.00009,
      radius: 1.0 + Math.random() * 1.85,
      alpha: 0.16 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      tint: i % 9 === 0 ? 'rose' : i % 3 === 0 ? 'cobalt' : 'mist',
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const targetEnergy = playingRef.current ? audioEnergyRef.current : 0;
      smoothedEnergy += (targetEnergy - smoothedEnergy) * 0.075;

      const motionBoost = 1 + smoothedEnergy * 0.72;
      if (animate) {
        time += 0.0072 * motionBoost;
      }

      // Gently emphasized twilight horizon ripples
      for (let w = 0; w < 4; w++) {
        ctx.beginPath();
        const baseY = height * (0.74 + w * 0.054);
        const amp = (6.2 + w * 3.1) * (1 + smoothedEnergy * 1.45);
        for (let x = 0; x <= width; x += 18) {
          const y =
            baseY +
            Math.sin(x * 0.0038 + time * 0.9 + w * 1.4) * amp +
            Math.cos(x * 0.0018 - time * 0.55) * (2.6 + smoothedEnergy * 6);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const waveColor =
          w === 1
            ? `61, 126, 255`
            : w === 3
              ? `200, 62, 77`
              : `151, 174, 214`;
        const waveAlpha =
          w === 1
            ? 0.095 + smoothedEnergy * 0.2
            : w === 3
              ? 0.052 + smoothedEnergy * 0.14
              : 0.055 + smoothedEnergy * 0.08;

        ctx.strokeStyle = `rgba(${waveColor}, ${(waveAlpha * 0.18).toFixed(3)})`;
        ctx.lineWidth = 2.8 + smoothedEnergy * 1.1;
        ctx.stroke();

        ctx.strokeStyle = `rgba(${waveColor}, ${waveAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.05 + smoothedEnergy * 0.5;
        ctx.stroke();
      }

      // Gently emphasized calm twilight bokeh & cursor wake
      for (const m of motes) {
        if (animate) {
          m.x += (m.vx + Math.sin(time * 0.55 + m.phase) * 0.000035) * motionBoost;
          m.y += m.vy * motionBoost;
          if (m.y < -0.05) m.y = 1.05;
          if (m.x < -0.05) m.x = 1.05;
          if (m.x > 1.05) m.x = -0.05;
        }

        let px = m.x * width;
        let py = m.y * height;

        if (animate && pointerRef.current.active) {
          const dx = px - pointerRef.current.x;
          const dy = py - pointerRef.current.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 32400 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const t = (180 - dist) / 180;
            const push = t * t * 12;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }

        const twinkle = animate ? 0.7 + 0.3 * Math.sin(time * 0.85 + m.phase) : 0.85;
        const reactiveRadius = m.radius * (1 + smoothedEnergy * 0.35);
        const alpha = Math.min(0.76, (m.alpha + smoothedEnergy * 0.2) * twinkle);

        const colorPrefix =
          m.tint === 'rose'
            ? '200, 62, 77'
            : m.tint === 'cobalt'
              ? '61, 126, 255'
              : '243, 245, 247';

        ctx.beginPath();
        ctx.arc(px, py, reactiveRadius * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colorPrefix}, ${(alpha * (m.tint === 'mist' ? 0.14 : 0.22)).toFixed(3)})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, reactiveRadius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${colorPrefix}, ${(alpha * (m.tint === 'mist' ? 0.62 : 0.92)).toFixed(3)})`;
        ctx.fill();
      }
    };

    const tick = () => {
      if (reducedMotion || document.hidden) return;
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      window.cancelAnimationFrame(rafId);
      if (reducedMotion) {
        drawFrame(false);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    if (reducedMotion) {
      drawFrame(false);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, [audioEnergyRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
    />
  );
}
