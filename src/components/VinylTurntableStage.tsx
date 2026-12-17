import { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, RefreshCw, RotateCcw } from 'lucide-react';
import { Track } from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';
import { MorphPiece, useSectionMorph } from './ScrollMorphSection';

interface VinylTurntableStageProps {
  activeSide: 'A' | 'B';
  onFlipSide: (side: 'A' | 'B') => void;
  currentTrack: Track;
  isPlaying: boolean;
  audioElementRef: MutableRefObject<HTMLAudioElement | null>;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onWatchVideo?: (track: Track) => void;
}

const FLOATING_NOTES = [
  { glyph: '♪', right: '18%', top: '10%', delay: '0s', color: '#3D7EFF' },
  { glyph: '♫', right: '10%', top: '20%', delay: '1.1s', color: '#E86D7A' },
  { glyph: '♪', right: '25%', top: '16%', delay: '2.2s', color: '#97AED6' },
];

function formatScrubTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function VinylTurntableStage({
  activeSide,
  onFlipSide,
  currentTrack,
  isPlaying,
  audioElementRef,
  onSelectTrack,
  onTogglePlay,
}: VinylTurntableStageProps) {
  const { data } = usePortfolio();
  const profile = data.profile;
  const stageCopy = data.site.musicStage;
  const singlesTracks = data.tracks.singles;
  const albumTracks = data.tracks.album;

  const prefersReducedMotion = useReducedMotion();

  const discRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const shelfScrollRef = useRef<HTMLDivElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const angleRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastPointerAngleRef = useRef(0);
  const totalMovedDegRef = useRef(0);

  const [isScratching, setIsScratching] = useState(false);
  const [scrubReadout, setScrubReadout] = useState<string | null>(null);
  const [shelfOverflow, setShelfOverflow] = useState({ left: false, right: false, any: false });

  // Smooth 60fps compositor spin driven by rAF (paused seamlessly while dragging/scratching)
  useEffect(() => {
    if (prefersReducedMotion || !isPlaying) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (!isDraggingRef.current && discRef.current) {
        angleRef.current = (angleRef.current + dt * 56) % 36000;
        discRef.current.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, prefersReducedMotion]);

  const computePointerAngle = (clientX: number, clientY: number, el: HTMLDivElement): number => {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handleVinylPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = discRef.current;
    if (!el) return;
    el.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    setIsScratching(true);
    totalMovedDegRef.current = 0;
    lastPointerAngleRef.current = computePointerAngle(e.clientX, e.clientY, el);
  };

  const handleVinylPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = discRef.current;
    if (!el) return;

    const nextAngle = computePointerAngle(e.clientX, e.clientY, el);
    let delta = nextAngle - lastPointerAngleRef.current;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastPointerAngleRef.current = nextAngle;
    totalMovedDegRef.current += Math.abs(delta);

    angleRef.current += delta;
    el.style.transform = `rotate(${angleRef.current.toFixed(2)}deg)`;

    const audio = audioElementRef.current;
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      const seekDelta = (delta / 360) * 18;
      const nextTime = Math.max(0, Math.min(audio.duration, audio.currentTime + seekDelta));
      audio.currentTime = nextTime;
      const direction = delta < 0 ? 'Rewind' : 'Forward';
      setScrubReadout(`${direction} · ${formatScrubTime(nextTime)}`);
    } else if (totalMovedDegRef.current > 4) {
      setScrubReadout(delta < 0 ? 'Rewinding vinyl' : 'Spinning forward');
    }
  };

  const handleVinylPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = discRef.current;
    if (el && el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    isDraggingRef.current = false;
    setIsScratching(false);
    setScrubReadout(null);

    if (totalMovedDegRef.current < 4.5) {
      onTogglePlay();
    }
  };

  const handleSwitchMode = () => {
    const nextMode = activeSide === 'A' ? 'B' : 'A';
    onFlipSide(nextMode);
    const targetTrack = nextMode === 'A' ? singlesTracks[0] : albumTracks[0];
    if (targetTrack) onSelectTrack(targetTrack);
  };

  const coverArt =
    currentTrack.previewImageSrc ??
    (currentTrack.project === 'Singles' ? profile.portraitImage : profile.albumArt);

  const visibleShelfTracks = activeSide === 'A' ? singlesTracks : albumTracks;

  const syncShelfScrollState = useCallback(() => {
    const el = shelfScrollRef.current;
    if (!el) return;
    const any = el.scrollWidth > el.clientWidth + 4;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setShelfOverflow((prev) =>
      prev.any === any && prev.left === left && prev.right === right
        ? prev
        : { any, left, right }
    );
  }, []);

  useEffect(() => {
    const el = shelfScrollRef.current;
    if (!el) return;
    syncShelfScrollState();
    const ro = new ResizeObserver(syncShelfScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [visibleShelfTracks.length, activeSide, syncShelfScrollState]);

  useEffect(() => {
    const el = shelfScrollRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLElement>('[aria-current="true"]');
    activeBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [currentTrack.id, activeSide]);

  const scrollShelfBy = (dir: -1 | 1) => {
    const el = shelfScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(220, el.clientWidth * 0.55), behavior: 'smooth' });
  };

  const renderVinylContainer = (track: Track) => {
    const isActive = currentTrack.id === track.id;
    const thumbArt =
      track.previewImageSrc ??
      (track.project === 'Singles' ? profile.portraitImage : profile.albumArt);
    const isSinglesView = activeSide === 'A';

    return (
      <li key={track.id} className="shrink-0 pt-9">
        <button
          type="button"
          onClick={() => onSelectTrack(track)}
          aria-current={isActive ? 'true' : undefined}
          aria-label={`Play ${track.title}`}
          className={`group flex cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF] ${
            isSinglesView ? 'w-28 sm:w-32' : 'w-[88px] sm:w-[102px]'
          }`}
        >
          {/* 3D Vinyl Record Sleeve Container */}
          <span
            data-active={isActive ? 'true' : 'false'}
            className="kerls-crate-sleeve relative block aspect-square w-full shrink-0"
          >
            {/* Inner black vinyl disc edge peeking smoothly out of top sleeve pocket */}
            <span
              aria-hidden="true"
              className={`absolute -top-2 left-1/2 h-[86%] w-[86%] -translate-x-1/2 rounded-full border border-white/15 bg-[#080a0f] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isActive ? '-translate-y-3' : 'group-hover:-translate-y-3.5'
              }`}
              style={{
                backgroundImage:
                  'radial-gradient(circle at center, #C83E4D 16%, #090b10 17%, rgba(255,255,255,0.06) 55%, #090b10 78%)',
              }}
            />

            {/* Square Sleeve Pocket (absolute inset-0 prevents portrait images from stretching aspect-square) */}
            <span
              className={`absolute inset-0 block overflow-hidden rounded-[4px] border bg-[#030814] shadow-[0_14px_28px_rgba(0,0,0,0.85)] transition-colors duration-300 ${
                isActive
                  ? 'border-[#C83E4D] ring-1 ring-[#C83E4D]/70'
                  : 'border-white/20 group-hover:border-white/50'
              }`}
            >
              <img
                src={thumbArt}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
            </span>
          </span>

          {/* Crisp legible label cleanly anchored beneath each sleeve */}
          <span
            className={`mt-2.5 w-full truncate text-center font-mono text-[10px] tracking-[0.1em] uppercase transition-colors duration-200 ${
              isActive
                ? 'font-semibold text-[#F3F5F7]'
                : 'text-[#97AED6]/80 group-hover:text-[#F3F5F7]'
            }`}
          >
            {track.title}
          </span>
        </button>
      </li>
    );
  };

  return (
    <section
      ref={sectionRef}
      id="discography"
      className="relative mx-auto w-full max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
    >
      {/* Clean Singles / Album Header (zero Side A / Side B phrasing) */}
      <MorphPiece
        progress={morphProgress}
        preset="heading"
        range={[0, 0.65]}
        className="flex flex-col justify-between gap-6 border-b border-white/12 pb-8 md:flex-row md:items-end"
      >
        <h2 className="font-serif text-4xl leading-none font-normal tracking-tight text-[#F3F5F7] sm:text-6xl">
          {activeSide === 'A' ? (
            <>{stageCopy.singlesHeading}</>
          ) : (
            <>
              {stageCopy.albumPrefix} <span className="italic">{stageCopy.albumHighlight}</span>
            </>
          )}
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Select release type"
            className="inline-flex rounded-full border border-white/15 bg-[#0A1838]/80 p-1 backdrop-blur-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSide === 'A'}
              onClick={() => onFlipSide('A')}
              className={`rounded-full px-5 py-2 font-mono text-[11px] tracking-[0.16em] uppercase transition-colors ${
                activeSide === 'A'
                  ? 'bg-[#F3F5F7] text-[#060E20]'
                  : 'text-[#97AED6] hover:text-[#F3F5F7]'
              }`}
            >
              {stageCopy.singlesTabLabel}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeSide === 'B'}
              onClick={() => onFlipSide('B')}
              className={`rounded-full px-5 py-2 font-mono text-[11px] tracking-[0.16em] uppercase transition-colors ${
                activeSide === 'B'
                  ? 'bg-[#C83E4D] text-white'
                  : 'text-[#97AED6] hover:text-[#F3F5F7]'
              }`}
            >
              {stageCopy.albumTabLabel}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSwitchMode}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:border-[#C83E4D]/70 hover:bg-[#C83E4D]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#E86D7A]" />
            {activeSide === 'A' ? stageCopy.playAlbumButton : stageCopy.playSinglesButton}
          </button>
        </div>
      </MorphPiece>

      {/* Interactive Listening Room Stage */}
      <MorphPiece
        progress={morphProgress}
        preset="stage"
        range={[0.14, 1]}
        className="relative mt-12 overflow-hidden rounded-[28px] border border-white/12 bg-[#030814] shadow-[0_36px_90px_rgba(2,6,18,0.85)]"
      >
        <div
          aria-hidden="true"
          className="h-[2px] w-full opacity-80"
          style={{
            background:
              'linear-gradient(90deg, rgba(61,126,255,0.75) 0%, rgba(200,62,77,0.75) 45%, rgba(217,138,78,0.65) 75%, rgba(61,126,255,0.65) 100%)',
          }}
        />

        <div className="relative px-5 pt-10 pb-0 sm:px-10 sm:pt-12">
          {/* Atmospheric wall light washes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(48% 68% at 68% 42%, rgba(61, 126, 255, 0.16) 0%, rgba(200, 62, 77, 0.08) 48%, transparent 78%), radial-gradient(38% 55% at 18% 48%, rgba(200, 62, 77, 0.12) 0%, rgba(217, 138, 78, 0.05) 45%, transparent 75%)',
            }}
          />

          {/* Main Turntable & Plaque Grid (posters removed cleanly) */}
          <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Studio Track Card */}
            <div className="order-2 lg:order-1 lg:col-span-5">
              <div className="rounded-2xl border border-white/12 bg-[#030814]/70 p-6 shadow-2xl backdrop-blur-md">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentTrack.id}
                    initial={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: prefersReducedMotion ? 1 : 0, y: prefersReducedMotion ? 0 : -6 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="font-mono text-[11px] tracking-[0.2em] text-[#97AED6] uppercase">
                      {currentTrack.project === 'Singles'
                        ? stageCopy.singlesTabLabel
                        : `${stageCopy.albumTabLabel} · ${profile.releaseTitle}`}
                    </p>

                    <h3 className="mt-2 font-serif text-4xl leading-[0.98] italic tracking-tight text-[#F3F5F7] sm:text-5xl">
                      {currentTrack.title}
                    </h3>

                    {currentTrack.featured && (
                      <p className="mt-1.5 font-mono text-xs text-[#E86D7A]">
                        feat. {currentTrack.featured}
                      </p>
                    )}

                    <p className="mt-3.5 text-sm leading-relaxed text-[#97AED6]">
                      {currentTrack.note}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-3.5 font-mono text-[10px] tracking-[0.14em] text-[#97AED6]/80 uppercase">
                  <RotateCcw className="h-3 w-3 text-[#E86D7A]" />
                  <span>{stageCopy.vinylHint}</span>
                </div>
              </div>
            </div>

            {/* Right Oversized Interactive Vinyl Disc + Wall Sleeve + Articulated Tonearm */}
            <div className="order-1 flex justify-center lg:order-2 lg:col-span-7">
              <div className="relative flex h-[280px] w-[420px] origin-center scale-[0.76] items-center justify-start pl-2 sm:h-[360px] sm:w-[540px] sm:scale-100 sm:pl-4">
                {isPlaying &&
                  !prefersReducedMotion &&
                  FLOATING_NOTES.map((note, idx) => (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className="kerls-floating-note pointer-events-none absolute z-30 font-serif text-lg select-none"
                      style={{
                        right: note.right,
                        top: note.top,
                        color: note.color,
                        animationDelay: note.delay,
                      }}
                    >
                      {note.glyph}
                    </span>
                  ))}

                {/* Live Scratch / Rewind HUD pill when dragging */}
                {scrubReadout && (
                  <div className="pointer-events-none absolute top-2 left-1/2 z-40 -translate-x-1/2 rounded-full border border-[#C83E4D]/60 bg-[#030814]/95 px-3.5 py-1 font-mono text-[11px] tracking-[0.14em] text-[#F3F5F7] uppercase shadow-xl">
                    {scrubReadout}
                  </div>
                )}

                {/* Large Interactive Draggable 12" Vinyl Record */}
                <motion.div
                  key={`vinyl-slide-${currentTrack.id}`}
                  initial={prefersReducedMotion ? false : { x: 40, opacity: 0.4 }}
                  animate={{
                    x: isPlaying || isScratching ? 168 : 132,
                    opacity: 1,
                  }}
                  transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                  className="relative z-10 h-[276px] w-[276px] shrink-0 sm:h-[316px] sm:w-[316px]"
                >
                  <div
                    ref={discRef}
                    onPointerDown={handleVinylPointerDown}
                    onPointerMove={handleVinylPointerMove}
                    onPointerUp={handleVinylPointerUp}
                    onPointerCancel={handleVinylPointerUp}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTogglePlay();
                      }
                    }}
                    role="slider"
                    tabIndex={0}
                    aria-label={`Interactive vinyl record for ${currentTrack.title}. Drag circularly to rewind or fast-forward, or click to play and pause.`}
                    aria-valuetext={scrubReadout ?? (isPlaying ? 'Playing' : 'Paused')}
                    className={`kerls-vinyl-disc relative flex h-full w-full touch-none select-none items-center justify-center rounded-full border border-white/20 shadow-[16px_28px_60px_rgba(0,0,0,0.92)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C83E4D] ${
                      isScratching ? 'cursor-grabbing scale-[1.015]' : 'cursor-grab'
                    }`}
                  >
                    {/* Fine metallic groove sheen */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-3 rounded-full border border-white/[0.06]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-10 rounded-full border border-white/[0.05]"
                    />

                    {/* Enlarged Vinyl Center Label */}
                    <div className="pointer-events-none relative h-24 w-24 overflow-hidden rounded-full border-2 border-[#C83E4D]/80 bg-[#060E20] shadow-inner sm:h-28 sm:w-28">
                      <img
                        src={coverArt}
                        alt={`${currentTrack.title} vinyl center label`}
                        className="h-full w-full object-cover opacity-95"
                      />
                      <div className="absolute inset-0 m-auto h-3.5 w-3.5 rounded-full border border-white/40 bg-[#030814]" />
                    </div>
                  </div>
                </motion.div>

                {/* Sleek Left Record Jacket Sleeve (reveals most of the large vinyl) */}
                <AnimatePresence mode="wait">
                  <motion.button
                    key={`cover-${currentTrack.id}`}
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={isPlaying ? `Pause ${currentTrack.title}` : `Play ${currentTrack.title}`}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="group absolute left-2 z-20 h-[276px] w-[276px] cursor-pointer overflow-hidden rounded-[3px] border border-white/20 bg-[#030814] shadow-[0_28px_65px_rgba(0,0,0,0.92)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF] sm:left-4 sm:h-[316px] sm:w-[316px]"
                  >
                    <img
                      src={coverArt}
                      alt={`${currentTrack.title} record sleeve`}
                      className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-black/70 via-black/25 to-transparent"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15"
                    />
                  </motion.button>
                </AnimatePresence>

                {/* Articulated Metallic Wall Tonearm */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 right-2 z-30 flex flex-col items-center sm:right-3"
                >
                  <div className="h-8 w-8 rounded-full border border-white/30 bg-gradient-to-br from-[#34466b] to-[#0a1224] shadow-[0_6px_18px_rgba(0,0,0,0.85)]" />
                  <div
                    className="h-44 w-1 origin-top rounded-full bg-gradient-to-b from-[#e2eaf7] to-[#7a8eb5] shadow-md transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-48"
                    style={{
                      transform: isPlaying || isScratching ? 'rotate(24deg)' : 'rotate(-4deg)',
                      marginTop: '-14px',
                    }}
                  >
                    <div className="absolute -bottom-2 -left-1.5 h-5 w-4 rounded-[2px] border border-white/30 bg-[#C83E4D] shadow-sm" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dynamic Spaced Vinyl Record Container Shelf (supports unlimited songs cleanly) */}
          <div className="relative z-10 mt-10">
            <div className="relative mx-auto max-w-6xl rounded-t-2xl border-x border-t border-white/12 bg-gradient-to-b from-[#0A142B]/70 to-[#040916]/90 px-4 pt-4 pb-3 shadow-[0_-12px_40px_rgba(0,0,0,0.45)] sm:px-6">
              {shelfOverflow.any && shelfOverflow.left && (
                <button
                  type="button"
                  onClick={() => scrollShelfBy(-1)}
                  aria-label="Scroll shelf left"
                  className="absolute top-1/2 left-2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#060E20]/90 text-[#F3F5F7] shadow-lg transition-colors hover:border-white/45 hover:bg-[#10244E]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              {shelfOverflow.any && shelfOverflow.right && (
                <button
                  type="button"
                  onClick={() => scrollShelfBy(1)}
                  aria-label="Scroll shelf right"
                  className="absolute top-1/2 right-2 z-30 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#060E20]/90 text-[#F3F5F7] shadow-lg transition-colors hover:border-white/45 hover:bg-[#10244E]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}

              <div
                ref={shelfScrollRef}
                onScroll={syncShelfScrollState}
                className={`overflow-x-auto pb-1 ${shelfOverflow.any ? '' : 'lg:overflow-visible'}`}
                style={{ scrollbarWidth: 'none' }}
              >
                <ul
                  aria-label="Vinyl record containers"
                  className={`mx-auto flex w-max min-w-full items-end px-2 ${
                    shelfOverflow.any ? 'justify-start' : 'justify-center'
                  } ${activeSide === 'A' ? 'gap-6 sm:gap-8' : 'gap-3.5 sm:gap-4'}`}
                >
                  {visibleShelfTracks.map((track) => renderVinylContainer(track))}
                </ul>
              </div>
            </div>

            {/* Crate Front Lip */}
            <div
              aria-hidden="true"
              className="mx-auto h-3.5 max-w-6xl rounded-b-sm border-t border-white/20 bg-gradient-to-b from-[#172546] to-[#060C1A] shadow-[0_18px_34px_rgba(0,0,0,0.85)]"
            />
          </div>
        </div>

        {/* Slatted Timber Studio Floor */}
        <div
          aria-hidden="true"
          className="kerls-studio-floor h-10 w-full border-t border-white/10 sm:h-12"
        />
      </MorphPiece>
    </section>
  );
}
