import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowUp, ArrowUpRight, Disc3, Mail, Radio } from 'lucide-react';
import { Track } from './data/catalog';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { TwilightOceanCanvas } from './components/TwilightOceanCanvas';
import { CursivePreloader } from './components/CursivePreloader';
import { KerlsSignatureSvg } from './components/KerlsSignatureSvg';
import { EditorialHero } from './components/EditorialHero';
import { VinylTurntableStage } from './components/VinylTurntableStage';
import { PlatformsSection } from './components/PlatformsSection';
import { PromoLookbookRail } from './components/PromoLookbookRail';
import { StudioVaultSection } from './components/StudioVaultSection';
import { ContactBookingSection, InquiryKind } from './components/ContactBookingSection';
import { AudioDock } from './components/AudioDock';
import { preloadBackgroundCatalog } from './utils/assetPreloader';

const loadSoulLoungeStage = () =>
  import('./components/SoulLoungeStage').then((m) => ({ default: m.SoulLoungeStage }));
const loadArtistJourneyPage = () =>
  import('./components/ArtistJourneyPage').then((m) => ({ default: m.ArtistJourneyPage }));
const loadArtistPortalPage = () =>
  import('./components/ArtistPortalPage').then((m) => ({ default: m.ArtistPortalPage }));
const loadVideoScreeningDialog = () =>
  import('./components/VideoScreeningDialog').then((m) => ({
    default: m.VideoScreeningDialog,
  }));

const SoulLoungeStage = lazy(loadSoulLoungeStage);
const ArtistJourneyPage = lazy(loadArtistJourneyPage);
const ArtistPortalPage = lazy(loadArtistPortalPage);
const VideoScreeningDialog = lazy(loadVideoScreeningDialog);

type RoutePage = 'home' | 'journey' | 'portal';

function getInitialRoute(): RoutePage {
  const path = window.location.pathname;
  if (path === '/journey') return 'journey';
  if (path === '/portal' || path === '/admin') return 'portal';
  return 'home';
}

