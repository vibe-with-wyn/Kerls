import { useRef, useState } from 'react';
import { MotionValue, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { PlatformItem } from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';
import { MorphPiece, MorphPreset, useSectionMorph } from './ScrollMorphSection';

function PlatformMark({ id }: { id: PlatformItem['id'] }) {
  if (id === 'spotify') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M7.5 9.8C10.8 8.9 14.3 9.2 17.1 10.7M8.3 12.8C11.1 12.1 13.9 12.3 16.2 13.6M9.1 15.6C11.3 15.1 13.4 15.3 15.2 16.3"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === 'apple-music') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
        <path
          d="M9 17.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 0V6.8l10-2v10.7m0 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.2 9.4 15.4 12l-5.2 2.6V9.4Z" fill="currentColor" />
    </svg>
  );
}

/** Oversized filled streaming brand logo used as a calm drifting background watermark */
function GhostLogo({ id }: { id: Platform['id'] }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-10 -top-6 h-[17rem] w-[17rem] select-none text-white/[0.045] transition-[color,transform] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-[color-mix(in_srgb,var(--accent)_18%,transparent)] sm:h-[19rem] sm:w-[19rem]"
      style={{ transform: 'translate3d(var(--gx), 0, 0)' }}
    >
      {id === 'spotify' ? (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.52 17.34a.75.75 0 0 1-1.03.25c-2.82-1.72-6.36-2.11-10.54-1.16a.75.75 0 1 1-.33-1.46c4.57-1.05 8.5-.6 11.65 1.34.35.21.46.67.25 1.03zm1.47-3.27a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.57-11.97-1.4a.94.94 0 1 1-.55-1.8c4.36-1.32 9.78-.68 13.5 1.6.44.27.58.85.31 1.29zm.13-3.4C15.24 8.4 8.85 8.19 5.16 9.31a1.13 1.13 0 1 1-.65-2.16c4.24-1.29 11.29-1.04 15.74 1.6a1.13 1.13 0 0 1-1.13 1.95z" />
        </svg>
      ) : id === 'apple-music' ? (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M23.99 6.12a6.4 6.4 0 0 0-.2-1.64 4.25 4.25 0 0 0-1.5-2.4 5 5 0 0 0-1.7-.8A9.9 9.9 0 0 0 18.8 1H5.2c-.62 0-1.24.06-1.84.23A4.5 4.5 0 0 0 .7 3.9 9.4 9.4 0 0 0 .5 5.9v12.2c0 .55.05 1.1.2 1.63a4.3 4.3 0 0 0 1.5 2.4c.5.4 1.08.67 1.7.8.58.1 1.18.14 1.78.14h12.6c.62 0 1.24-.04 1.84-.21a4.5 4.5 0 0 0 2.64-2.67c.16-.52.2-1.07.2-1.6L24 6.12zM17.5 10.9v5.9c0 .46-.07.9-.28 1.32a2.4 2.4 0 0 1-1.9 1.3 3.2 3.2 0 0 1-1.7-.2 2 2 0 0 1-1.2-2.1 2.1 2.1 0 0 1 1.5-1.6c.4-.15.82-.2 1.24-.27.38-.07.77-.14 1.14-.24.2-.05.3-.15.3-.37V9.5c0-.1-.03-.17-.13-.17l-6.7 1.3c-.1.02-.14.07-.14.17v7.1c0 .43-.05.85-.25 1.24a2.4 2.4 0 0 1-1.85 1.34 3.2 3.2 0 0 1-1.76-.2 2 2 0 0 1-1.2-2.07c.1-.9.76-1.5 1.5-1.68.4-.1.8-.15 1.2-.22.4-.08.8-.14 1.2-.25.2-.06.3-.17.3-.4V7.2c0-.35.1-.6.5-.7l8.1-1.62c.27-.05.54-.08.8-.1.25 0 .4.16.4.4v5.7z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-full w-full" fill="currentColor">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      )}
    </div>
  );
}

type Platform = PlatformItem;

interface PlatformCardProps {
  platform: Platform;
  progress: MotionValue<number>;
  preset: MorphPreset;
  range: [number, number];
  isActive: boolean;
  isDimmed: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
}

function PlatformCard({
  platform,
  progress,
  preset,
  range,
  isActive,
  isDimmed,
  onActivate,
  onDeactivate,
}: PlatformCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLAnchorElement | null>(null);

  // Pointer vars are written straight to the DOM (no React re-render) for a silky spotlight + gentle tilt
  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
    if (!prefersReducedMotion) {
      el.style.setProperty('--ry', `${((px - 0.5) * 4.5).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - py) * 3.5).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${((px - 0.5) * -18).toFixed(1)}px`);
    }
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (el) {
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--gx', '0px');
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '-20%');
    }
    onDeactivate();
  };

  return (
    <MorphPiece progress={progress} preset={preset} range={range} className="h-full min-w-0">
      <a
        ref={cardRef}
        href={platform.url}
        target="_blank"
        rel="noopener noreferrer"
        onPointerEnter={onActivate}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onFocus={onActivate}
        onBlur={onDeactivate}
        data-active={isActive ? 'true' : 'false'}
        style={
          {
            '--accent': platform.accent,
            '--mx': '50%',
            '--my': '-20%',
            '--rx': '0deg',
            '--ry': '0deg',
            '--gx': '0px',
          } as React.CSSProperties
        }
        className={`kerls-platform-card group relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-3xl border bg-gradient-to-br from-[#0A1838]/85 via-[#060E20]/95 to-[#030814] p-7 transition-[border-color,opacity] duration-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF] lg:min-h-[260px] ${
          isActive ? 'border-white/30' : 'border-white/12'
        } ${isDimmed ? 'opacity-70' : 'opacity-100'}`}
      >
        {/* Cursor-following soft spotlight tinted by the platform accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100 group-focus-visible:opacity-100"
          style={{
            background:
              'radial-gradient(360px circle at var(--mx) var(--my), color-mix(in srgb, var(--accent) 22%, transparent), transparent 62%)',
          }}
        />

        {/* Large ghost streaming logo that drifts opposite the cursor */}
        <GhostLogo id={platform.id} />

        <div className="kerls-platform-inner relative z-10 flex h-full flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-[#030814]/90 text-[#F3F5F7] transition-colors duration-500 group-hover:border-white/35">
              <PlatformMark id={platform.id} />
            </div>

            <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-white/15 text-[#97AED6] transition-colors duration-500 group-hover:border-transparent group-hover:bg-[#F3F5F7] group-hover:text-[#060E20] group-focus-visible:bg-[#F3F5F7] group-focus-visible:text-[#060E20]">
              <ArrowUpRight className="h-5 w-5 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-12" />
            </span>
          </div>

          <div className="mt-14">
            <h3 className="font-serif text-3xl italic tracking-tight text-[#F3F5F7] sm:text-4xl">
              {platform.name}
            </h3>
            <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-[#97AED6]">
              {platform.subtitle}
            </p>

            {/* CTA with a hairline that draws itself in on hover */}
            <p className="relative mt-5 inline-flex flex-col font-mono text-[11px] tracking-[0.16em] text-[#F3F5F7]/85 uppercase transition-colors group-hover:text-white">
              <span>{platform.cta}</span>
              <span
                aria-hidden="true"
                className="mt-1.5 block h-px w-full origin-left scale-x-0 bg-[var(--accent)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
              />
            </p>
          </div>
        </div>
      </a>
    </MorphPiece>
  );
}

export function PlatformsSection() {
  const { data } = usePortfolio();
  const profile = data.profile;
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const [activeId, setActiveId] = useState<string | null>(null);
  const cardPresets: MorphPreset[] = ['card-left', 'card-center', 'card-right'];

  const platforms = profile.platforms;
  const activeIndex = platforms.findIndex((p) => p.id === activeId);
  const columns = platforms
    .map((_, i) => (activeIndex === -1 ? '1fr' : i === activeIndex ? '1.32fr' : '0.84fr'))
    .join(' ');

  return (
    <section
      ref={sectionRef}
      id="platforms"
      className="relative mx-auto w-full max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
    >
      <MorphPiece
        progress={morphProgress}
        preset="heading"
        range={[0, 0.62]}
        className="flex flex-col justify-between gap-4 md:flex-row md:items-end"
      >
        <div>
          <h2 className="font-serif text-4xl font-normal tracking-tight text-[#F3F5F7] sm:text-6xl">
            {profile.platformsHeadingStart}{' '}
            <span className="italic text-[#E86D7A]">{profile.platformsHeadingHighlight}</span>
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#97AED6]">
          {profile.platformsSubtitle}
        </p>
      </MorphPiece>

      {/* Hovered channel gently widens while its neighbours settle back */}
      <div
        className="kerls-platform-grid mt-12 grid grid-cols-1 gap-6 lg:[grid-template-columns:var(--cols)]"
        style={{ '--cols': columns } as React.CSSProperties}
      >
        {platforms.map((platform, idx) => (
          <PlatformCard
            key={platform.id}
            platform={platform}
            progress={morphProgress}
            preset={cardPresets[idx % 3]}
            range={[0.14 + idx * 0.06, 0.92 + idx * 0.04]}
            isActive={activeId === platform.id}
            isDimmed={activeId !== null && activeId !== platform.id}
            onActivate={() => setActiveId(platform.id)}
            onDeactivate={() => setActiveId((prev) => (prev === platform.id ? null : prev))}
          />
        ))}
      </div>
    </section>
  );
}
