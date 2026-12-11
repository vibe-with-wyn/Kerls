import { MutableRefObject, useEffect, useRef } from 'react';

interface TwilightOceanCanvasProps {
  isPlaying: boolean;
  audioEnergyRef: MutableRefObject<number>;
}

type StarVariant = 'fourA' | 'fourB' | 'six' | 'starlet';
type MoteTint = 'cobalt' | 'mist' | 'amber';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  swayFreq: number;
  depth: number;
  variant: StarVariant;
  tint: MoteTint;
}

/**
 * Pre-renders an authentic astrophotography / telescope diffraction-spike star sprite
 * (soft atmospheric aura + concave needle-tapered diffraction rays + hot white core)
 * onto an offscreen canvas so zero basic circles appear and per-frame cost stays tiny.
 */
function createDiffractionStarSprite(
  rgb: string,
  variant: StarVariant
): HTMLCanvasElement {
  const size = 64;
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const octx = off.getContext('2d');
  if (!octx) return off;

  const half = size / 2;
  octx.globalCompositeOperation = 'lighter';

  // 1. Tight, minimal aura (keeps small stars crisp without fuzzy haze)
  const auraRadius = variant === 'starlet' ? half * 0.24 : half * 0.3;
  const aura = octx.createRadialGradient(half, half, 0, half, half, auraRadius);
  aura.addColorStop(0, `rgba(${rgb}, 0.32)`);
  aura.addColorStop(0.4, `rgba(${rgb}, 0.11)`);
  aura.addColorStop(1, `rgba(${rgb}, 0)`);
  octx.fillStyle = aura;
  octx.beginPath();
  octx.arc(half, half, auraRadius, 0, Math.PI * 2);
  octx.fill();

  // 2. Concave needle-tapered diffraction spikes
  const rays: Array<{ angle: number; lenScale: number; intensity: number }> =
    variant === 'six'
      ? [
          { angle: -0.28, lenScale: 0.96, intensity: 1 },
          { angle: -0.28 + Math.PI / 2, lenScale: 0.96, intensity: 1 },
          { angle: -0.28 + Math.PI / 4, lenScale: 0.66, intensity: 0.68 },
          { angle: -0.28 - Math.PI / 4, lenScale: 0.52, intensity: 0.5 },
        ]
      : variant === 'fourB'
        ? [
            { angle: -0.22, lenScale: 0.95, intensity: 1 },
            { angle: -0.22 + Math.PI / 2, lenScale: 0.92, intensity: 0.96 },
          ]
        : variant === 'starlet'
          ? [
              { angle: 0.16, lenScale: 0.76, intensity: 0.88 },
              { angle: 0.16 + Math.PI / 2, lenScale: 0.74, intensity: 0.86 },
            ]
          : [
              { angle: 0.11, lenScale: 0.96, intensity: 1 },
              { angle: 0.11 + Math.PI / 2, lenScale: 0.94, intensity: 0.98 },
            ];

  for (const ray of rays) {
    const rayLen = half * ray.lenScale;
    const waist = (variant === 'starlet' ? 1.55 : 2.0) * ray.intensity;

    octx.save();
    octx.translate(half, half);
    octx.rotate(ray.angle);

    // High-clarity diffraction ray with sharp concave taper
    const rayGrad = octx.createLinearGradient(-rayLen, 0, rayLen, 0);
    rayGrad.addColorStop(0, `rgba(${rgb}, 0)`);
    rayGrad.addColorStop(0.14, `rgba(${rgb}, ${(0.24 * ray.intensity).toFixed(3)})`);
    rayGrad.addColorStop(0.4, `rgba(${rgb}, ${(0.78 * ray.intensity).toFixed(3)})`);
    rayGrad.addColorStop(0.5, `rgba(255, 255, 255, 1)`);
    rayGrad.addColorStop(0.6, `rgba(${rgb}, ${(0.78 * ray.intensity).toFixed(3)})`);
    rayGrad.addColorStop(0.86, `rgba(${rgb}, ${(0.24 * ray.intensity).toFixed(3)})`);
    rayGrad.addColorStop(1, `rgba(${rgb}, 0)`);

    octx.fillStyle = rayGrad;
    octx.beginPath();
    octx.moveTo(-rayLen, 0);
    octx.quadraticCurveTo(-rayLen * 0.1, -waist * 0.24, 0, -waist);
    octx.quadraticCurveTo(rayLen * 0.1, -waist * 0.24, rayLen, 0);
    octx.quadraticCurveTo(rayLen * 0.1, waist * 0.24, 0, waist);
    octx.quadraticCurveTo(-rayLen * 0.1, waist * 0.24, -rayLen, 0);
    octx.closePath();
    octx.fill();

    // Crisp bright white optical filament down the spike center so small stars stay razor-clear
    const coreLen = rayLen * 0.9;
    const filGrad = octx.createLinearGradient(-coreLen, 0, coreLen, 0);
    filGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    filGrad.addColorStop(0.26, `rgba(255, 255, 255, ${(0.55 * ray.intensity).toFixed(3)})`);
    filGrad.addColorStop(0.5, `rgba(255, 255, 255, 1)`);
    filGrad.addColorStop(0.74, `rgba(255, 255, 255, ${(0.55 * ray.intensity).toFixed(3)})`);
    filGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    octx.strokeStyle = filGrad;
    octx.lineWidth = 1.15;
    octx.beginPath();
    octx.moveTo(-coreLen, 0);
    octx.lineTo(coreLen, 0);
    octx.stroke();

    octx.restore();
  }

  // 3. Punchy pinpoint white star core
  const coreRadius = variant === 'starlet' ? half * 0.14 : half * 0.16;
  const core = octx.createRadialGradient(half, half, 0, half, half, coreRadius);
  core.addColorStop(0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.52, 'rgba(255, 255, 255, 0.98)');
  core.addColorStop(0.8, `rgba(${rgb}, 0.65)`);
  core.addColorStop(1, `rgba(${rgb}, 0)`);
  octx.fillStyle = core;
  octx.beginPath();
  octx.arc(half, half, coreRadius, 0, Math.PI * 2);
  octx.fill();

  return off;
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
    let smoothPtrX = window.innerWidth * 0.5;
    let smoothPtrY = window.innerHeight * 0.5;
    let ptrStrength = 0;

    const tintRgbs: Record<MoteTint, string> = {
      mist: '220, 232, 250',
      cobalt: '82, 146, 255',
      amber: '232, 146, 98',
    };

    const variants: StarVariant[] = ['fourA', 'fourB', 'six', 'starlet'];
    const starSprites = {} as Record<MoteTint, Record<StarVariant, HTMLCanvasElement>>;
    (['mist', 'cobalt', 'amber'] as MoteTint[]).forEach((tint) => {
      starSprites[tint] = {
        fourA: createDiffractionStarSprite(tintRgbs[tint], 'fourA'),
        fourB: createDiffractionStarSprite(tintRgbs[tint], 'fourB'),
        six: createDiffractionStarSprite(tintRgbs[tint], 'six'),
        starlet: createDiffractionStarSprite(tintRgbs[tint], 'starlet'),
      };
    });

    const motes: Mote[] = Array.from({ length: 58 }, (_, i) => {
      // 15 hero diffraction stars, 22 mid 4-vane stars, 21 fine distant starlets
      const isHero = i < 15;
      const isMid = i >= 15 && i < 37;
      const depth = isHero ? 1.0 : isMid ? 0.68 : 0.4;
      const tint: MoteTint = i % 8 === 0 ? 'amber' : i % 3 === 0 ? 'cobalt' : 'mist';
      const variant: StarVariant = isHero
        ? i % 3 === 0
          ? 'six'
          : i % 2 === 0
            ? 'fourA'
            : 'fourB'
        : isMid
          ? variants[i % 2]
          : 'starlet';

      return {
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00007 * depth,
        vy: (-0.000025 - Math.random() * 0.00005) * (0.55 + depth * 0.65),
        size: isHero
          ? 18 + Math.random() * 9
          : isMid
            ? 11.5 + Math.random() * 5.5
            : 6.8 + Math.random() * 3.8,
        alpha: isHero
          ? 0.78 + Math.random() * 0.2
          : isMid
            ? 0.6 + Math.random() * 0.25
            : 0.44 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
        swayFreq: 0.35 + Math.random() * 0.35,
        depth,
        variant,
        tint,
      };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      smoothedEnergy += (targetEnergy - smoothedEnergy) * 0.045;

      const motionBoost = 1 + smoothedEnergy * 0.52;
      if (animate) {
        time += 0.0058 * motionBoost;
        if (pointerRef.current.active) {
          smoothPtrX += (pointerRef.current.x - smoothPtrX) * 0.065;
          smoothPtrY += (pointerRef.current.y - smoothPtrY) * 0.065;
          ptrStrength += (1 - ptrStrength) * 0.05;
        } else {
          ptrStrength += (0 - ptrStrength) * 0.035;
        }
      }

      // Silky edge-faded twilight horizon ripples (gently emphasized)
      for (let w = 0; w < 4; w++) {
        ctx.beginPath();
        const baseY = height * (0.74 + w * 0.054);
        const amp = (6.8 + w * 3.3) * (1 + smoothedEnergy * 1.3);
        for (let x = 0; x <= width; x += 12) {
          const y =
            baseY +
            Math.sin(x * 0.0036 + time * 0.82 + w * 1.4) * amp +
            Math.cos(x * 0.0017 - time * 0.48) * (2.8 + smoothedEnergy * 5.2);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const waveColor =
          w === 1
            ? '61, 126, 255'
            : w === 3
              ? '200, 62, 77'
              : '151, 174, 214';
        const waveAlpha =
          w === 1
            ? 0.125 + smoothedEnergy * 0.19
            : w === 3
              ? 0.068 + smoothedEnergy * 0.14
              : 0.072 + smoothedEnergy * 0.09;

        const edgeGrad = ctx.createLinearGradient(0, 0, width, 0);
        edgeGrad.addColorStop(0, `rgba(${waveColor}, 0)`);
        edgeGrad.addColorStop(0.12, `rgba(${waveColor}, ${waveAlpha.toFixed(3)})`);
        edgeGrad.addColorStop(0.88, `rgba(${waveColor}, ${waveAlpha.toFixed(3)})`);
        edgeGrad.addColorStop(1, `rgba(${waveColor}, 0)`);

        ctx.strokeStyle = `rgba(${waveColor}, ${(waveAlpha * 0.22).toFixed(3)})`;
        ctx.lineWidth = 3.6 + smoothedEnergy * 1.0;
        ctx.stroke();

        ctx.strokeStyle = edgeGrad;
        ctx.lineWidth = 1.15 + smoothedEnergy * 0.45;
        ctx.stroke();
      }

      // Layered optical bokeh & starlight motes with damped silk cursor wake
      for (const m of motes) {
        if (animate) {
          const breeze =
            Math.sin(time * m.swayFreq + m.phase) * 0.000028 +
            Math.cos(time * 0.22 + m.phase * 1.7) * 0.000014;
          m.x += (m.vx + breeze * m.depth) * motionBoost;
          m.y += m.vy * motionBoost;
          if (m.y < -0.06) m.y = 1.06;
          if (m.x < -0.06) m.x = 1.06;
          if (m.x > 1.06) m.x = -0.06;
        }

        let px = m.x * width;
        let py = m.y * height;

        if (ptrStrength > 0.01) {
          const dx = px - smoothPtrX;
          const dy = py - smoothPtrY;
          const distSq = dx * dx + dy * dy;
          if (distSq < 40000 && distSq > 1) {
            const dist = Math.sqrt(distSq);
            const t = (200 - dist) / 200;
            const push = t * t * 14 * m.depth * ptrStrength;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }

        // Smooth optical scintillation breathing on diffraction rays & star core
        const rawWave = Math.sin(time * 0.65 + m.phase);
        const breathe = animate ? 0.72 + 0.28 * (0.5 + 0.5 * rawWave) : 0.9;
        const drawSize =
          m.size * (0.94 + 0.12 * breathe) * (1 + smoothedEnergy * 0.22 * m.depth);
        const alpha = Math.min(
          1,
          (m.alpha + smoothedEnergy * 0.18) * breathe
        );

        const sprite = starSprites[m.tint][m.variant];
        const half = drawSize * 0.5;

        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, px - half, py - half, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;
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
      className="pointer-events-none fixed inset-0 z-0 opacity-100"
    />
  );
}
