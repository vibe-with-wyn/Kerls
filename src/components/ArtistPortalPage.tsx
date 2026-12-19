import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { upload } from '@vercel/blob/client';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Download,
  Eye,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Music,
  Plus,
  Rocket,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  JourneyChapter,
  LookbookFrame,
  PORTFOLIO_DATA,
  PortfolioData,
  Track,
} from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';
import { optimizeImageToWebp } from '../utils/imageOptimizer';

interface ArtistPortalPageProps {
  onPreviewPortfolio: () => void;
  onExitPortal: () => void;
}

type PortalTab = 'tracks' | 'lookbook' | 'hero' | 'platforms' | 'journey' | 'booking';

const SPINE_SWATCHES = [
  '#3D7EFF',
  '#C83E4D',
  '#97AED6',
  '#D98A4E',
  '#5B8CFF',
  '#E05263',
  '#7C93BC',
  '#E86D7A',
];

function slugifyId(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `item-${Date.now()}`
  );
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function readAudioDuration(file: File): Promise<string | undefined> {
  if (!file.type.startsWith('audio/')) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (secs?: number) => {
      URL.revokeObjectURL(objectUrl);
      if (!secs || !Number.isFinite(secs) || secs <= 0) {
        resolve(undefined);
        return;
      }
      const total = Math.round(secs);
      const mins = Math.floor(total / 60);
      const rem = total % 60;
      resolve(`${mins}:${rem.toString().padStart(2, '0')}`);
    };
    const timer = window.setTimeout(() => finish(undefined), 4000);
    audio.addEventListener(
      'loadedmetadata',
      () => {
        window.clearTimeout(timer);
        finish(audio.duration);
      },
      { once: true }
    );
    audio.addEventListener(
      'error',
      () => {
        window.clearTimeout(timer);
        finish(undefined);
      },
      { once: true }
    );
    audio.src = objectUrl;
    audio.load();
  });
}

function FieldLabel({ label, hint }: { label: string; hint?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="text-xs font-medium text-[#97AED6]">{label}</span>
      {hint && <span className="font-mono text-[10px] text-[#97AED6]/55">{hint}</span>}
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <FieldLabel label={label} hint={hint} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/12 bg-[#030814]/85 px-3.5 py-2.5 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/35 focus:border-[#3D7EFF] focus:outline-none"
      />
    </label>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="block">
      <FieldLabel label={label} hint={hint} />
      <textarea
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-y rounded-xl border border-white/12 bg-[#030814]/85 px-3.5 py-2.5 text-sm leading-relaxed text-[#F3F5F7] placeholder:text-[#97AED6]/35 focus:border-[#3D7EFF] focus:outline-none"
      />
    </label>
  );
}

function MediaField({
  label,
  value,
  accept,
  kind,
  onChange,
  onUpload,
  uploadingKey,
  fieldKey,
}: {
  label: string;
  value: string;
  accept: string;
  kind: 'image' | 'audio' | 'video';
  onChange: (url: string, meta?: { duration?: string }) => void;
  onUpload: (file: File, kind: 'image' | 'audio' | 'video', fieldKey: string) => Promise<string | null>;
  uploadingKey: string | null;
  fieldKey: string;
}) {
  const isUploading = uploadingKey === fieldKey;

  return (
    <div>
      <FieldLabel label={label} hint={kind === 'image' ? 'Auto-compressed to WebP' : undefined} />
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={kind === 'image' ? '/images/...' : kind === 'audio' ? '/audio/...' : '/video/...'}
          className="min-w-0 flex-1 rounded-xl border border-white/12 bg-[#030814]/85 px-3.5 py-2 text-xs text-[#F3F5F7] placeholder:text-[#97AED6]/35 focus:border-[#3D7EFF] focus:outline-none"
        />
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/18 bg-white/[0.06] px-3.5 py-2 font-mono text-[10px] tracking-[0.12em] text-[#F3F5F7] uppercase transition-colors hover:border-[#3D7EFF] hover:bg-[#3D7EFF]/20">
          {isUploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3D7EFF]" />
          ) : (
            <Upload className="h-3.5 w-3.5 text-[#E86D7A]" />
          )}
          <span>{isUploading ? 'Uploading' : 'Upload'}</span>
          <input
            type="file"
            accept={accept}
            disabled={isUploading}
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              const [uploadedUrl, duration] = await Promise.all([
                onUpload(file, kind, fieldKey),
                kind === 'audio' ? readAudioDuration(file) : Promise.resolve(undefined),
              ]);
              if (uploadedUrl) onChange(uploadedUrl, duration ? { duration } : undefined);
            }}
          />
        </label>
      </div>
    </div>
  );
}

function PortalBackdrop({ src, poster }: { src: string; poster: string }) {
  const prefersReducedMotion = useReducedMotion();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (prefersReducedMotion) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  }, [prefersReducedMotion]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      <video
        ref={videoRef}
        src={src}
        loop
        muted
        playsInline
        width={640}
        height={480}
        poster={poster}
        preload="metadata"
        aria-hidden="true"
        className="h-full w-full scale-[1.03] object-cover grayscale contrast-125 brightness-[0.38]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#060E20]/85 via-[#030814]/45 to-[#030814]/95"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_78%_24%,rgba(200,62,77,0.22),transparent_55%),radial-gradient(circle_at_22%_75%,rgba(61,126,255,0.18),transparent_55%)]"
      />
    </div>
  );
}

