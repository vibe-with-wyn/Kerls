import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { LOOKBOOK_FRAMES, LookbookFrame } from '../data/catalog';
import { MorphPiece, MorphPreset, useSectionMorph } from './ScrollMorphSection';

const INITIAL_VISIBLE_COUNT = 8;

export function PromoLookbookRail() {
  const prefersReducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Subtle compositor-only scroll parallax separating odd/even editorial columns
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const oddColumnY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [20, -20]);
  const evenColumnY = useTransform(scrollYProgress, [0, 1], prefersReducedMotion ? [0, 0] : [-14, 24]);

  const visibleFrames =
    showAll || LOOKBOOK_FRAMES.length <= INITIAL_VISIBLE_COUNT
      ? LOOKBOOK_FRAMES
      : LOOKBOOK_FRAMES.slice(0, INITIAL_VISIBLE_COUNT);

  const activeFrame: LookbookFrame | null =
    activeIndex !== null ? LOOKBOOK_FRAMES[activeIndex] ?? null : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeFrame && !dialog.open) {
      dialog.showModal();
    } else if (!activeFrame && dialog.open) {
      dialog.close();
    }
  }, [activeFrame]);

  // Keyboard Prev/Next navigation inside exhibition dialog
  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + LOOKBOOK_FRAMES.length) % LOOKBOOK_FRAMES.length
        );
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % LOOKBOOK_FRAMES.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex]);

  // Progressive fallback for browsers without native closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const stepFrame = (dir: -1 | 1) => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex + dir + LOOKBOOK_FRAMES.length) % LOOKBOOK_FRAMES.length);
  };

  return (
    <section
      ref={sectionRef}
      id="lookbook"
      className="relative overflow-hidden border-b border-white/10 bg-[#030814]/50 py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <MorphPiece
          progress={morphProgress}
          preset="heading"
          range={[0, 0.58]}
          className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-end"
        >
          <h2 className="font-serif text-4xl font-normal tracking-tight text-[#F3F5F7] sm:text-6xl">
            Visuals &amp; <span className="italic text-[#E86D7A]">Stills</span>
          </h2>
          <p className="max-w-xs text-sm text-[#97AED6]">
            Select any frame to inspect and browse the collection.
          </p>
        </MorphPiece>

        {/* Multi-row staggered 4-column Awwwards exhibition grid */}
        <ul
          aria-label="Kerls photography gallery"
          className="kerls-gallery-grid mt-14 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7"
        >
          {visibleFrames.map((frame, idx) => {
            const isEvenCol = idx % 2 === 1;
            const colPresets: MorphPreset[] = ['left', 'card-left', 'card-right', 'right'];

            return (
              <motion.li
                key={frame.id}
                style={{ y: isEvenCol ? evenColumnY : oddColumnY }}
                className={`kerls-gallery-item ${isEvenCol ? 'lg:mt-10' : ''}`}
              >
                <MorphPiece
                  progress={morphProgress}
                  preset={colPresets[idx % 4]}
                  range={[0.12 + (idx % 4) * 0.06, 0.9 + (idx % 4) * 0.03]}
                >
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Open ${frame.caption} portrait in exhibition view`}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF]"
                  >
                    <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/12 bg-[#060E20] shadow-[0_24px_54px_rgba(0,0,0,0.65)]">
                      <img
                        src={frame.src}
                        alt={frame.alt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full scale-100 object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                      />

                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030814]/75 via-transparent to-transparent opacity-55 transition-opacity duration-500 group-hover:opacity-85"
                      />
                    </div>

                    <p className="mt-4 px-1 font-serif text-2xl italic tracking-tight text-[#F3F5F7] transition-colors duration-300 group-hover:text-white">
                      {frame.caption}
                    </p>
                  </button>
                </MorphPiece>
              </motion.li>
            );
          })}
        </ul>

        {LOOKBOOK_FRAMES.length > INITIAL_VISIBLE_COUNT && (
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 font-mono text-xs tracking-[0.16em] text-[#F3F5F7] uppercase transition-colors hover:border-white/35 hover:bg-white/10"
            >
              {showAll ? 'Show Fewer Stills' : `View All Stills (${LOOKBOOK_FRAMES.length})`}
            </button>
          </div>
        )}
      </div>

      {/* Exhibition Lightbox Dialog with thumbnail strip */}
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={() => setActiveIndex(null)}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="m-auto w-[min(94vw,760px)] rounded-[24px] p-0 shadow-2xl"
      >
        {activeFrame && activeIndex !== null && (
          <div className="flex flex-col bg-[#060E20] text-[#F3F5F7]">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h3 id={titleId} className="font-serif text-2xl italic text-[#F3F5F7]">
                {activeFrame.caption}
              </h3>

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Close frame preview"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#97AED6] transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative flex max-h-[65vh] items-center justify-center overflow-hidden bg-[#030814] p-4 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.img
                  key={activeFrame.id}
                  src={activeFrame.src}
                  alt={activeFrame.alt}
                  initial={{
                    opacity: prefersReducedMotion ? 1 : 0,
                    scale: prefersReducedMotion ? 1 : 0.98,
                  }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{
                    opacity: prefersReducedMotion ? 1 : 0,
                    scale: prefersReducedMotion ? 1 : 0.98,
                  }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="max-h-[58vh] w-auto rounded-lg object-contain shadow-2xl"
                />
              </AnimatePresence>
            </div>

            {/* Thumbnail strip + Prev/Next */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
              <div className="flex items-center gap-2 overflow-x-auto py-1">
                {LOOKBOOK_FRAMES.map((thumb, i) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    aria-label={`View ${thumb.caption}`}
                    className={`h-11 w-9 shrink-0 overflow-hidden rounded-md border transition-opacity ${
                      i === activeIndex
                        ? 'border-[#C83E4D] opacity-100'
                        : 'border-white/15 opacity-50 hover:opacity-85'
                    }`}
                  >
                    <img src={thumb.src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs tracking-[0.16em] text-[#97AED6]">
                  {String(activeIndex + 1).padStart(2, '0')} /{' '}
                  {String(LOOKBOOK_FRAMES.length).padStart(2, '0')}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepFrame(-1)}
                    aria-label="Previous still"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F3F5F7] transition-colors hover:border-white/35 hover:bg-[#10244E]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepFrame(1)}
                    aria-label="Next still"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#F3F5F7] transition-colors hover:border-white/35 hover:bg-[#10244E]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
