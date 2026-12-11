import React, { RefObject } from 'react';
import {
  MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export type MorphPreset =
  | 'heading'
  | 'left'
  | 'right'
  | 'stage'
  | 'card-left'
  | 'card-center'
  | 'card-right';

interface PresetVector {
  x: number;
  y: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  minOpacity: number;
  useClip?: boolean;
}

const PRESETS: Record<MorphPreset, PresetVector> = {
  heading: {
    x: 0,
    y: 28,
    scale: 0.962,
    rotX: 9,
    rotY: 0,
    rotZ: 0,
    minOpacity: 0.16,
  },
  left: {
    x: -36,
    y: 38,
    scale: 0.94,
    rotX: 6,
    rotY: 6.5,
    rotZ: -0.8,
    minOpacity: 0.14,
  },
  right: {
    x: 36,
    y: 44,
    scale: 0.94,
    rotX: 6,
    rotY: -6.5,
    rotZ: 0.8,
    minOpacity: 0.14,
  },
  stage: {
    x: 0,
    y: 54,
    scale: 0.925,
    rotX: 8.5,
    rotY: 0,
    rotZ: 0,
    minOpacity: 0.18,
    useClip: true,
  },
  'card-left': {
    x: 38,
    y: 40,
    scale: 0.928,
    rotX: 6,
    rotY: 4,
    rotZ: -2.2,
    minOpacity: 0.14,
  },
  'card-center': {
    x: 0,
    y: 48,
    scale: 0.918,
    rotX: 8,
    rotY: 0,
    rotZ: 0,
    minOpacity: 0.14,
  },
  'card-right': {
    x: -38,
    y: 40,
    scale: 0.928,
    rotX: 6,
    rotY: -4,
    rotZ: 2.2,
    minOpacity: 0.14,
  },
};

/**
 * Tracks continuous scroll progress as a section enters the viewport and smooths it
 * via a critically-damped spring so wheel notches and touch flicks structure fluidly.
 */
export function useSectionMorph(targetRef: RefObject<HTMLElement | null>): MotionValue<number> {
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start 0.94', 'start 0.28'],
  });

  return useSpring(scrollYProgress, {
    stiffness: 145,
    damping: 26,
    mass: 0.28,
  });
}

interface MorphPieceProps {
  progress: MotionValue<number>;
  preset: MorphPreset;
  range?: [number, number];
  className?: string;
  children: React.ReactNode;
}

/**
 * GPU-composited scroll-driven structural morph wrapper.
 * Automatically resolves transform & clipPath to 'none' once settled (t >= 0.995)
 * so native popovers, <select> menus, and pointer hit-testing stay 100% unskewed.
 */
export const MorphPiece: React.FC<MorphPieceProps> = ({
  progress,
  preset,
  range = [0, 1],
  className,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const cfg = PRESETS[preset];
  const [start, end] = range;
  const span = Math.max(0.05, end - start);

  const easeT = (raw: number) => {
    const clamped = Math.max(0, Math.min(1, (raw - start) / span));
    return 1 - Math.pow(1 - clamped, 3);
  };

  const opacity = useTransform(progress, (v) => {
    const t = easeT(v);
    return cfg.minOpacity + (1 - cfg.minOpacity) * t;
  });

  const transform = useTransform(progress, (v) => {
    const t = easeT(v);
    if (t >= 0.995) return 'none';
    const rem = 1 - t;
    const x = (cfg.x * rem).toFixed(2);
    const y = (cfg.y * rem).toFixed(2);
    const s = (cfg.scale + (1 - cfg.scale) * t).toFixed(4);
    const rx = (cfg.rotX * rem).toFixed(2);
    const ry = (cfg.rotY * rem).toFixed(2);
    const rz = (cfg.rotZ * rem).toFixed(2);
    return `perspective(1250px) translate3d(${x}px, ${y}px, 0px) scale(${s}) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`;
  });

  const clipPath = useTransform(progress, (v) => {
    if (!cfg.useClip) return 'none';
    const t = easeT(v);
    if (t >= 0.995) return 'none';
    const rem = 1 - t;
    const vInset = (3.8 * rem).toFixed(2);
    const hInset = (2.4 * rem).toFixed(2);
    const radius = (28 + 14 * rem).toFixed(1);
    return `inset(${vInset}% ${hInset}% ${vInset}% ${hInset}% round ${radius}px)`;
  });

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      style={
        cfg.useClip
          ? { opacity, transform, clipPath, transformOrigin: '50% 24%' }
          : { opacity, transform, transformOrigin: '50% 35%' }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};
