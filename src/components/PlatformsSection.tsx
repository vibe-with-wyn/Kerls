import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ARTIST_PROFILE } from '../data/catalog';
import { MorphPiece, MorphPreset, useSectionMorph } from './ScrollMorphSection';

function PlatformMark({ id }: { id: (typeof ARTIST_PROFILE.platforms)[number]['id'] }) {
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

export function PlatformsSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const cardPresets: MorphPreset[] = ['card-left', 'card-center', 'card-right'];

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
            Stream <span className="italic text-[#E86D7A]">Everywhere</span>
          </h2>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-[#97AED6]">
          Every song, lyric film, and release — wherever you listen.
        </p>
      </MorphPiece>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {ARTIST_PROFILE.platforms.map((platform, idx) => (
          <MorphPiece
            key={platform.id}
            progress={morphProgress}
            preset={cardPresets[idx % 3]}
            range={[0.14 + idx * 0.06, 0.92 + idx * 0.04]}
          >
            <a
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#0A1838]/85 via-[#060E20]/95 to-[#030814] p-7 transition-colors hover:border-white/30 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF]"
            >
              {/* Subtle directional hover glow tinted per platform */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-25"
                style={{ backgroundColor: platform.accent }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-[#030814]/90 text-[#F3F5F7] transition-transform duration-300 group-hover:scale-105">
                  <PlatformMark id={platform.id} />
                </div>

                <ArrowUpRight className="h-5 w-5 text-[#97AED6] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F3F5F7]" />
              </div>

              <div className="relative z-10 mt-10">
                <h3 className="font-serif text-3xl italic tracking-tight text-[#F3F5F7]">
                  {platform.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#97AED6]">{platform.subtitle}</p>

                <p className="mt-5 inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#F3F5F7]/85 uppercase transition-colors group-hover:text-white">
                  {platform.cta}
                </p>
              </div>
            </a>
          </MorphPiece>
        ))}
      </div>
    </section>
  );
}
