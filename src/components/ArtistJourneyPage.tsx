import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { ArrowLeft, Disc3, Pause, Play } from 'lucide-react';
import {
  ALL_TRACKS,
  ARTIST_JOURNEY_CHAPTERS,
  ARTIST_PROFILE,
  JourneyChapter,
  Track,
} from '../data/catalog';
import { MorphPiece, useSectionMorph } from './ScrollMorphSection';

interface ArtistJourneyPageProps {
  currentTrack: Track;
  isPlaying: boolean;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onBackToPortfolio: (sectionHash?: string) => void;
  onBookEvent: () => void;
}

interface JourneyChapterBlockProps {
  chapter: JourneyChapter;
  reversed: boolean;
  currentTrack: Track;
  isPlaying: boolean;
  onPlayTrack: (track: Track) => void;
}

const JourneyChapterBlock: React.FC<JourneyChapterBlockProps> = ({
  chapter,
  reversed,
  currentTrack,
  isPlaying,
  onPlayTrack,
}) => {
  const blockRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(blockRef);

  const chapterTracks = chapter.featuredTrackIds
    .map((id) => ALL_TRACKS.find((t) => t.id === id))
    .filter((t): t is Track => Boolean(t));

  return (
    <article
      ref={blockRef}
      className="relative grid grid-cols-1 items-center gap-10 py-14 lg:grid-cols-12 lg:gap-14 lg:py-20"
    >
      {/* Center Spine Marker on Desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 lg:flex h-4 w-4 items-center justify-center"
      >
        <span className="h-2.5 w-2.5 rounded-full border border-[#F3F5F7]/70 bg-[#060E20] shadow-[0_0_12px_rgba(61,126,255,0.65)]" />
      </div>

      {/* Visual Portrait Frame */}
      <MorphPiece
        progress={morphProgress}
        preset={reversed ? 'right' : 'left'}
        range={[0.04, 0.92]}
        className={
          reversed
            ? 'lg:order-2 lg:col-span-5 lg:col-start-8'
            : 'lg:order-1 lg:col-span-5'
        }
      >
        <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/12 bg-[#040918] shadow-[0_28px_70px_rgba(2,6,18,0.8)]">
          <img
            src={chapter.imageSrc}
            alt={chapter.imageAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030814]/80 via-transparent to-transparent"
          />
          <span className="absolute bottom-5 left-5 rounded-full border border-white/15 bg-[#060E20]/80 px-3.5 py-1 text-xs text-[#D7E0F0] backdrop-blur-md">
            {chapter.era}
          </span>
        </div>
      </MorphPiece>

      {/* Narrative & Playable Milestone Records */}
      <MorphPiece
        progress={morphProgress}
        preset={reversed ? 'left' : 'right'}
        range={[0.1, 0.96]}
        className={
          reversed
            ? 'lg:order-1 lg:col-span-5 lg:pr-4'
            : 'lg:order-2 lg:col-span-5 lg:col-start-8 lg:pl-4'
        }
      >
        <h2 className="font-serif text-3xl leading-[1.08] font-normal tracking-tight text-[#F3F5F7] sm:text-4xl">
          {chapter.title}
        </h2>

        <p className="mt-5 text-base leading-relaxed text-[#97AED6]">
          {chapter.narrative}
        </p>

        <blockquote className="mt-5 border-l border-[#C83E4D]/60 pl-4 font-serif text-lg leading-relaxed italic text-[#D7E0F0]/90">
          {chapter.reflection}
        </blockquote>

        {chapterTracks.length > 0 && (
          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            {chapterTracks.map((track) => {
              const isActive = currentTrack.id === track.id;
              const activePlaying = isActive && isPlaying;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  className={`inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF] ${
                    activePlaying
                      ? 'border-[#E86D7A]/60 bg-[#C83E4D]/20 text-[#F3F5F7]'
                      : 'border-white/14 bg-white/[0.04] text-[#D7E0F0] hover:border-white/30 hover:bg-white/[0.08]'
                  }`}
                >
                  {activePlaying ? (
                    <Pause className="h-3.5 w-3.5 text-[#E86D7A]" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current text-[#97AED6]" />
                  )}
                  <span className="font-medium">{track.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </MorphPiece>
    </article>
  );
};

export const ArtistJourneyPage: React.FC<ArtistJourneyPageProps> = ({
  currentTrack,
  isPlaying,
  onSelectTrack,
  onTogglePlay,
  onBackToPortfolio,
  onBookEvent,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef<HTMLElement | null>(null);
  const closingMorph = useSectionMorph(closingRef);

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 0.7', 'end 0.75'],
  });

  const spineScaleY = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.3,
  });

  const handlePlayMilestone = (track: Track) => {
    if (currentTrack.id === track.id) {
      onTogglePlay();
    } else {
      onSelectTrack(track);
    }
  };

  return (
    <div id="top" className="relative mx-auto w-full max-w-7xl px-6 pt-28 pb-16 lg:px-10 lg:pt-32">
      {/* Return Navigation */}
      <div>
        <a
          href="/#about"
          onClick={(e) => {
            e.preventDefault();
            onBackToPortfolio('#about');
          }}
          className="inline-flex items-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-xs text-[#D7E0F0] transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF]"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#97AED6]" />
          Back to Portfolio
        </a>
      </div>

      {/* Opening Monograph Header */}
      <section className="mt-10 border-b border-white/10 pb-16 lg:pb-20">
        <div className="grid grid-cols-1 items-end gap-10 lg:grid-cols-12">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-8"
          >
            <p className="text-sm text-[#97AED6]">
              {ARTIST_PROFILE.name} — {ARTIST_PROFILE.origin}
            </p>
            <h1 className="mt-3 font-serif text-5xl leading-[1.02] font-normal tracking-tight text-[#F3F5F7] sm:text-6xl lg:text-7xl">
              From quiet coastal nights to songs that linger.
            </h1>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-4"
          >
            <p className="text-base leading-relaxed text-[#97AED6]">
              How honest songwriting, a hometown community in Northern Mindanao, and the{' '}
              {ARTIST_PROFILE.collective} shaped {ARTIST_PROFILE.name}&rsquo;s Alternative R&amp;B sound.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Scroll-Guided Story Spine */}
      <div ref={timelineRef} className="relative mt-6">
        {/* Continuous Center Vertical Thread on Desktop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-12 bottom-12 left-1/2 hidden w-[1px] -translate-x-1/2 bg-white/10 lg:block"
        >
          <motion.div
            style={{
              scaleY: prefersReducedMotion ? 1 : spineScaleY,
              transformOrigin: 'top',
            }}
            className="h-full w-full bg-gradient-to-b from-[#3D7EFF] via-[#97AED6] to-[#C83E4D]"
          />
        </div>

        <div className="divide-y divide-white/8 lg:divide-y-0">
          {ARTIST_JOURNEY_CHAPTERS.map((chapter, idx) => (
            <JourneyChapterBlock
              key={chapter.id}
              chapter={chapter}
              reversed={idx % 2 === 1}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={handlePlayMilestone}
            />
          ))}
        </div>
      </div>

      {/* Closing Reflection & Next Step */}
      <section
        ref={closingRef}
        className="mt-12 border-t border-white/10 pt-16 lg:pt-20"
      >
        <MorphPiece
          progress={closingMorph}
          preset="stage"
          range={[0.05, 0.95]}
          className="rounded-3xl border border-white/12 bg-gradient-to-br from-[#0A1838]/80 via-[#060E20]/95 to-[#030814] p-8 shadow-2xl sm:p-12"
        >
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="font-serif text-3xl leading-tight font-normal text-[#F3F5F7] sm:text-5xl">
                Still writing from the same honest place.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#97AED6]">
                {ARTIST_PROFILE.albumCredits}. Explore the complete vinyl catalog or connect for live performances and creative collaborations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 lg:col-span-5 lg:justify-end">
              <a
                href="/#discography"
                onClick={(e) => {
                  e.preventDefault();
                  onBackToPortfolio('#discography');
                }}
                className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.06] px-5 py-2.5 text-xs font-medium text-[#F3F5F7] transition-colors hover:border-white/35 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
              >
                <Disc3 className="h-4 w-4 text-[#97AED6]" />
                Explore Vinyl Catalog
              </a>

              <button
                type="button"
                onClick={onBookEvent}
                className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#d84c5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
              >
                Book for Events
              </button>
            </div>
          </div>
        </MorphPiece>
      </section>
    </div>
  );
};
