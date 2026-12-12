import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const KERLS_STROKE_CURVES = [
  {
    id: 'k-arch-stem',
    d: 'M 34 115 C 30 96, 84 54, 152 30 C 194 15, 212 18, 206 38 C 194 74, 166 132, 134 194',
    delay: 0.04,
    duration: 0.72,
  },
  {
    id: 'k-kick-arm',
    d: 'M 134 194 C 158 164, 198 144, 220 148 C 232 150, 228 138, 212 126 C 190 110, 166 94, 154 96 C 146 98, 150 112, 166 106 C 196 93, 236 69, 272 44',
    delay: 0.34,
    duration: 0.78,
  },
  {
    id: 'k-crossbar-erls',
    d: 'M 34 115 C 34 120, 44 120, 62 120 C 118 120, 184 119, 232 117 C 242 116, 250 108, 246 102 C 241 97, 232 108, 237 120 C 241 128, 252 121, 258 104 C 261 101, 266 103, 269 101 C 265 112, 263 122, 270 122 C 280 122, 298 82, 305 58 C 308 48, 301 50, 295 66 C 287 88, 278 117, 282 123 C 286 127, 296 112, 301 102 C 306 108, 305 120, 296 125 C 289 128, 287 123, 294 118 C 301 114, 310 109, 316 105',
    delay: 0.62,
    duration: 1.05,
  },
];

interface KerlsSignatureSvgProps {
  mode?: 'mount' | 'inView';
  className?: string;
}

export function KerlsSignatureSvg({ mode = 'mount', className = 'w-full' }: KerlsSignatureSvgProps) {
  const prefersReducedMotion = useReducedMotion();
  const filterId = `anino-crimson-${useId()}`;

  return (
    <svg
      viewBox="18 10 316 196"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Kerls calligraphic signature"
      className={`overflow-visible ${className}`}
    >
      <defs>
        <filter id={filterId} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="0"
            stdDeviation="5.5"
            floodColor="#C83E4D"
            floodOpacity="0.92"
          />
        </filter>
      </defs>

      <g filter={`url(#${filterId})`}>
        {KERLS_STROKE_CURVES.map((curve) => {
          const transition = {
            pathLength: {
              duration: prefersReducedMotion ? 0 : curve.duration,
              delay: prefersReducedMotion ? 0 : curve.delay,
              ease: [0.33, 1, 0.68, 1] as const,
            },
            opacity: { duration: 0.12, delay: prefersReducedMotion ? 0 : curve.delay },
          };

          return mode === 'inView' ? (
            <motion.path
              key={`${curve.id}-glow`}
              d={curve.d}
              stroke="#C83E4D"
              strokeWidth={9.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 0.85 : 0,
              }}
              whileInView={{ pathLength: 1, opacity: 0.85 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={transition}
            />
          ) : (
            <motion.path
              key={`${curve.id}-glow`}
              d={curve.d}
              stroke="#C83E4D"
              strokeWidth={9.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 0.85 : 0,
              }}
              animate={{ pathLength: 1, opacity: 0.85 }}
              transition={transition}
            />
          );
        })}
      </g>

      <g>
        {KERLS_STROKE_CURVES.map((curve) => {
          const transition = {
            pathLength: {
              duration: prefersReducedMotion ? 0 : curve.duration,
              delay: prefersReducedMotion ? 0 : curve.delay,
              ease: [0.33, 1, 0.68, 1] as const,
            },
            opacity: { duration: 0.1, delay: prefersReducedMotion ? 0 : curve.delay },
          };

          return mode === 'inView' ? (
            <motion.path
              key={`${curve.id}-core`}
              d={curve.d}
              stroke="#F3F5F7"
              strokeWidth={4.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 1 : 0,
              }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={transition}
            />
          ) : (
            <motion.path
              key={`${curve.id}-core`}
              d={curve.d}
              stroke="#F3F5F7"
              strokeWidth={4.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 1 : 0,
              }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={transition}
            />
          );
        })}
      </g>
    </svg>
  );
}
