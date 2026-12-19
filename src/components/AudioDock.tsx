import { MutableRefObject, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Track } from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';

interface AudioDockProps {
  track: Track | null;
  isPlaying: boolean;
  audioEnergyRef: MutableRefObject<number>;
  audioElementRef?: MutableRefObject<HTMLAudioElement | null>;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEnded: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function AudioDock({
  track,
  isPlaying,
  audioEnergyRef,
  audioElementRef,
  onTogglePlay,
  onPrev,
  onNext,
  onEnded,
}: AudioDockProps) {
  const { data } = usePortfolio();
  const fallbackCover =
    track?.project === 'Singles' ? data.profile.portraitImage : data.profile.albumArt;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const meterCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);

  // Lazily initialize Web Audio AnalyserNode on first user-triggered play
  const ensureAudioGraph = () => {
    const audio = audioRef.current;
    if (!audio || analyserRef.current) return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;
      source.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      // Fallback gracefully if AudioContext cannot attach
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !track) return;

    // Defer fetching the 2-4.5 MB audio stream until the visitor actively initiates playback
    if (!isPlaying && !audio.getAttribute('data-track-id')) {
      return;
    }

    const currentTrackId = audio.getAttribute('data-track-id');
    if (currentTrackId !== track.id) {
      audio.src = track.src;
      audio.setAttribute('data-track-id', track.id);
      setCurrentTime(0);
      setDuration(0);
    }

    if (isPlaying) {
      ensureAudioGraph();
      if (audioCtxRef.current?.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    } else {
      audio.pause();
      audioEnergyRef.current = 0;
    }
  }, [track, isPlaying, audioEnergyRef]);

  // Real-time canvas spectrum meter (zero React re-renders per frame)
  useEffect(() => {
    if (!isPlaying) {
      audioEnergyRef.current = 0;
      return;
    }

    let rafId = 0;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const drawMeter = () => {
      const analyser = analyserRef.current;
      const freqData = freqDataRef.current;
      const canvas = meterCanvasRef.current;

      let energy = 0.25;
      if (analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        const sampleCount = Math.min(14, freqData.length);
        for (let i = 0; i < sampleCount; i++) {
          sum += freqData[i];
        }
        energy = Math.min(1, sum / (sampleCount * 210));
      }
      audioEnergyRef.current = energy;

      if (canvas && !motionQuery.matches) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const bars = 14;
          const barW = 3;
          const gap = 3;
          for (let i = 0; i < bars; i++) {
            const val = freqData
              ? freqData[i % freqData.length] / 255
              : 0.2 + 0.5 * Math.abs(Math.sin(performance.now() * 0.004 + i * 0.6));
            const h = Math.max(4, val * canvas.height);
            const x = i * (barW + gap);
            const y = (canvas.height - h) * 0.5;
            ctx.fillStyle = i > 10 ? '#C83E4D' : '#3D7EFF';
            ctx.beginPath();
            ctx.roundRect(x, y, barW, h, 2);
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(drawMeter);
    };

    rafId = window.requestAnimationFrame(drawMeter);
    return () => {
      window.cancelAnimationFrame(rafId);
      audioEnergyRef.current = 0;
    };
  }, [isPlaying, audioEnergyRef]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = muted;
    }
  }, [muted]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const progressRatio = duration > 0 ? Math.min(currentTime / duration, 1) : 0;

  return (
    <>
      <audio
        ref={(node) => {
          audioRef.current = node;
          if (audioElementRef) {
            audioElementRef.current = node;
          }
        }}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={onEnded}
      />

      <AnimatePresence>
        {track && (
          <motion.aside
            aria-label="Audio player"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-4xl rounded-full border border-[#F3F5F7]/14 bg-[#0A1838]/90 px-4 py-2.5 shadow-[0_20px_50px_rgba(4,9,22,0.85)] backdrop-blur-xl sm:px-6"
          >
            <div className="flex items-center gap-3 sm:gap-5">
              {/* Track identity */}
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#F3F5F7]/15 bg-[#10244E]">
                  <img
                    src={track.previewImageSrc || fallbackCover}
                    alt=""
                    width={40}
                    height={40}
                    decoding="async"
                    className={`h-full w-full object-cover ${isPlaying ? 'vinyl-spinning' : ''}`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute right-0.5 bottom-0.5 h-2.5 w-2.5 rounded-full border border-[#0A1838] ${
                      isPlaying ? 'bg-[#C83E4D]' : 'bg-[#3D7EFF]'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#F3F5F7]">
                    {track.title}
                    {track.featured ? (
                      <span className="font-normal text-[#97AED6]"> ft. {track.featured}</span>
                    ) : null}
                  </p>
                  <p className="truncate text-xs text-[#97AED6]">
                    {track.project} · {track.producer}
                  </p>
                </div>
              </div>

              {/* Live Web Audio frequency meter */}
              <canvas
                ref={meterCanvasRef}
                width={82}
                height={22}
                aria-hidden="true"
                className="hidden shrink-0 lg:block"
              />

              {/* Scrubber on tablet/desktop */}
              <div className="hidden flex-1 items-center gap-2.5 md:flex">
                <span className="w-9 text-right text-[11px] tabular-nums text-[#97AED6]">
                  {formatTime(currentTime)}
                </span>
                <div className="relative flex h-5 flex-1 items-center">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#163168]">
                    <div
                      className="h-full origin-left bg-[#3D7EFF]"
                      style={{ transform: `scaleX(${progressRatio})` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    aria-label="Seek track position"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
                <span className="w-9 text-[11px] tabular-nums text-[#97AED6]">
                  {formatTime(duration)}
                </span>
              </div>

              {/* Transport controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous track"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#97AED6] transition-colors duration-150 hover:bg-[#163168] hover:text-[#F3F5F7]"
                >
                  <SkipBack className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#3D7EFF] text-[#F3F5F7] transition-transform duration-150 hover:scale-105 active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next track"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#97AED6] transition-colors duration-150 hover:bg-[#163168] hover:text-[#F3F5F7]"
                >
                  <SkipForward className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-[#97AED6] transition-colors duration-150 hover:bg-[#163168] hover:text-[#F3F5F7] sm:flex"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
