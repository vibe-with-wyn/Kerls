import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Fingerprint } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { MorphPiece, useSectionMorph } from './ScrollMorphSection';

const CIRCUMFERENCE = 2 * Math.PI * 44;

interface StudioVaultSectionProps {
  onOpenJourney: () => void;
  onPrefetchJourney?: () => void;
}

export function StudioVaultSection({
  onOpenJourney,
  onPrefetchJourney,
}: StudioVaultSectionProps) {
  const { data } = usePortfolio();
  const profile = data.profile;
  const prefersReducedMotion = useReducedMotion();
  const [unlocked, setUnlocked] = useState(false);
  const [holding, setHolding] = useState(false);

  const circleRef = useRef<SVGCircleElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const stopHold = () => {
    setHolding(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (!unlocked && circleRef.current) {
      circleRef.current.style.strokeDashoffset = `${CIRCUMFERENCE}`;
    }
  };

  const beginHold = () => {
    if (unlocked) return;
    if (prefersReducedMotion) {
      setUnlocked(true);
      return;
    }
    setHolding(true);
    startTimeRef.current = performance.now();
    const holdDurationMs = 900;

    const step = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      if (circleRef.current) {
        circleRef.current.style.strokeDashoffset = `${CIRCUMFERENCE * (1 - pct)}`;
      }
      if (pct >= 1) {
        setHolding(false);
        setUnlocked(true);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      className="relative mx-auto w-full max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left: Kerls Artist Story & Collective */}
        <MorphPiece progress={morphProgress} preset="left" range={[0, 0.9]} className="lg:col-span-5">
          <h2 className="font-serif text-4xl leading-[1.04] font-normal tracking-tight text-[#F3F5F7] sm:text-5xl">
            {profile.aboutHeadingStart}{' '}
            <span className="italic text-[#97AED6]">{profile.aboutHeadingHighlight}</span>{' '}
            {profile.aboutHeadingEnd}
          </h2>

          <p className="mt-6 max-w-[58ch] text-base leading-relaxed text-[#97AED6]">
            {profile.bio}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-8 border-t border-white/12 pt-7">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#97AED6]/70 uppercase">
                {profile.originLabel}
              </p>
              <p className="mt-1 font-serif text-xl italic text-[#F3F5F7]">
                {profile.origin}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#97AED6]/70 uppercase">
                {profile.collectiveLabel}
              </p>
              <p className="mt-1 font-serif text-xl italic text-[#F3F5F7]">
                {profile.collective}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <a
              href="/journey"
              onMouseEnter={() => onPrefetchJourney?.()}
              onFocus={() => onPrefetchJourney?.()}
              onClick={(e) => {
                e.preventDefault();
                onOpenJourney();
              }}
              className="group inline-flex items-center gap-2.5 rounded-full border border-white/18 bg-white/[0.05] px-5 py-2.5 text-xs font-medium tracking-wide text-[#F3F5F7] transition-colors hover:border-[#E86D7A]/65 hover:bg-[#C83E4D]/15 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF]"
            >
              <span>{profile.journeyCtaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#E86D7A] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </MorphPiece>

        {/* Right: Hold-to-Unlock Liner Note */}
        <MorphPiece progress={morphProgress} preset="right" range={[0.08, 1]} className="lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl border border-white/14 bg-gradient-to-br from-[#0A1838]/85 via-[#060E20]/95 to-[#030814] p-7 shadow-2xl sm:p-9">
            <AnimatePresence mode="wait">
              {!unlocked ? (
                <motion.div
                  key="seal-locked"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="flex min-h-[290px] flex-col items-center justify-center text-center"
                >
                  <button
                    type="button"
                    onPointerDown={beginHold}
                    onPointerUp={stopHold}
                    onPointerLeave={stopHold}
                    onPointerCancel={stopHold}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setUnlocked(true);
                      }
                    }}
                    aria-label="Press and hold to read the Unrequited Love liner note"
                    className={`group relative flex h-24 w-24 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#060E20] transition-transform select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C83E4D] ${
                      holding ? 'scale-95' : 'hover:scale-105'
                    }`}
                  >
                    <svg
                      viewBox="0 0 100 100"
                      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="50"
                        cy="50"
                        r="44"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.5"
                        fill="none"
                      />
                      <circle
                        ref={circleRef}
                        cx="50"
                        cy="50"
                        r="44"
                        stroke="#C83E4D"
                        strokeWidth="3"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={CIRCUMFERENCE}
                      />
                    </svg>
                    <Fingerprint
                      className={`h-7 w-7 transition-colors ${
                        holding ? 'text-[#E86D7A]' : 'text-[#97AED6] group-hover:text-[#F3F5F7]'
                      }`}
                    />
                  </button>

                  <p className="mt-5 font-serif text-2xl italic text-[#F3F5F7]">
                    {profile.linerNotePrompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => setUnlocked(true)}
                    className="mt-3 font-mono text-[11px] tracking-[0.16em] text-[#97AED6]/80 underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#F3F5F7]"
                  >
                    {profile.linerNoteTapPrompt}
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="seal-unlocked"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <blockquote className="font-serif text-lg leading-relaxed italic text-[#F3F5F7]/95 sm:text-[1.22rem]">
                    &ldquo;{profile.albumStory}&rdquo;
                  </blockquote>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </MorphPiece>
      </div>
    </section>
  );
}
