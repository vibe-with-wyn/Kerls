import { useEffect, useId, useRef, useState } from 'react';
import { MotionValue, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { PlatformItem } from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';
import { MorphPiece, MorphPreset, useSectionMorph } from './ScrollMorphSection';

/** Oversized filled streaming brand logo used as a calm drifting background watermark */
function GhostLogo({ id }: { id: Platform['id'] }) {
  const maskId = useId();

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
        <svg viewBox="0 0 24 24" className="h-full w-full">
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="24" height="24" fill="white" />
              <g fill="black">
                <path d="M8.35 7.35c0-.5.35-.93.84-1.03l7.75-1.55c.54-.1.96.3.96.83v2.52l-9.55 1.91V7.35Z" />
                <rect x="8.35" y="7.5" width="1.42" height="9.9" />
                <rect x="16.48" y="5.8" width="1.42" height="10" />
                <ellipse cx="7.45" cy="17.5" rx="2.38" ry="1.78" transform="rotate(-18 7.45 17.5)" />
                <ellipse cx="15.58" cy="15.88" rx="2.38" ry="1.78" transform="rotate(-18 15.58 15.88)" />
              </g>
            </mask>
          </defs>
          <rect x="0" y="0" width="24" height="24" rx="5.4" fill="currentColor" mask={`url(#${maskId})`} />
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
        className={`kerls-platform-card group relative flex h-full min-h-[240px] flex-col justify-between overflow-hidden rounded-3xl border bg-gradient-to-br from-[#0A1838]/45 via-[#060E20]/55 to-[#030814]/65 p-7 transition-[border-color,opacity] duration-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF] lg:min-h-[260px] ${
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
          <div className="flex items-center justify-end">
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
  const uTrack = data.tracks.album.find((t) => t.id === 'u');
  const visualizerSrc = uTrack?.videoPreviewSrc || '/video/u-visualizer.mp4';
  const visualizerPoster = uTrack?.videoPosterSrc || '/images/u-poster.webp';
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [backdropVisible, setBackdropVisible] = useState(false);
  const supportsNativeLazyMedia =
    typeof HTMLMediaElement !== 'undefined' &&
    Object.hasOwn(HTMLMediaElement.prototype, 'loading');
  const cardPresets: MorphPreset[] = ['card-left', 'card-center', 'card-right'];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setBackdropVisible(entry.isIntersecting);
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion || !backdropVisible) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [prefersReducedMotion, backdropVisible]);

  const shouldAttachMedia = supportsNativeLazyMedia || backdropVisible;

  const platforms = profile.platforms;
  const activeIndex = platforms.findIndex((p) => p.id === activeId);
  const columns = platforms
    .map((_, i) => (activeIndex === -1 ? '1fr' : i === activeIndex ? '1.32fr' : '0.84fr'))
    .join(' ');

  return (
    <section
      ref={sectionRef}
      id="platforms"
      className="relative w-full overflow-hidden border-b border-white/10 bg-[#030814] py-24"
    >
      {/* Full-bleed monochrome high-contrast U visualizer backdrop (adapted from Hrld Vicada hero treatment) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <video
          ref={videoRef}
          src={shouldAttachMedia ? visualizerSrc : undefined}
          loop
          muted
          playsInline
          width={1280}
          height={720}
          poster={shouldAttachMedia ? visualizerPoster : undefined}
          preload="none"
          aria-hidden="true"
          {...({ loading: 'lazy' } as React.VideoHTMLAttributes<HTMLVideoElement>)}
          className="h-full w-full scale-[1.03] object-cover grayscale contrast-125 brightness-[0.38]"
        />

        {/* Midnight, cobalt & crimson atmospheric vignettes so heading and cards remain crisp */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#060E20] via-[#030814]/40 to-[#030814]/95"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_78%_24%,rgba(200,62,77,0.22),transparent_55%),radial-gradient(circle_at_22%_75%,rgba(61,126,255,0.18),transparent_55%)]"
        />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-10">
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
      </div>
    </section>
  );
}
