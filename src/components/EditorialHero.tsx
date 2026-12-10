import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, CalendarCheck, User } from 'lucide-react';
import { ARTIST_PROFILE } from '../data/catalog';

interface EditorialHeroProps {
  onBookEvent: () => void;
}

export function EditorialHero({ onBookEvent }: EditorialHeroProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden pt-24 pb-14"
    >
      {/* Full-bleed midnight coastal scene with Kerls shifted right + lyric-free Anino video blend */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#030814]">
        <img
          src="/images/promo-05.webp"
          alt="Kerls standing in dark reflective coastal water holding crimson roses"
          fetchPriority="high"
          decoding="async"
          className="h-full w-full translate-x-[10%] scale-105 object-cover object-right opacity-80 lg:translate-x-[13%]"
          style={{
            WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 22%, black 100%)',
            maskImage: 'linear-gradient(90deg, transparent 0%, black 22%, black 100%)',
          }}
        />

        {!prefersReducedMotion && (
          <video
            src={ARTIST_PROFILE.ambientVideo}
            poster={ARTIST_PROFILE.ambientPoster}
            width={854}
            height={480}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
            className="absolute inset-0 h-full w-full origin-bottom scale-105 object-cover opacity-40 mix-blend-screen"
          />
        )}

        {/* Directional midnight scrim keeping left typography razor-clear while letting the right subject glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(95deg, rgba(3,8,20,0.94) 0%, rgba(6,14,32,0.82) 38%, rgba(6,14,32,0.24) 68%, rgba(3,8,20,0.52) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-52"
          style={{
            background: 'linear-gradient(to top, #060E20 0%, rgba(6,14,32,0.75) 55%, transparent 100%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-8 lg:px-10">
        <div className="max-w-2xl">
          <motion.h1
            initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-[clamp(4.4rem,11vw,8.8rem)] leading-[0.86] font-normal italic tracking-[-0.03em] text-[#F3F5F7]"
          >
            Kerls
          </motion.h1>

          <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-[#97AED6] sm:text-lg">
            <motion.span
              initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              {ARTIST_PROFILE.tagline}
            </motion.span>
            <motion.span
              initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.78, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="mt-1.5 block text-[#F3F5F7]/90"
            >
              {ARTIST_PROFILE.taglineSecondary}
            </motion.span>
          </p>

          <motion.div
            initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="mt-9 flex flex-wrap items-center gap-4"
          >
            <button
              type="button"
              onClick={onBookEvent}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#F3F5F7] px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-[#060E20] uppercase transition-colors hover:bg-[#C83E4D] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3F5F7]"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Book for Events
            </button>

            <a
              href="#about"
              className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#0A1838]/65 px-5 py-3.5 text-xs font-medium tracking-[0.14em] text-[#F3F5F7] uppercase backdrop-blur-md transition-colors hover:border-[#C83E4D]/70 hover:bg-[#10244E]/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
            >
              <User className="h-3.5 w-3.5 text-[#E86D7A]" />
              Meet Kerls
            </a>

            <a
              href="#discography"
              className="inline-flex items-center gap-2 px-2 py-2 font-mono text-xs tracking-[0.16em] text-[#97AED6] uppercase transition-colors hover:text-[#F3F5F7]"
            >
              Spin Turntable
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