function AppShell() {
  const { data, hasDraft, clearPreviewDraft } = usePortfolio();
  const site = data.site;
  const profile = data.profile;
  const singlesTracks = data.tracks.singles;
  const albumTracks = data.tracks.album;
  const allTracks = [...singlesTracks, ...albumTracks];

  const [currentPage, setCurrentPage] = useState<RoutePage>(getInitialRoute);
  const [preloaderDone, setPreloaderDone] = useState(() => getInitialRoute() === 'portal');
  const [activeSide, setActiveSide] = useState<'A' | 'B'>('B');
  const [musicStageOption, setMusicStageOption] = useState<'wall' | 'lounge'>(() =>
    site.musicStage.defaultView === 'lounge' ? 'lounge' : 'wall'
  );
  const [currentTrack, setCurrentTrack] = useState<Track>(
    () => albumTracks[0] ?? singlesTracks[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [inquiryKind, setInquiryKind] = useState<InquiryKind>('event');
  const [screeningTrack, setScreeningTrack] = useState<Track | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const audioEnergyRef = useRef(0);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 420;
      setShowBackToTop((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = getInitialRoute();
      setCurrentPage(next);
      if (next === 'portal') setPreloaderDone(true);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Ensure draft preview banner only remains active while portal session is still authenticated
  useEffect(() => {
    if (!hasDraft || currentPage === 'portal') return;
    let active = true;
    fetch('/api/portal-auth', { credentials: 'same-origin', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((json: { authenticated?: boolean }) => {
        if (active && !json.authenticated) {
          clearPreviewDraft();
        }
      })
      .catch(() => {
        if (active) clearPreviewDraft();
      });
    return () => {
      active = false;
    };
  }, [hasDraft, currentPage, clearPreviewDraft]);

  // Keep active track synced if edited/reordered in portal preview
  useEffect(() => {
    const updated = allTracks.find((t) => t.id === currentTrack?.id);
    if (updated) {
      setCurrentTrack(updated);
    } else if (albumTracks[0] ?? singlesTracks[0]) {
      setCurrentTrack(albumTracks[0] ?? singlesTracks[0]);
    }
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync default listening room view when changed via portal preview/publish
  useEffect(() => {
    setMusicStageOption(site.musicStage.defaultView === 'lounge' ? 'lounge' : 'wall');
  }, [site.musicStage.defaultView]);

  const openPortalPage = useCallback(() => {
    if (window.location.pathname !== '/portal') {
      window.history.pushState({}, '', '/portal');
    }
    setPreloaderDone(true);
    setIsPlaying(false);
    setCurrentPage('portal');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const openJourneyPage = useCallback(() => {
    if (window.location.pathname !== '/journey') {
      window.history.pushState({}, '', '/journey');
    }
    setCurrentPage('journey');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const navigateToPortfolio = useCallback((sectionHash?: string) => {
    const targetUrl = sectionHash && sectionHash !== '#top' ? `/${sectionHash}` : '/';
    if (window.location.pathname !== '/' || window.location.hash !== (sectionHash ?? '')) {
      window.history.pushState({}, '', targetUrl);
    }
    setCurrentPage('home');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!sectionHash || sectionHash === '#top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        const el = document.getElementById(sectionHash.replace(/^#/, ''));
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }, []);

  const jumpToBooking = useCallback(
    (kind: InquiryKind = 'event') => {
      setInquiryKind(kind);
      if (currentPage === 'journey') {
        navigateToPortfolio('#booking');
        return;
      }
      const el = document.getElementById('booking');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [currentPage, navigateToPortfolio]
  );

  const currentIndex = allTracks.findIndex((t) => t.id === currentTrack.id);

  const handleSelectTrack = useCallback(
    (track: Track) => {
      if (currentTrack?.id === track.id) {
        setIsPlaying((prev) => !prev);
      } else {
        setCurrentTrack(track);
        setIsPlaying(true);
        setActiveSide(track.project === 'Singles' ? 'A' : 'B');
      }
    },
    [currentTrack]
  );

  const handleFlipSide = useCallback((side: 'A' | 'B') => {
    setActiveSide(side);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handleStepTrack = useCallback(
    (dir: -1 | 1) => {
      if (allTracks.length === 0) return;
      const idx = currentIndex >= 0 ? currentIndex : 0;
      const next = allTracks[(idx + dir + allTracks.length) % allTracks.length];
      setCurrentTrack(next);
      setIsPlaying(true);
      setActiveSide(next.project === 'Singles' ? 'A' : 'B');
    },
    [currentIndex, allTracks]
  );

  const handlePreloaderComplete = useCallback(
    (withSound: boolean) => {
      setPreloaderDone(true);
      preloadBackgroundCatalog(data);
      if (withSound) {
        const openingTrack = albumTracks[0] ?? singlesTracks[0];
        if (openingTrack) {
          setCurrentTrack(openingTrack);
          setActiveSide(openingTrack.project === 'Singles' ? 'A' : 'B');
          setIsPlaying(true);
        }
      }
    },
    [data, albumTracks, singlesTracks]
  );

  useEffect(() => {
    document.body.style.overflow = preloaderDone ? '' : 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [preloaderDone]);

  useEffect(() => {
    if (!preloaderDone || screeningTrack || currentPage === 'portal') return;

    const handleSpaceToggle = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'input, textarea, select, button, a, [role="button"], [role="slider"], [contenteditable="true"], dialog[open]',
        )
      ) {
        return;
      }
      e.preventDefault();
      handleTogglePlay();
    };

    window.addEventListener('keydown', handleSpaceToggle);
    return () => window.removeEventListener('keydown', handleSpaceToggle);
  }, [preloaderDone, screeningTrack, handleTogglePlay]);

  if (currentPage === 'portal') {
    return (
      <MotionConfig reducedMotion="user">
        <div className="relative min-h-screen overflow-x-clip bg-[#060E20] text-[#F3F5F7]">
          <TwilightOceanCanvas isPlaying={false} audioEnergyRef={audioEnergyRef} />
          <Suspense
            fallback={
              <div className="relative z-20 flex min-h-screen items-center justify-center font-mono text-xs tracking-[0.2em] text-[#97AED6] uppercase">
                Loading Kerls Portal…
              </div>
            }
          >
            <ArtistPortalPage
              onPreviewPortfolio={() => navigateToPortfolio('#top')}
              onExitPortal={() => navigateToPortfolio('#top')}
            />
          </Suspense>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip bg-[#060E20] text-[#F3F5F7]">
        <TwilightOceanCanvas isPlaying={isPlaying} audioEnergyRef={audioEnergyRef} />

        <div
          aria-hidden="true"
          className="kerls-film-grain pointer-events-none fixed inset-0 z-10 opacity-[0.06]"
        />

        {!preloaderDone && <CursivePreloader onComplete={handlePreloaderComplete} />}

        {hasDraft && (
          <div className="fixed bottom-24 left-6 z-40 flex flex-wrap items-center gap-2.5 rounded-full border border-[#3D7EFF]/45 bg-[#0A1838]/95 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-[#F3F5F7] uppercase shadow-2xl backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#3D7EFF]" />
            <span>Draft Preview Active</span>
            <button
              type="button"
              onClick={openPortalPage}
              className="rounded-full bg-[#3D7EFF] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-[#5B8CFF]"
            >
              Back to Portal
            </button>
            <button
              type="button"
              onClick={clearPreviewDraft}
              className="rounded-full border border-white/20 px-2.5 py-1 text-[10px] text-[#97AED6] hover:text-white"
            >
              Discard
            </button>
          </div>
        )}

        {/* Alexandra-inspired Side A / Side B Header */}
        <header className="fixed inset-x-0 top-0 z-30 border-b border-white/10 bg-[#060E20]/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5 lg:px-10">
            <a
              href={currentPage === 'journey' ? '/#top' : '#top'}
              onClick={(e) => {
                if (currentPage === 'journey') {
                  e.preventDefault();
                  navigateToPortfolio('#top');
                }
              }}
              className="font-serif text-2xl italic tracking-tight text-[#F3F5F7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF]"
            >
              {profile.name}
            </a>

            <nav aria-label="Primary sections" className="hidden items-center gap-7 md:flex">
              <a
                href={currentPage === 'journey' ? '/#about' : '#about'}
                onClick={(e) => {
                  if (currentPage === 'journey') {
                    e.preventDefault();
                    navigateToPortfolio('#about');
                  }
                }}
                className="font-mono text-[11px] tracking-[0.18em] text-[#97AED6] uppercase transition-colors hover:text-white"
              >
                {site.nav.aboutLabel}
              </a>
              <a
                href={currentPage === 'journey' ? '/#discography' : '#discography'}
                onClick={(e) => {
                  handleFlipSide('A');
                  if (currentPage === 'journey') {
                    e.preventDefault();
                    navigateToPortfolio('#discography');
                  }
                }}
                className={`font-mono text-[11px] tracking-[0.18em] uppercase transition-colors ${
                  currentPage === 'home' && activeSide === 'A'
                    ? 'text-[#F3F5F7]'
                    : 'text-[#97AED6] hover:text-white'
                }`}
              >
                {site.nav.singlesLabel}
              </a>
              <a
                href={currentPage === 'journey' ? '/#discography' : '#discography'}
                onClick={(e) => {
                  handleFlipSide('B');
                  if (currentPage === 'journey') {
                    e.preventDefault();
                    navigateToPortfolio('#discography');
                  }
                }}
                className={`font-mono text-[11px] tracking-[0.18em] uppercase transition-colors ${
                  currentPage === 'home' && activeSide === 'B'
                    ? 'text-[#E86D7A]'
                    : 'text-[#97AED6] hover:text-white'
                }`}
              >
                {site.nav.albumLabel}
              </a>
              <a
                href={currentPage === 'journey' ? '/#platforms' : '#platforms'}
                onClick={(e) => {
                  if (currentPage === 'journey') {
                    e.preventDefault();
                    navigateToPortfolio('#platforms');
                  }
                }}
                className="font-mono text-[11px] tracking-[0.18em] text-[#97AED6] uppercase transition-colors hover:text-white"
              >
                {site.nav.listenLabel}
              </a>
              <a
                href={currentPage === 'journey' ? '/#lookbook' : '#lookbook'}
                onClick={(e) => {
                  if (currentPage === 'journey') {
                    e.preventDefault();
                    navigateToPortfolio('#lookbook');
                  }
                }}
                className="font-mono text-[11px] tracking-[0.18em] text-[#97AED6] uppercase transition-colors hover:text-white"
              >
                {site.nav.galleryLabel}
              </a>
            </nav>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={isPlaying ? 'Pause turntable' : 'Spin turntable'}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.16em] text-[#F3F5F7] uppercase transition-colors hover:border-[#3D7EFF]/60"
              >
                <Radio className={`h-3 w-3 ${isPlaying ? 'text-[#C83E4D]' : 'text-[#97AED6]'}`} />
                <span className="hidden sm:inline">
                  {isPlaying ? site.nav.spinningLabel : site.nav.spinLabel}
                </span>
              </button>

              <button
                type="button"
                onClick={() => jumpToBooking('event')}
                className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-4 py-1.5 font-mono text-[10px] font-medium tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#d84c5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
              >
                <Mail className="h-3 w-3" />
                {site.nav.bookingCtaLabel}
              </button>
            </div>
          </div>
        </header>

        <main className="relative z-20 pb-16">
          {currentPage === 'journey' ? (
            <Suspense
              fallback={
                <div className="mx-auto min-h-[75vh] max-w-7xl px-6 pt-32 text-xs text-[#97AED6] lg:px-10">
                  Loading story…
                </div>
              }
            >
              <ArtistJourneyPage
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onSelectTrack={handleSelectTrack}
                onTogglePlay={handleTogglePlay}
                onBackToPortfolio={navigateToPortfolio}
                onBookEvent={() => jumpToBooking('event')}
              />
            </Suspense>
          ) : (
            <>
              <EditorialHero onBookEvent={() => jumpToBooking('event')} />

              <StudioVaultSection
                onOpenJourney={openJourneyPage}
                onPrefetchJourney={() => {
                  void loadArtistJourneyPage();
                }}
              />

              {/* Listening Experience View Switcher */}
              <div className="relative z-20 mx-auto max-w-7xl px-6 pt-14 md:-mb-12 lg:px-10">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#060E20]/75 px-4 py-2.5 backdrop-blur-md">
                  <div className="flex items-center gap-2.5">
                    <Disc3 className="h-3.5 w-3.5 text-[#97AED6]/80" />
                    <span className="font-mono text-[10px] tracking-[0.18em] text-[#97AED6]/85 uppercase">
                      {site.musicStage.viewBarLabel}
                    </span>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Choose listening room presentation option"
                    className="inline-flex rounded-full border border-white/12 bg-[#040916]/90 p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={musicStageOption === 'wall'}
                      onClick={() => setMusicStageOption('wall')}
                      className={`rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.15em] uppercase transition-colors ${
                        musicStageOption === 'wall'
                          ? 'border border-white/15 bg-white/12 text-[#F3F5F7]'
                          : 'border border-transparent text-[#97AED6]/75 hover:text-[#F3F5F7]'
                      }`}
                    >
                      {site.musicStage.recordWallLabel}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={musicStageOption === 'lounge'}
                      onMouseEnter={() => {
                        void loadSoulLoungeStage();
                      }}
                      onFocus={() => {
                        void loadSoulLoungeStage();
                      }}
                      onClick={() => setMusicStageOption('lounge')}
                      className={`rounded-full px-4 py-1.5 font-mono text-[10px] tracking-[0.15em] uppercase transition-colors ${
                        musicStageOption === 'lounge'
                          ? 'border border-white/15 bg-white/12 text-[#F3F5F7]'
                          : 'border border-transparent text-[#97AED6]/75 hover:text-[#F3F5F7]'
                      }`}
                    >
                      {site.musicStage.studioLoungeLabel}
                    </button>
                  </div>
                </div>
              </div>

              {musicStageOption === 'wall' ? (
                <VinylTurntableStage
                  activeSide={activeSide}
                  onFlipSide={handleFlipSide}
                  currentTrack={currentTrack}
                  isPlaying={isPlaying}
                  audioElementRef={audioElementRef}
                  onSelectTrack={handleSelectTrack}
                  onTogglePlay={handleTogglePlay}
                  onPrev={() => handleStepTrack(-1)}
                  onNext={() => handleStepTrack(1)}
                  onWatchVideo={(track) => setScreeningTrack(track)}
                />
              ) : (
                <Suspense
                  fallback={
                    <section
                      id="discography"
                      className="mx-auto min-h-[540px] max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
                    />
                  }
                >
                  <SoulLoungeStage
                    activeSide={activeSide}
                    onFlipSide={handleFlipSide}
                    currentTrack={currentTrack}
                    isPlaying={isPlaying}
                    audioElementRef={audioElementRef}
                    onSelectTrack={handleSelectTrack}
                    onTogglePlay={handleTogglePlay}
                    onPrev={() => handleStepTrack(-1)}
                    onNext={() => handleStepTrack(1)}
                    onWatchVideo={(track) => setScreeningTrack(track)}
                  />
                </Suspense>
              )}

              <PlatformsSection />

              <PromoLookbookRail />

              <ContactBookingSection
                selectedKind={inquiryKind}
                onChangeKind={setInquiryKind}
              />
            </>
          )}
        </main>

        <footer className="relative z-20 overflow-hidden border-t border-white/10 bg-[#030814]/90 px-6 pt-20 pb-36 lg:px-10">
          {/* Subtle Anino cobalt ambient horizon glow matching the opening curtain */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48 opacity-60"
            style={{
              background:
                'radial-gradient(60% 90% at 22% 100%, rgba(28, 78, 216, 0.22) 0%, rgba(200, 62, 77, 0.08) 45%, transparent 100%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              {/* Cursive Kerls Anino-style signature */}
              <div className="lg:col-span-5">
                <a
                  href="/#top"
                  onClick={(e) => {
                    if (currentPage === 'journey') {
                      e.preventDefault();
                      navigateToPortfolio('#top');
                    }
                  }}
                  aria-label="Back to top — Kerls"
                  className="inline-block w-48 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3D7EFF] sm:w-56"
                >
                  <KerlsSignatureSvg mode="inView" />
                </a>
                <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#97AED6]">
                  {profile.genre} from {profile.origin}. {profile.collective}.
                </p>
              </div>

              {/* Navigation links */}
              <div className="lg:col-span-3">
                <p className="font-mono text-[10px] tracking-[0.22em] text-[#97AED6]/70 uppercase">
                  {site.footer.exploreHeading}
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[#97AED6]">
                  <li>
                    <a
                      href="/#about"
                      onClick={(e) => {
                        if (currentPage === 'journey') {
                          e.preventDefault();
                          navigateToPortfolio('#about');
                        }
                      }}
                      className="transition-colors hover:text-[#F3F5F7]"
                    >
                      {site.footer.aboutLinkLabel}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/journey"
                      onClick={(e) => {
                        e.preventDefault();
                        openJourneyPage();
                      }}
                      className={`transition-colors hover:text-[#F3F5F7] ${
                        currentPage === 'journey' ? 'text-[#F3F5F7]' : ''
                      }`}
                    >
                      {site.footer.journeyLinkLabel}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#discography"
                      onClick={(e) => {
                        handleFlipSide('A');
                        if (currentPage === 'journey') {
                          e.preventDefault();
                          navigateToPortfolio('#discography');
                        }
                      }}
                      className="transition-colors hover:text-[#F3F5F7]"
                    >
                      {site.footer.singlesLinkLabel}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#discography"
                      onClick={(e) => {
                        handleFlipSide('B');
                        if (currentPage === 'journey') {
                          e.preventDefault();
                          navigateToPortfolio('#discography');
                        }
                      }}
                      className="transition-colors hover:text-[#F3F5F7]"
                    >
                      {site.footer.albumLinkLabel}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#platforms"
                      onClick={(e) => {
                        if (currentPage === 'journey') {
                          e.preventDefault();
                          navigateToPortfolio('#platforms');
                        }
                      }}
                      className="transition-colors hover:text-[#F3F5F7]"
                    >
                      {site.footer.listenLinkLabel}
                    </a>
                  </li>
                  <li>
                    <a
                      href="/#lookbook"
                      onClick={(e) => {
                        if (currentPage === 'journey') {
                          e.preventDefault();
                          navigateToPortfolio('#lookbook');
                        }
                      }}
                      className="transition-colors hover:text-[#F3F5F7]"
                    >
                      {site.nav.galleryLabel}
                    </a>
                  </li>
                </ul>
              </div>

              {/* Streaming & Booking */}
              <div className="lg:col-span-4">
                <p className="font-mono text-[10px] tracking-[0.22em] text-[#97AED6]/70 uppercase">
                  {site.footer.listenHeading}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {profile.platforms.map((platform) => (
                    <a
                      key={platform.id}
                      href={platform.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.14em] text-[#97AED6] uppercase transition-colors hover:border-white/30 hover:text-[#F3F5F7]"
                    >
                      {platform.name}
                      <ArrowUpRight className="h-3 w-3 opacity-75" />
                    </a>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => jumpToBooking('event')}
                    className="inline-flex items-center gap-2 rounded-full bg-[#C83E4D] px-5 py-2.5 font-mono text-[11px] font-medium tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#d84c5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {site.footer.bookingCtaLabel}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const fallbackTrack = albumTracks[0] ?? singlesTracks[0];
                      if (fallbackTrack) handleSelectTrack(fallbackTrack);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 font-mono text-[11px] tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:border-white/35"
                  >
                    <Disc3 className="h-3.5 w-3.5 text-[#E86D7A]" />
                    {site.footer.spinRecordLabel}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-[11px] tracking-[0.16em] text-[#97AED6]/70 uppercase">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{site.footer.copyrightText}</span>
                <span aria-hidden="true" className="text-white/20">
                  ·
                </span>
                <span>
                  Developed by:{' '}
                  <a
                    href="https://wendellapura.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-1 text-[#97AED6] underline decoration-white/15 underline-offset-4 transition-colors hover:text-[#F3F5F7] hover:decoration-[#E86D7A]/60"
                  >
                    Wendel Lapura
                    <ArrowUpRight className="h-3 w-3 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </a>
                </span>
              </div>
              <a
                href="#top"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F3F5F7]"
              >
                {site.footer.backToTopLabel}
                <ArrowUp className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </footer>

        <AudioDock
          track={currentTrack}
          isPlaying={isPlaying}
          audioEnergyRef={audioEnergyRef}
          audioElementRef={audioElementRef}
          onTogglePlay={handleTogglePlay}
          onPrev={() => handleStepTrack(-1)}
          onNext={() => handleStepTrack(1)}
          onEnded={() => handleStepTrack(1)}
        />

        {screeningTrack && (
          <Suspense fallback={null}>
            <VideoScreeningDialog
              track={screeningTrack}
              onClose={() => setScreeningTrack(null)}
              onPlayFullAudio={handleSelectTrack}
            />
          </Suspense>
        )}

        {/* Minimal floating Back to Top button in bottom-right edge */}
        <AnimatePresence>
          {showBackToTop && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              aria-label="Back to top"
              className="fixed right-4 bottom-24 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#060E20]/85 text-[#97AED6] shadow-lg backdrop-blur-md transition-colors hover:border-white/35 hover:text-[#F3F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D7EFF] lg:right-6 lg:bottom-6"
            >
              <ArrowUp className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export function App() {
  return (
    <PortfolioProvider>
      <AppShell />
    </PortfolioProvider>
  );
}

export default App;
