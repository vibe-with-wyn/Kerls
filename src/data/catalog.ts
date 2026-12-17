import portfolioRaw from './portfolio.json';

export interface Track {
  id: string;
  trackNumber: string;
  title: string;
  project: 'Unrequited Love' | 'Singles';
  featured?: string;
  producer?: string;
  src: string;
  note: string;
  videoPreviewSrc?: string;
  videoPosterSrc?: string;
  previewImageSrc?: string;
  spineColor?: string;
}

export interface LookbookFrame {
  id: string;
  src: string;
  alt: string;
  caption: string;
  aspect: 'square' | 'portrait';
}

export interface JourneyChapter {
  id: string;
  era: string;
  title: string;
  narrative: string;
  reflection: string;
  imageSrc: string;
  imageAlt: string;
  featuredTrackIds: string[];
}

export interface PlatformItem {
  id: 'spotify' | 'apple-music' | 'youtube' | string;
  name: string;
  subtitle: string;
  cta: string;
  accent: string;
  url: string;
}

export interface PortfolioData {
  site: {
    preloader: {
      preparingLabel: string;
      enterWithSoundLabel: string;
      enterWithoutSoundLabel: string;
    };
    nav: {
      aboutLabel: string;
      singlesLabel: string;
      albumLabel: string;
      listenLabel: string;
      galleryLabel: string;
      spinLabel: string;
      spinningLabel: string;
      bookingCtaLabel: string;
    };
    musicStage: {
      viewBarLabel: string;
      recordWallLabel: string;
      studioLoungeLabel: string;
      singlesHeading: string;
      albumPrefix: string;
      albumHighlight: string;
      singlesTabLabel: string;
      albumTabLabel: string;
      playAlbumButton: string;
      playSinglesButton: string;
      vinylHint: string;
    };
    footer: {
      exploreHeading: string;
      aboutLinkLabel: string;
      journeyLinkLabel: string;
      singlesLinkLabel: string;
      albumLinkLabel: string;
      listenLinkLabel: string;
      listenHeading: string;
      bookingCtaLabel: string;
      spinRecordLabel: string;
      copyrightText: string;
      developedByLabel: string;
      developerName: string;
      developerUrl: string;
      backToTopLabel: string;
    };
  };
  profile: {
    name: string;
    genre: string;
    origin: string;
    collective: string;
    releaseTitle: string;
    releaseDate: string;
    tagline: string;
    taglineSecondary: string;
    heroBookCta: string;
    heroMeetCta: string;
    heroSpinCta: string;
    aboutHeadingStart: string;
    aboutHeadingHighlight: string;
    aboutHeadingEnd: string;
    originLabel: string;
    collectiveLabel: string;
    journeyCtaLabel: string;
    linerNotePrompt: string;
    linerNoteTapPrompt: string;
    bio: string;
    albumStory: string;
    albumCredits: string;
    heroImage: string;
    portraitImage: string;
    albumArt: string;
    ambientVideo: string;
    ambientPoster: string;
    platformsHeadingStart: string;
    platformsHeadingHighlight: string;
    platformsSubtitle: string;
    platforms: PlatformItem[];
  };
  tracks: {
    singles: Track[];
    album: Track[];
  };
  lookbook: {
    headingStart: string;
    headingHighlight: string;
    subtitle: string;
    showLessLabel: string;
    showMoreLabel: string;
    frames: LookbookFrame[];
  };
  booking: {
    headingStart: string;
    headingHighlight: string;
    managementEmail: string;
    messengerUrl: string;
    preferredContactLabel: string;
    emailTabLabel: string;
    phoneTabLabel: string;
    messengerTabLabel: string;
    flexibleDateLabel: string;
    selectCalendarLabel: string;
    directLabel: string;
    directMessengerLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    submitButtonLabel: string;
    sendingButtonLabel: string;
    inquiryLabels: {
      event: string;
      collab: string;
      sync: string;
      press: string;
    };
    eventScopes: string[];
    collabScopes: string[];
    syncScopes: string[];
    pressScopes: string[];
    budgetRanges: string[];
    callWindows: string[];
  };
  journey: {
    backLabel: string;
    headline: string;
    intro: string;
    closingHeadline: string;
    closingExtra: string;
    catalogCtaLabel: string;
    bookCtaLabel: string;
    chapters: JourneyChapter[];
  };
}

export const PORTFOLIO_DATA = portfolioRaw as PortfolioData;

export const SITE_COPY = PORTFOLIO_DATA.site;
export const ARTIST_PROFILE = PORTFOLIO_DATA.profile;
export const SINGLES_TRACKS: Track[] = PORTFOLIO_DATA.tracks.singles;
export const UNREQUITED_LOVE_TRACKS: Track[] = PORTFOLIO_DATA.tracks.album;
export const ALL_TRACKS: Track[] = [...SINGLES_TRACKS, ...UNREQUITED_LOVE_TRACKS];
export const LOOKBOOK_COPY = PORTFOLIO_DATA.lookbook;
export const LOOKBOOK_FRAMES: LookbookFrame[] = PORTFOLIO_DATA.lookbook.frames;
export const BOOKING_DATA = PORTFOLIO_DATA.booking;
export const JOURNEY_COPY = PORTFOLIO_DATA.journey;
export const ARTIST_JOURNEY_CHAPTERS: JourneyChapter[] = PORTFOLIO_DATA.journey.chapters;
