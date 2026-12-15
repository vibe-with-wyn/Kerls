import {
  ALL_TRACKS,
  ARTIST_PROFILE,
  LOOKBOOK_FRAMES,
  UNREQUITED_LOVE_TRACKS,
} from '../data/catalog';

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

function preloadAudioReady(src: string, mode: 'auto' | 'metadata'): Promise<void> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = mode;
    const done = () => {
      audio.removeEventListener('canplay', done);
      audio.removeEventListener('loadedmetadata', done);
      audio.removeEventListener('error', done);
      resolve();
    };
    audio.addEventListener(mode === 'auto' ? 'canplay' : 'loadedmetadata', done, { once: true });
    audio.addEventListener('error', done, { once: true });
    audio.src = src;
    audio.load();
  });
}

/**
 * Tier 1 (Blocking, minimal): preloads only the hero/vinyl visuals and the
 * default opening track ("Confession") so playback and above-the-fold visuals
 * start immediately upon entry, capped by a safety timeout.
 */
export function preloadEssentialAssets(
  onProgress: (ratio: number) => void,
  timeoutMs = 3500
): Promise<void> {
  const defaultTrack = UNREQUITED_LOVE_TRACKS[0];
  const essentialImages = Array.from(
    new Set(
      [
        '/images/promo-05.webp',
        ARTIST_PROFILE.heroImage,
        ARTIST_PROFILE.portraitImage,
        ARTIST_PROFILE.albumArt,
        ARTIST_PROFILE.ambientPoster,
        defaultTrack?.previewImageSrc,
      ].filter((src): src is string => Boolean(src))
    )
  );

  const tasks: Promise<void>[] = essentialImages.map((src) => preloadImage(src));
  if (defaultTrack?.src) {
    tasks.push(preloadAudioReady(defaultTrack.src, 'auto'));
  }

  const total = tasks.length;
  if (total === 0) {
    onProgress(1);
    return Promise.resolve();
  }

  let completed = 0;
  onProgress(0);

  const tracked = tasks.map((task) =>
    task.then(() => {
      completed += 1;
      onProgress(completed / total);
    })
  );

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      onProgress(1);
      resolve();
    }, timeoutMs);

    Promise.all(tracked).then(() => {
      window.clearTimeout(timer);
      onProgress(1);
      resolve();
    });
  });
}

let backgroundStarted = false;

/**
 * Tier 2 (Non-blocking background): gently warms remaining gallery stills,
 * track covers, and audio metadata during browser idle slices after entry.
 */
export function preloadBackgroundCatalog(): void {
  if (backgroundStarted) return;
  backgroundStarted = true;

  const secondaryImages = Array.from(
    new Set(
      [
        ...ALL_TRACKS.map((t) => t.previewImageSrc),
        ...LOOKBOOK_FRAMES.map((f) => f.src),
      ].filter((src): src is string => Boolean(src))
    )
  );

  const secondaryAudio = ALL_TRACKS.slice(1).map((t) => t.src);

  const scheduleIdle = (cb: () => void) => {
    const win = window as Window & {
      requestIdleCallback?: (fn: () => void, opts?: { timeout: number }) => number;
    };
    if (win.requestIdleCallback) {
      win.requestIdleCallback(cb, { timeout: 1500 });
    } else {
      window.setTimeout(cb, 350);
    }
  };

  let imgIdx = 0;
  const loadNextImageBatch = () => {
    if (imgIdx >= secondaryImages.length) {
      let audioIdx = 0;
      const loadNextAudio = () => {
        if (audioIdx >= secondaryAudio.length) return;
        const src = secondaryAudio[audioIdx++];
        preloadAudioReady(src, 'metadata').then(() => scheduleIdle(loadNextAudio));
      };
      scheduleIdle(loadNextAudio);
      return;
    }

    const batch = secondaryImages.slice(imgIdx, imgIdx + 2);
    imgIdx += 2;
    Promise.all(batch.map((src) => preloadImage(src))).then(() => scheduleIdle(loadNextImageBatch));
  };

  scheduleIdle(loadNextImageBatch);
}
