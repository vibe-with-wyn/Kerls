import { useEffect, useId, useRef } from 'react';
import { Disc3, Play, X } from 'lucide-react';
import { Track } from '../data/catalog';

interface VideoScreeningDialogProps {
  track: Track | null;
  onClose: () => void;
  onPlayFullAudio: (track: Track) => void;
}

export function VideoScreeningDialog({
  track,
  onClose,
  onPlayFullAudio,
}: VideoScreeningDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const titleId = useId();
  const open = Boolean(track?.videoPreviewSrc);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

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

  const handleClose = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[min(94vw,860px)] rounded-[24px] p-0 shadow-2xl"
    >
      {track && track.videoPreviewSrc && (
        <div className="flex flex-col bg-[#060E20] text-[#F3F5F7]">
          <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
            <div>
              <p className="font-mono text-[11px] tracking-[0.18em] text-[#97AED6] uppercase">
                {track.project}
              </p>
              <h2 id={titleId} className="mt-0.5 font-serif text-2xl italic text-[#F3F5F7]">
                {track.title}
                {track.featured ? ` (feat. ${track.featured})` : ''}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close visual preview"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#97AED6] transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative aspect-video w-full bg-[#030814]">
            <video
              ref={videoRef}
              src={track.videoPreviewSrc}
              poster={track.videoPosterSrc}
              width={1280}
              height={720}
              controls
              playsInline
              preload="none"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
            <p className="max-w-lg text-sm text-[#97AED6]">{track.note}</p>

            <button
              type="button"
              onClick={() => {
                onPlayFullAudio(track);
                handleClose();
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#d84c5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Listen in Full
              <Disc3 className="h-3.5 w-3.5 opacity-80" />
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
