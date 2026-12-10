import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { KerlsSignatureSvg } from './KerlsSignatureSvg';

interface CursivePreloaderProps {
  onComplete: (withSound: boolean) => void;
}

const CALM_MOTES = [
  { id: 'm1', left: '8%', top: '22%', size: 3.5, dx: 10, tint: '#97AED6', duration: 9, delay: 0 },
  { id: 'm2', left: '16%', top: '70%', size: 4.5, dx: -12, tint: '#3D7EFF', duration: 11, delay: 0.8 },
  { id: 'm3', left: '14%', top: '44%', size: 2.5, dx: 8, tint: '#F3F5F7', duration: 8, delay: 0.3 },
  { id: 'm4', left: '26%', top: '16%', size: 3.5, dx: -8, tint: '#C83E4D', duration: 10, delay: 1.4 },
  { id: 'm5', left: '28%', top: '80%', size: 4, dx: 10, tint: '#3D7EFF', duration: 9.5, delay: 0.2 },
  { id: 'm6', left: '37%', top: '28%', size: 2.5, dx: 6, tint: '#F3F5F7', duration: 8.5, delay: 1.7 },
  { id: 'm7', left: '42%', top: '86%', size: 3.5, dx: -10, tint: '#97AED6', duration: 10.5, delay: 0.5 },
  { id: 'm8', left: '54%', top: '14%', size: 3, dx: 8, tint: '#97AED6', duration: 9.5, delay: 1.2 },
  { id: 'm9', left: '61%', top: '84%', size: 4, dx: -8, tint: '#3D7EFF', duration: 10, delay: 0.9 },
  { id: 'm10', left: '66%', top: '22%', size: 3, dx: -10, tint: '#F3F5F7', duration: 8.5, delay: 1.1 },
  { id: 'm11', left: '74%', top: '76%', size: 4.5, dx: 12, tint: '#3D7EFF', duration: 11, delay: 0.4 },
  { id: 'm12', left: '79%', top: '38%', size: 4.5, dx: -10, tint: '#3D7EFF', duration: 11.5, delay: 0.3 },
  { id: 'm13', left: '85%', top: '64%', size: 3.5, dx: -12, tint: '#C83E4D', duration: 10.5, delay: 1.6 },
  { id: 'm14', left: '90%', top: '20%', size: 3, dx: -6, tint: '#F3F5F7', duration: 8.8, delay: 0.7 },
  { id: 'm15', left: '92%', top: '48%', size: 3.5, dx: -10, tint: '#97AED6', duration: 9.8, delay: 1.9 },
  { id: 'm16', left: '6%', top: '58%', size: 3, dx: 12, tint: '#C83E4D', duration: 10.2, delay: 1.3 },
  { id: 'm17', left: '21%', top: '52%', size: 3, dx: 8, tint: '#3D7EFF', duration: 9.2, delay: 2.0 },
  { id: 'm18', left: '72%', top: '54%', size: 3, dx: -8, tint: '#97AED6', duration: 9.6, delay: 1.5 },
];

export function CursivePreloader({ onComplete }: CursivePreloaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  const finish = (withSound: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setExiting(true);
    const waitMs = prefersReducedMotion ? 120 : 620;
    window.setTimeout(() => {
      onComplete(withSound);
    }, waitMs);
  };

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="cursive-curtain"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            y: prefersReducedMotion ? 0 : '-6%',
            transition: { duration: prefersReducedMotion ? 0.15 : 0.62, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#030814] px-6 py-8 text-[#F3F5F7]"
          aria-label="Kerls portfolio entrance"
        >
          {/* Ambient cobalt ember glow inspired by the Anino Lyric Video horizon */}
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion
                ? undefined
                : { opacity: [0.65, 0.92, 0.65], scale: [1, 1.04, 1] }
            }
            transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[44vh] opacity-75"
            style={{
              background:
                'radial-gradient(65% 70% at 50% 100%, rgba(28, 78, 216, 0.34) 0%, rgba(10, 24, 56, 0.18) 52%, transparent 100%)',
            }}
          />

          {/* Gentle drifting horizon wave hairlines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 180"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-36 w-full opacity-70"
          >
            <motion.path
              d="M 0 110 Q 360 74, 720 110 T 1440 110"
              fill="none"
              stroke="rgba(61, 126, 255, 0.24)"
              strokeWidth="1.2"
              animate={prefersReducedMotion ? undefined : { y: [0, -7, 0] }}
              transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.path
              d="M 0 138 Q 360 168, 720 134 T 1440 138"
              fill="none"
              stroke="rgba(200, 62, 77, 0.16)"
              strokeWidth="1"
              animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            />
          </svg>

          {/* Calm drifting twilight motes */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
            {CALM_MOTES.map((mote) => (
              <motion.span
                key={mote.id}
                initial={{ opacity: prefersReducedMotion ? 0.35 : 0.15, x: 0, y: 0 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 0.35 }
                    : { opacity: [0.15, 0.56, 0.15], x: [0, mote.dx, 0], y: [0, -24, 0] }
                }
                transition={{
                  duration: mote.duration,
                  delay: mote.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute rounded-full"
                style={{
                  left: mote.left,
                  top: mote.top,
                  width: `${mote.size}px`,
                  height: `${mote.size}px`,
                  backgroundColor: mote.tint,
                  boxShadow: `0 0 14px ${mote.tint}`,
                }}
              />
            ))}
          </div>

          <div className="relative z-10 flex w-full max-w-6xl justify-end">
            <button
              type="button"
              onClick={() => finish(false)}
              className="rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.18em] text-[#F3F5F7]/85 uppercase transition-colors hover:border-white/35 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
            >
              Skip
            </button>
          </div>

          <div className="relative z-10 flex flex-col items-center">
            <div className="relative w-[min(80vw,340px)]">
              <KerlsSignatureSvg mode="mount" />
            </div>

            <motion.div
              initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: prefersReducedMotion ? 0 : 1.15 }}
              className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
            >
              <button
                type="button"
                onClick={() => finish(true)}
                className="group inline-flex items-center gap-2.5 rounded-full border border-[#C83E4D]/70 bg-[#C83E4D]/20 px-6 py-3 text-xs font-semibold tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:border-[#C83E4D] hover:bg-[#C83E4D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#E86D7A] transition-colors group-hover:text-white" />
                Enter with Sound
              </button>

              <button
                type="button"
                onClick={() => finish(false)}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#97AED6] uppercase transition-colors hover:border-white/35 hover:text-[#F3F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
              >
                <VolumeX className="h-3.5 w-3.5" />
                Enter Without Sound
              </button>
            </motion.div>
          </div>

          <div className="relative z-10 h-[2px] w-full max-w-xs overflow-hidden rounded-full bg-white/10">
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-[#3D7EFF] via-[#F3F5F7] to-[#C83E4D]"
              initial={{ scaleX: prefersReducedMotion ? 1 : 0 }}
              animate={{ scaleX: 1 }}
              transition={{
                duration: prefersReducedMotion ? 0.2 : 1.5,
                ease: [0.22, 1, 0.36, 1],
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