export function ArtistPortalPage({ onPreviewPortfolio, onExitPortal }: ArtistPortalPageProps) {
  const { data, hasDraft, setPreviewDraft, clearPreviewDraft } = usePortfolio();
  const [draft, setDraft] = useState<PortfolioData>(() => structuredClone(data));
  const [activeTab, setActiveTab] = useState<PortalTab>('tracks');
  const [trackGroup, setTrackGroup] = useState<'singles' | 'album'>('album');

  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [authMode, setAuthMode] = useState<'vercel' | 'local-dev'>('vercel');
  const [authConfigured, setAuthConfigured] = useState(true);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    fetch('/api/portal-auth', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('Auth endpoint failed');
        return res.json();
      })
      .then((json: { authenticated?: boolean; configured?: boolean; mode?: 'vercel' | 'local-dev' }) => {
        if (!active) return;
        const authed = Boolean(json.authenticated);
        setAuthenticated(authed);
        if (!authed) clearPreviewDraft();
        setAuthConfigured(json.configured !== false);
        if (json.mode) setAuthMode(json.mode);
      })
      .catch(() => {
        if (active) setAuthError('Could not connect to portal auth endpoint.');
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, [clearPreviewDraft]);

  // Pull newest committed portfolio.json from GitHub on /portal load when authenticated (unless actively previewing a draft)
  useEffect(() => {
    if (!authenticated || hasDraft) return;
    let active = true;
    fetch('/api/portal-publish', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; portfolio?: PortfolioData } | null) => {
        if (active && json?.ok && json.portfolio) {
          setDraft(structuredClone(json.portfolio));
        }
      })
      .catch(() => {
        // Keep bundled portfolio.json on transient fetch error
      });
    return () => {
      active = false;
    };
  }, [authenticated, hasDraft]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loggingIn) return;
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/portal-auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json()) as { authenticated?: boolean; error?: string; mode?: 'vercel' | 'local-dev' };
      if (!res.ok || !json.authenticated) {
        setAuthError(json.error || 'Incorrect password');
        return;
      }
      if (json.mode) setAuthMode(json.mode);
      setAuthenticated(true);
      setPassword('');
    } catch {
      setAuthError('Login request failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/portal-auth', {
      method: 'DELETE',
      credentials: 'same-origin',
      cache: 'no-store',
    }).catch(() => { });
    clearPreviewDraft();
    setDraft(structuredClone(PORTFOLIO_DATA));
    setAuthenticated(false);
    setPassword('');
    setStatusBanner(null);
  };

  const handleMediaUpload = async (
    file: File,
    kind: 'image' | 'audio' | 'video',
    fieldKey: string
  ): Promise<string | null> => {
    setUploadingKey(fieldKey);
    setStatusBanner(null);
    try {
      const preparedFile = kind === 'image' ? await optimizeImageToWebp(file) : file;

      if (authMode === 'local-dev') {
        const base64 = await fileToBase64(preparedFile);
        const res = await fetch('/api/portal-local-upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: preparedFile.name, base64 }),
        });
        const json = (await res.json()) as { url?: string; error?: string };
        if (!res.ok || !json.url) throw new Error(json.error || 'Local upload failed');
        setStatusBanner({ type: 'ok', text: `Uploaded ${preparedFile.name}` });
        return json.url;
      }

      const safeName = preparedFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const blob = await upload(`kerls/${kind}/${Date.now()}-${safeName}`, preparedFile, {
        access: 'public',
        handleUploadUrl: '/api/portal-blob',
      });
      setStatusBanner({ type: 'ok', text: `Uploaded ${preparedFile.name} to Vercel Blob` });
      return blob.url;
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: (err as Error).message || 'Upload failed. Check Vercel Blob configuration.',
      });
      return null;
    } finally {
      setUploadingKey(null);
    }
  };

  const handlePublish = async () => {
    if (publishing) return;
    setPublishing(true);
    setStatusBanner(null);
    try {
      const res = await fetch('/api/portal-publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          portfolio: draft,
          message: `Update Kerls portfolio via Portal (${new Date().toLocaleDateString('en-US')})`,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; mode?: string };
      if (!res.ok || !json.ok) throw new Error(json.error || 'Publish failed');

      clearPreviewDraft();
      setStatusBanner({
        type: 'ok',
        text:
          json.mode === 'local-dev'
            ? 'Saved to src/data/portfolio.json locally.'
            : 'Published to GitHub! Vercel is rebuilding the live portfolio (~30–60s).',
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: (err as Error).message || 'Could not publish changes.',
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateTracksList = (group: 'singles' | 'album', nextList: Track[]) => {
    const renumbered = nextList.map((item, idx) => ({
      ...item,
      trackNumber: String(idx + 1).padStart(2, '0'),
    }));
    setDraft((prev) => ({
      ...prev,
      tracks: { ...prev.tracks, [group]: renumbered },
    }));
  };

  const moveItem = <T,>(list: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    return copy;
  };

  const uTrack = draft.tracks.album.find((t) => t.id === 'u');
  const visualizerSrc = uTrack?.videoPreviewSrc || '/video/u-visualizer.mp4';
  const visualizerPoster = uTrack?.videoPosterSrc || '/images/u-poster.webp';
  const currentTracks = draft.tracks[trackGroup];
  const allTracksForJourney = [...draft.tracks.singles, ...draft.tracks.album];

  const TABS: Array<{ id: PortalTab; label: string; icon: React.ReactNode }> = [
    { id: 'tracks', label: 'Tracks & Audio', icon: <Music className="h-3.5 w-3.5" /> },
    { id: 'lookbook', label: 'Visuals & Stills', icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: 'hero', label: 'Hero & Story', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'platforms', label: 'Stage & Platforms', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'journey', label: 'Artist Journey', icon: <MapPin className="h-3.5 w-3.5" /> },
    { id: 'booking', label: 'Booking & Site Copy', icon: <Sliders className="h-3.5 w-3.5" /> },
  ];

  if (authChecking) {
    return (
      <div className="relative z-20 flex min-h-screen items-center justify-center px-6">
        <div className="flex items-center gap-3 font-mono text-xs tracking-[0.2em] text-[#97AED6] uppercase">
          <Loader2 className="h-4 w-4 animate-spin text-[#3D7EFF]" />
          Checking Portal Session…
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <>
        <PortalBackdrop src={visualizerSrc} poster={visualizerPoster} />
        <div className="relative z-20 flex min-h-screen items-center justify-center px-6 py-16">
          <div className="w-full max-w-md rounded-3xl border border-white/14 bg-[#060E20]/75 p-8 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center">
              <button
                type="button"
                onClick={onExitPortal}
                className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.14em] text-[#97AED6] uppercase hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Site
              </button>
            </div>

            <h1 className="mt-6 font-serif text-4xl font-normal tracking-tight text-[#F3F5F7]">
              Kerls <span className="italic text-[#E86D7A]">Portal</span>
            </h1>
            <p className="mt-2 text-sm text-[#97AED6]">
              Sign in to add new songs, upload stills, or update any text on your portfolio.
            </p>

            {!authConfigured && (
              <p className="mt-4 rounded-xl border border-[#C83E4D]/40 bg-[#C83E4D]/10 px-3.5 py-2.5 text-xs text-[#E86D7A]">
                PORTAL_PASSWORD is not configured in Vercel Environment Variables yet.
              </p>
            )}

            {authMode === 'local-dev' && (
              <p className="mt-4 rounded-xl border border-[#3D7EFF]/35 bg-[#3D7EFF]/10 px-3.5 py-2.5 text-xs text-[#97AED6]">
                Local dev mode active. Default password is <code className="text-white">kerls-dev</code> (unless <code className="text-white">PORTAL_PASSWORD</code> is set).
              </p>
            )}

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-[#97AED6]">Portal Password</span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-white/15 bg-[#030814]/85 px-4 py-3 text-sm text-[#F3F5F7] placeholder:text-[#97AED6]/40 focus:border-[#3D7EFF] focus:outline-none"
                />
              </label>

              {authError && <p className="text-xs text-[#E86D7A]">{authError}</p>}

              <button
                type="submit"
                disabled={loggingIn}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#C83E4D] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#d84c5b] disabled:opacity-60"
              >
                {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-3.5 w-3.5" />}
                {loggingIn ? 'Verifying…' : 'Open Editor'}
              </button>
            </form>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="relative z-20 mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8">
      {/* Top Studio Editor Bar */}
      <header className="sticky top-4 z-30 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#060E20]/90 px-5 py-3.5 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExitPortal}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.14em] text-[#97AED6] uppercase hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Site
          </button>
          <div>
            <h1 className="font-serif text-2xl leading-none italic text-[#F3F5F7]">
              Kerls Content Portal
            </h1>
            <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[#97AED6]/75 uppercase">
              {authMode === 'local-dev' ? 'Local Dev Sync (portfolio.json)' : 'Vercel Blob + GitHub Live Sync'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setPreviewDraft(draft);
              onPreviewPortfolio();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D7EFF]/45 bg-[#3D7EFF]/15 px-4 py-2 font-mono text-[11px] tracking-[0.12em] text-[#F3F5F7] uppercase transition-colors hover:bg-[#3D7EFF]/30"
          >
            <Eye className="h-3.5 w-3.5 text-[#3D7EFF]" />
            Preview
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            title="Download portfolio.json backup"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 font-mono text-[11px] text-[#97AED6] uppercase hover:border-white/35 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>

          <button
            type="button"
            onClick={() => {
              clearPreviewDraft();
              setDraft(structuredClone(PORTFOLIO_DATA));
              setStatusBanner({ type: 'ok', text: 'Reset editor to currently deployed portfolio.json.' });
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 font-mono text-[11px] text-[#97AED6] uppercase hover:border-white/35 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={publishing}
            className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-5 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase shadow-lg transition-colors hover:bg-[#d84c5b] disabled:opacity-60"
          >
            {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            {publishing ? 'Publishing…' : 'Publish Live'}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-[#97AED6] hover:border-white/35 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {statusBanner && (
        <div
          className={`mt-5 flex items-center justify-between gap-3 rounded-2xl border px-5 py-3 text-sm ${statusBanner.type === 'ok'
            ? 'border-[#3D7EFF]/45 bg-[#10244E]/75 text-[#F3F5F7]'
            : 'border-[#C83E4D]/50 bg-[#C83E4D]/15 text-[#FFD7DC]'
            }`}
        >
          <span className="flex items-center gap-2">
            {statusBanner.type === 'ok' && <Check className="h-4 w-4 text-[#3D7EFF]" />}
            {statusBanner.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="font-mono text-xs uppercase opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav aria-label="Portal sections" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-[11px] tracking-[0.14em] uppercase transition-colors ${activeTab === tab.id
              ? 'border-[#C83E4D] bg-[#C83E4D]/20 text-white'
              : 'border-white/12 bg-[#060E20]/70 text-[#97AED6] hover:border-white/30 hover:text-white'
              }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Main Editor Panels */}
      <div className="mt-6 space-y-6 pb-20">
        {activeTab === 'tracks' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/12 bg-[#060E20]/80 p-5">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#030814] p-1">
                <button
                  type="button"
                  onClick={() => setTrackGroup('singles')}
                  className={`rounded-full px-4 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase ${trackGroup === 'singles' ? 'bg-[#F3F5F7] text-[#060E20]' : 'text-[#97AED6]'
                    }`}
                >
                  Singles ({draft.tracks.singles.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTrackGroup('album')}
                  className={`rounded-full px-4 py-1.5 font-mono text-[11px] tracking-[0.14em] uppercase ${trackGroup === 'album' ? 'bg-[#C83E4D] text-white' : 'text-[#97AED6]'
                    }`}
                >
                  Album ({draft.tracks.album.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const nextNum = String(currentTracks.length + 1).padStart(2, '0');
                  const newTrack: Track = {
                    id: `track-${Date.now()}`,
                    trackNumber: nextNum,
                    title: 'Untitled Track',
                    project: trackGroup === 'singles' ? 'Singles' : 'Unrequited Love',
                    src: '',
                    note: '',
                    previewImageSrc:
                      trackGroup === 'singles' ? draft.profile.portraitImage : draft.profile.albumArt,
                    spineColor: SPINE_SWATCHES[currentTracks.length % SPINE_SWATCHES.length],
                  };
                  updateTracksList(trackGroup, [...currentTracks, newTrack]);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#3D7EFF] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:bg-[#5B8CFF]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add {trackGroup === 'singles' ? 'Single' : 'Album Track'}
              </button>
            </div>

            {trackGroup === 'album' && (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/12 bg-[#060E20]/80 p-5">
                {draft.profile.albumArt && (
                  <img
                    src={draft.profile.albumArt}
                    alt="Album cover preview"
                    className="h-16 w-16 shrink-0 rounded-xl border border-white/15 object-cover"
                  />
                )}
                <div className="min-w-[240px] flex-1">
                  <MediaField
                    label="Album Cover Art (Default for Album Tracks & Wall Poster)"
                    value={draft.profile.albumArt}
                    accept="image/*"
                    kind="image"
                    fieldKey="tracks-album-cover"
                    uploadingKey={uploadingKey}
                    onUpload={handleMediaUpload}
                    onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, albumArt: v } }))}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateTracksList(
                      'album',
                      draft.tracks.album.map((t) => ({
                        ...t,
                        previewImageSrc: draft.profile.albumArt || undefined,
                      }))
                    );
                    setStatusBanner({
                      type: 'ok',
                      text: 'Applied Album Cover Art to all album tracks.',
                    });
                  }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/[0.06] px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:border-[#C83E4D] hover:bg-[#C83E4D]/20"
                >
                  Apply to All Album Tracks
                </button>
              </div>
            )}

            {currentTracks.map((track, idx) => (
              <div
                key={track.id}
                className="rounded-3xl border border-white/12 bg-gradient-to-br from-[#0A1838]/75 via-[#060E20]/95 to-[#030814] p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-[#E86D7A]">#{track.trackNumber}</span>
                    <h3 className="font-serif text-2xl italic text-[#F3F5F7]">{track.title || 'Untitled'}</h3>
                    {track.duration && (
                      <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] text-[#97AED6]">
                        {track.duration}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => updateTracksList(trackGroup, moveItem(currentTracks, idx, -1))}
                      className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === currentTracks.length - 1}
                      onClick={() => updateTracksList(trackGroup, moveItem(currentTracks, idx, 1))}
                      className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = currentTracks.filter((_, i) => i !== idx);
                        updateTracksList(trackGroup, filtered);
                      }}
                      className="ml-2 rounded-lg border border-[#C83E4D]/35 bg-[#C83E4D]/10 p-1.5 text-[#E86D7A] hover:bg-[#C83E4D] hover:text-white"
                      title="Delete track"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <TextInput
                    label="Song Title"
                    value={track.title}
                    onChange={(val) => {
                      const next = [...currentTracks];
                      next[idx] = { ...track, title: val };
                      updateTracksList(trackGroup, next);
                    }}
                  />
                  <TextInput
                    label="Featured Artists"
                    placeholder="e.g. Renée, HRLD VICADA"
                    value={track.featured ?? ''}
                    onChange={(val) => {
                      const next = [...currentTracks];
                      next[idx] = { ...track, featured: val || undefined };
                      updateTracksList(trackGroup, next);
                    }}
                  />
                  <TextInput
                    label="Producer"
                    placeholder="e.g. Dranoel Beatz"
                    value={track.producer ?? ''}
                    onChange={(val) => {
                      const next = [...currentTracks];
                      next[idx] = { ...track, producer: val || undefined };
                      updateTracksList(trackGroup, next);
                    }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <MediaField
                    label="MP3 Audio File"
                    value={track.src}
                    accept="audio/*"
                    kind="audio"
                    fieldKey={`track-audio-${track.id}`}
                    uploadingKey={uploadingKey}
                    onUpload={handleMediaUpload}
                    onChange={(val, meta) => {
                      const next = [...currentTracks];
                      next[idx] = {
                        ...track,
                        src: val,
                        ...(meta?.duration ? { duration: meta.duration } : {}),
                      };
                      updateTracksList(trackGroup, next);
                    }}
                  />
                  <MediaField
                    label="Cover / Vinyl Sleeve Image"
                    value={track.previewImageSrc ?? ''}
                    accept="image/*"
                    kind="image"
                    fieldKey={`track-img-${track.id}`}
                    uploadingKey={uploadingKey}
                    onUpload={handleMediaUpload}
                    onChange={(val) => {
                      const next = [...currentTracks];
                      next[idx] = { ...track, previewImageSrc: val || undefined };
                      updateTracksList(trackGroup, next);
                    }}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                  <div className="md:col-span-9">
                    <TextArea
                      label="Track Note / Story"
                      rows={2}
                      value={track.note}
                      onChange={(val) => {
                        const next = [...currentTracks];
                        next[idx] = { ...track, note: val };
                        updateTracksList(trackGroup, next);
                      }}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <FieldLabel label="Lounge Spine Color" />
                    <div className="flex flex-wrap gap-2 pt-1">
                      {SPINE_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => {
                            const next = [...currentTracks];
                            next[idx] = { ...track, spineColor: swatch };
                            updateTracksList(trackGroup, next);
                          }}
                          style={{ backgroundColor: swatch }}
                          className={`h-6 w-6 rounded-full border-2 transition-transform ${(track.spineColor || '#3D7EFF') === swatch
                            ? 'scale-110 border-white'
                            : 'border-transparent opacity-75 hover:opacity-100'
                            }`}
                          aria-label={`Select spine color ${swatch}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'lookbook' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 gap-4 rounded-3xl border border-white/12 bg-[#060E20]/80 p-6 md:grid-cols-3">
              <TextInput
                label="Section Heading Start"
                value={draft.lookbook.headingStart}
                onChange={(val) =>
                  setDraft((prev) => ({ ...prev, lookbook: { ...prev.lookbook, headingStart: val } }))
                }
              />
              <TextInput
                label="Section Heading Highlight (Italic)"
                value={draft.lookbook.headingHighlight}
                onChange={(val) =>
                  setDraft((prev) => ({
                    ...prev,
                    lookbook: { ...prev.lookbook, headingHighlight: val },
                  }))
                }
              />
              <TextInput
                label="Subtitle"
                value={draft.lookbook.subtitle}
                onChange={(val) =>
                  setDraft((prev) => ({ ...prev, lookbook: { ...prev.lookbook, subtitle: val } }))
                }
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const frame: LookbookFrame = {
                    id: `frame-${Date.now()}`,
                    src: '/images/promo-01.webp',
                    alt: 'Kerls editorial portrait',
                    caption: 'New Still',
                    aspect: 'portrait',
                  };
                  setDraft((prev) => ({
                    ...prev,
                    lookbook: { ...prev.lookbook, frames: [...prev.lookbook.frames, frame] },
                  }));
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#3D7EFF] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:bg-[#5B8CFF]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Photo Frame
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {draft.lookbook.frames.map((frame, idx) => (
                <div
                  key={frame.id}
                  className="rounded-3xl border border-white/12 bg-[#060E20]/85 p-5"
                >
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#97AED6]">Frame #{idx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            lookbook: {
                              ...prev.lookbook,
                              frames: moveItem(prev.lookbook.frames, idx, -1),
                            },
                          }))
                        }
                        className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.lookbook.frames.length - 1}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            lookbook: {
                              ...prev.lookbook,
                              frames: moveItem(prev.lookbook.frames, idx, 1),
                            },
                          }))
                        }
                        className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            lookbook: {
                              ...prev.lookbook,
                              frames: prev.lookbook.frames.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                        className="rounded-lg border border-[#C83E4D]/35 bg-[#C83E4D]/10 p-1.5 text-[#E86D7A] hover:bg-[#C83E4D] hover:text-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <img
                      src={frame.src}
                      alt={frame.alt}
                      className="h-28 w-24 shrink-0 rounded-xl border border-white/15 object-cover"
                    />
                    <div className="min-w-0 flex-1 space-y-3">
                      <MediaField
                        label="Photo Image"
                        value={frame.src}
                        accept="image/*"
                        kind="image"
                        fieldKey={`frame-${frame.id}`}
                        uploadingKey={uploadingKey}
                        onUpload={handleMediaUpload}
                        onChange={(val) => {
                          const frames = [...draft.lookbook.frames];
                          frames[idx] = { ...frame, src: val };
                          setDraft((prev) => ({ ...prev, lookbook: { ...prev.lookbook, frames } }));
                        }}
                      />
                      <TextInput
                        label="Alt Description (Accessibility)"
                        value={frame.alt}
                        onChange={(val) => {
                          const frames = [...draft.lookbook.frames];
                          frames[idx] = { ...frame, alt: val };
                          setDraft((prev) => ({ ...prev, lookbook: { ...prev.lookbook, frames } }));
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'hero' && (
          <section className="space-y-6 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
            <h2 className="font-serif text-3xl italic text-[#F3F5F7]">Hero &amp; Artist Story</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <TextInput
                label="Artist Name"
                value={draft.profile.name}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, name: v } }))}
              />
              <TextInput
                label="Genre"
                value={draft.profile.genre}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, genre: v } }))}
              />
              <TextInput
                label="Origin"
                value={draft.profile.origin}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, origin: v } }))}
              />
              <TextInput
                label="Collective"
                value={draft.profile.collective}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, collective: v } }))}
              />
              <TextInput
                label="Album Title"
                value={draft.profile.releaseTitle}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, profile: { ...p.profile, releaseTitle: v } }))
                }
              />
              <TextInput
                label="Release Date"
                value={draft.profile.releaseDate}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, releaseDate: v } }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextInput
                label="Hero Primary Line"
                value={draft.profile.tagline}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, tagline: v } }))}
              />
              <TextInput
                label="Hero Secondary Line"
                value={draft.profile.taglineSecondary}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, profile: { ...p.profile, taglineSecondary: v } }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <TextInput
                label="Hero Primary Button"
                value={draft.profile.heroBookCta}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, heroBookCta: v } }))}
              />
              <TextInput
                label="Hero Secondary Button"
                value={draft.profile.heroMeetCta}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, heroMeetCta: v } }))}
              />
              <TextInput
                label="Hero Scroll Link"
                value={draft.profile.heroSpinCta}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, heroSpinCta: v } }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <TextInput
                label="About Heading Start"
                value={draft.profile.aboutHeadingStart}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, profile: { ...p.profile, aboutHeadingStart: v } }))
                }
              />
              <TextInput
                label="About Heading Italic"
                value={draft.profile.aboutHeadingHighlight}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, profile: { ...p.profile, aboutHeadingHighlight: v } }))
                }
              />
              <TextInput
                label="About Heading End"
                value={draft.profile.aboutHeadingEnd}
                onChange={(v) =>
                  setDraft((p) => ({ ...p, profile: { ...p.profile, aboutHeadingEnd: v } }))
                }
              />
            </div>

            <TextArea
              label="Artist Bio"
              rows={4}
              value={draft.profile.bio}
              onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, bio: v } }))}
            />

            <TextArea
              label="Album Liner Note Story"
              rows={4}
              value={draft.profile.albumStory}
              onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, albumStory: v } }))}
            />

            <TextInput
              label="Album Credits"
              value={draft.profile.albumCredits}
              onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, albumCredits: v } }))}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <MediaField
                label="Hero Photo"
                value={draft.profile.heroImage}
                accept="image/*"
                kind="image"
                fieldKey="profile-hero"
                uploadingKey={uploadingKey}
                onUpload={handleMediaUpload}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, heroImage: v } }))}
              />
              <MediaField
                label="Portrait / Singles Default Image"
                value={draft.profile.portraitImage}
                accept="image/*"
                kind="image"
                fieldKey="profile-portrait"
                uploadingKey={uploadingKey}
                onUpload={handleMediaUpload}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, portraitImage: v } }))}
              />
              <MediaField
                label="Album Cover Art"
                value={draft.profile.albumArt}
                accept="image/*"
                kind="image"
                fieldKey="profile-album"
                uploadingKey={uploadingKey}
                onUpload={handleMediaUpload}
                onChange={(v) => setDraft((p) => ({ ...p, profile: { ...p.profile, albumArt: v } }))}
              />
            </div>
          </section>
        )}

        {activeTab === 'platforms' && (
          <section className="space-y-6">
            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
              <h2 className="font-serif text-3xl italic text-[#F3F5F7]">Streaming Platforms</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <TextInput
                  label="Platforms Heading Start"
                  value={draft.profile.platformsHeadingStart}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, profile: { ...p.profile, platformsHeadingStart: v } }))
                  }
                />
                <TextInput
                  label="Platforms Heading Highlight"
                  value={draft.profile.platformsHeadingHighlight}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      profile: { ...p.profile, platformsHeadingHighlight: v },
                    }))
                  }
                />
                <TextInput
                  label="Platforms Subtitle"
                  value={draft.profile.platformsSubtitle}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, profile: { ...p.profile, platformsSubtitle: v } }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {draft.profile.platforms.map((platform, idx) => (
                  <div
                    key={platform.id}
                    className="space-y-3 rounded-2xl border border-white/12 bg-[#030814]/70 p-4"
                  >
                    <TextInput
                      label="Platform Name"
                      value={platform.name}
                      onChange={(val) => {
                        const platforms = [...draft.profile.platforms];
                        platforms[idx] = { ...platform, name: val };
                        setDraft((p) => ({ ...p, profile: { ...p.profile, platforms } }));
                      }}
                    />
                    <TextInput
                      label="Subtitle"
                      value={platform.subtitle}
                      onChange={(val) => {
                        const platforms = [...draft.profile.platforms];
                        platforms[idx] = { ...platform, subtitle: val };
                        setDraft((p) => ({ ...p, profile: { ...p.profile, platforms } }));
                      }}
                    />
                    <TextInput
                      label="CTA Label"
                      value={platform.cta}
                      onChange={(val) => {
                        const platforms = [...draft.profile.platforms];
                        platforms[idx] = { ...platform, cta: val };
                        setDraft((p) => ({ ...p, profile: { ...p.profile, platforms } }));
                      }}
                    />
                    <TextInput
                      label="URL"
                      value={platform.url}
                      onChange={(val) => {
                        const platforms = [...draft.profile.platforms];
                        platforms[idx] = { ...platform, url: val };
                        setDraft((p) => ({ ...p, profile: { ...p.profile, platforms } }));
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-3xl italic text-[#F3F5F7]">
                  Listening Room View &amp; Labels
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#97AED6]/80 uppercase">
                    Default View
                  </span>
                  <div className="inline-flex rounded-full border border-white/15 bg-[#030814] p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          site: {
                            ...p.site,
                            musicStage: { ...p.site.musicStage, defaultView: 'wall' },
                          },
                        }))
                      }
                      className={`rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${(draft.site.musicStage.defaultView ?? 'wall') === 'wall'
                        ? 'bg-[#F3F5F7] text-[#060E20]'
                        : 'text-[#97AED6] hover:text-white'
                        }`}
                    >
                      {draft.site.musicStage.recordWallLabel || 'Record Wall'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          site: {
                            ...p.site,
                            musicStage: { ...p.site.musicStage, defaultView: 'lounge' },
                          },
                        }))
                      }
                      className={`rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase transition-colors ${draft.site.musicStage.defaultView === 'lounge'
                        ? 'bg-[#C83E4D] text-white'
                        : 'text-[#97AED6] hover:text-white'
                        }`}
                    >
                      {draft.site.musicStage.studioLoungeLabel || 'Studio Lounge'}
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <TextInput
                  label="View Switcher Bar Label"
                  value={draft.site.musicStage.viewBarLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, musicStage: { ...p.site.musicStage, viewBarLabel: v } },
                    }))
                  }
                />
                <TextInput
                  label="Record Wall Option Label"
                  value={draft.site.musicStage.recordWallLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, musicStage: { ...p.site.musicStage, recordWallLabel: v } },
                    }))
                  }
                />
                <TextInput
                  label="Studio Lounge Option Label"
                  value={draft.site.musicStage.studioLoungeLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: {
                        ...p.site,
                        musicStage: { ...p.site.musicStage, studioLoungeLabel: v },
                      },
                    }))
                  }
                />
                <TextInput
                  label="Singles Heading"
                  value={draft.site.musicStage.singlesHeading}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, musicStage: { ...p.site.musicStage, singlesHeading: v } },
                    }))
                  }
                />
                <TextInput
                  label="Album Heading Prefix"
                  value={draft.site.musicStage.albumPrefix}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, musicStage: { ...p.site.musicStage, albumPrefix: v } },
                    }))
                  }
                />
                <TextInput
                  label="Album Heading Italic"
                  value={draft.site.musicStage.albumHighlight}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, musicStage: { ...p.site.musicStage, albumHighlight: v } },
                    }))
                  }
                />
              </div>
              <TextInput
                label="Vinyl Drag Hint"
                value={draft.site.musicStage.vinylHint}
                onChange={(v) =>
                  setDraft((p) => ({
                    ...p,
                    site: { ...p.site, musicStage: { ...p.site.musicStage, vinylHint: v } },
                  }))
                }
              />
            </div>
          </section>
        )}

        {activeTab === 'journey' && (
          <section className="space-y-6">
            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif text-3xl italic text-[#F3F5F7]">Artist Journey Page</h2>
                <button
                  type="button"
                  onClick={() => {
                    const ch: JourneyChapter = {
                      id: slugifyId(`chapter-${Date.now()}`),
                      era: 'New Era',
                      title: 'New Chapter',
                      narrative: '',
                      reflection: '',
                      imageSrc: draft.profile.portraitImage,
                      imageAlt: 'Kerls chapter portrait',
                      featuredTrackIds: [],
                    };
                    setDraft((p) => ({
                      ...p,
                      journey: { ...p.journey, chapters: [...p.journey.chapters, ch] },
                    }));
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#3D7EFF] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase hover:bg-[#5B8CFF]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Chapter
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextInput
                  label="Journey Headline"
                  value={draft.journey.headline}
                  onChange={(v) => setDraft((p) => ({ ...p, journey: { ...p.journey, headline: v } }))}
                />
                <TextInput
                  label="Back Button Label"
                  value={draft.journey.backLabel}
                  onChange={(v) => setDraft((p) => ({ ...p, journey: { ...p.journey, backLabel: v } }))}
                />
              </div>

              <TextArea
                label="Journey Opening Intro"
                rows={2}
                value={draft.journey.intro}
                onChange={(v) => setDraft((p) => ({ ...p, journey: { ...p.journey, intro: v } }))}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextInput
                  label="Closing Reflection Title"
                  value={draft.journey.closingHeadline}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, journey: { ...p.journey, closingHeadline: v } }))
                  }
                />
                <TextInput
                  label="Closing Reflection Subcopy"
                  value={draft.journey.closingExtra}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, journey: { ...p.journey, closingExtra: v } }))
                  }
                />
              </div>
            </div>

            {draft.journey.chapters.map((chapter, idx) => (
              <div
                key={chapter.id}
                className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-serif text-2xl italic text-[#F3F5F7]">
                    Chapter {idx + 1}: {chapter.era || chapter.title}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          journey: {
                            ...p.journey,
                            chapters: moveItem(p.journey.chapters, idx, -1),
                          },
                        }))
                      }
                      className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === draft.journey.chapters.length - 1}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          journey: {
                            ...p.journey,
                            chapters: moveItem(p.journey.chapters, idx, 1),
                          },
                        }))
                      }
                      className="rounded-lg border border-white/15 p-1.5 text-[#97AED6] hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          journey: {
                            ...p.journey,
                            chapters: p.journey.chapters.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="rounded-lg border border-[#C83E4D]/35 bg-[#C83E4D]/10 p-1.5 text-[#E86D7A] hover:bg-[#C83E4D] hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <TextInput
                    label="Era Badge"
                    value={chapter.era}
                    onChange={(val) => {
                      const chapters = [...draft.journey.chapters];
                      chapters[idx] = { ...chapter, era: val };
                      setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                    }}
                  />
                  <TextInput
                    label="Chapter Title"
                    value={chapter.title}
                    onChange={(val) => {
                      const chapters = [...draft.journey.chapters];
                      chapters[idx] = { ...chapter, title: val };
                      setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                    }}
                  />
                </div>

                <TextArea
                  label="Story Narrative"
                  rows={3}
                  value={chapter.narrative}
                  onChange={(val) => {
                    const chapters = [...draft.journey.chapters];
                    chapters[idx] = { ...chapter, narrative: val };
                    setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                  }}
                />

                <TextArea
                  label="Quote / Reflection"
                  rows={2}
                  value={chapter.reflection}
                  onChange={(val) => {
                    const chapters = [...draft.journey.chapters];
                    chapters[idx] = { ...chapter, reflection: val };
                    setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                  }}
                />

                <MediaField
                  label="Chapter Image"
                  value={chapter.imageSrc}
                  accept="image/*"
                  kind="image"
                  fieldKey={`journey-img-${chapter.id}`}
                  uploadingKey={uploadingKey}
                  onUpload={handleMediaUpload}
                  onChange={(val) => {
                    const chapters = [...draft.journey.chapters];
                    chapters[idx] = { ...chapter, imageSrc: val };
                    setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                  }}
                />

                <div>
                  <FieldLabel label="Playable Songs in This Chapter" />
                  <div className="flex flex-wrap gap-2">
                    {allTracksForJourney.map((t) => {
                      const selected = chapter.featuredTrackIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            const nextIds = selected
                              ? chapter.featuredTrackIds.filter((id) => id !== t.id)
                              : [...chapter.featuredTrackIds, t.id];
                            const chapters = [...draft.journey.chapters];
                            chapters[idx] = { ...chapter, featuredTrackIds: nextIds };
                            setDraft((p) => ({ ...p, journey: { ...p.journey, chapters } }));
                          }}
                          className={`rounded-full border px-3 py-1 text-xs transition-colors ${selected
                            ? 'border-[#C83E4D] bg-[#C83E4D]/25 text-white'
                            : 'border-white/12 bg-white/[0.03] text-[#97AED6] hover:border-white/30'
                            }`}
                        >
                          {t.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </section>
        )}

        {activeTab === 'booking' && (
          <section className="space-y-6">
            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
              <h2 className="font-serif text-3xl italic text-[#F3F5F7]">Booking &amp; Inquiries</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextInput
                  label="Booking Email"
                  value={draft.booking.managementEmail}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, booking: { ...p.booking, managementEmail: v } }))
                  }
                />
                <TextInput
                  label="Facebook Messenger Chat URL"
                  value={draft.booking.messengerUrl}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, booking: { ...p.booking, messengerUrl: v } }))
                  }
                />
                <TextInput
                  label="Submit Button Label"
                  value={draft.booking.submitButtonLabel}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, booking: { ...p.booking, submitButtonLabel: v } }))
                  }
                />
                <TextInput
                  label="Notes Placeholder"
                  value={draft.booking.notesPlaceholder}
                  onChange={(v) =>
                    setDraft((p) => ({ ...p, booking: { ...p.booking, notesPlaceholder: v } }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextArea
                  label="Event Format Options (one per line)"
                  rows={4}
                  value={draft.booking.eventScopes.join('\n')}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      booking: { ...p.booking, eventScopes: v.split('\n').filter(Boolean) },
                    }))
                  }
                />
                <TextArea
                  label="Estimated Budget Ranges (one per line)"
                  rows={4}
                  value={draft.booking.budgetRanges.join('\n')}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      booking: { ...p.booking, budgetRanges: v.split('\n').filter(Boolean) },
                    }))
                  }
                />
              </div>
            </div>

            <div className="space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/85 p-6">
              <h2 className="font-serif text-3xl italic text-[#F3F5F7]">
                Preloader, Navigation &amp; Footer Copy
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <TextInput
                  label="Preloader: Enter with Sound"
                  value={draft.site.preloader.enterWithSoundLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: {
                        ...p.site,
                        preloader: { ...p.site.preloader, enterWithSoundLabel: v },
                      },
                    }))
                  }
                />
                <TextInput
                  label="Preloader: Enter Without Sound"
                  value={draft.site.preloader.enterWithoutSoundLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: {
                        ...p.site,
                        preloader: { ...p.site.preloader, enterWithoutSoundLabel: v },
                      },
                    }))
                  }
                />
                <TextInput
                  label="Top Nav CTA Button"
                  value={draft.site.nav.bookingCtaLabel}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, nav: { ...p.site.nav, bookingCtaLabel: v } },
                    }))
                  }
                />
                <TextInput
                  label="Footer Copyright Text"
                  value={draft.site.footer.copyrightText}
                  onChange={(v) =>
                    setDraft((p) => ({
                      ...p,
                      site: { ...p.site, footer: { ...p.site.footer, copyrightText: v } },
                    }))
                  }
                />
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
