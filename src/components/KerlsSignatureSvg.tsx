import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const KERLS_STROKE_CURVES = [
  {
    id: 'k-arch',
    d: 'M 118 88 C 146 30, 214 16, 206 48 C 198 78, 174 110, 152 148',
    delay: 0.05,
    duration: 0.7,
  },
  {
    id: 'k-cross-bar',
    d: 'M 114 90 C 150 89, 188 92, 224 98',
    delay: 0.28,
    duration: 0.42,
  },
  {
    id: 'k-kick',
    d: 'M 234 52 C 212 74, 188 94, 166 104 C 190 100, 214 114, 226 138 C 204 134, 174 138, 156 148',
    delay: 0.48,
    duration: 0.62,
  },
  {
    id: 'erls-script',
    d: 'M 204 108 C 213 106, 219 98, 215 93 C 210 89, 203 98, 207 107 C 211 114, 221 109, 227 97 L 232 89 C 235 93, 239 92, 242 89 C 239 100, 238 109, 245 109 C 254 109, 268 76, 271 60 C 273 51, 267 53, 263 65 C 259 84, 256 105, 262 109 C 268 112, 277 100, 283 90 C 288 94, 289 105, 282 110 C 276 113, 273 109, 279 104 C 285 100, 297 97, 308 95',
    delay: 0.72,
    duration: 0.85,
  },
  {
    id: 'anino-underline',
    d: 'M 164 150 C 216 141, 274 143, 314 148',
    delay: 1.28,
    duration: 0.45,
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
      viewBox="102 20 224 144"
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
            stdDeviation="4.5"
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
              strokeWidth={6.5}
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
              strokeWidth={6.5}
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
              strokeWidth={2.9}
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
              strokeWidth={2.9}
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
