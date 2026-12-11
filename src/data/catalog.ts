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
}

export interface LookbookFrame {
  id: string;
  src: string;
  alt: string;
  caption: string;
  aspect: 'square' | 'portrait';
}

export const ARTIST_PROFILE = {
  name: 'Kerls',
  genre: 'Alternative R&B',
  origin: 'Cagayan de Oro City',
  collective: 'Dranoel Beatz Collective',
  releaseTitle: 'Unrequited Love',
  releaseDate: 'July 08, 2026',
  tagline: 'Smooth melodies wrapped in midnight honesty.',
  taglineSecondary: 'Alternative R&B made to linger long after the lights dim.',
  bio: 'Kerls is an Alternative R&B artist from Cagayan de Oro City who creates honest, introspective music shaped by smooth melodies and atmospheric sounds. He writes his own songs, often exploring themes of love, longing, and personal growth in a simple and sincere way. As part of the Dranoel Beatz Collective, Kerls continues to develop his sound while being part of a community that supports and inspires his artistry.',
  albumStory:
    'Unrequited love is loving someone who does not feel the same way. It is quiet and personal, something you carry on your own. You give your time, your care, and your feelings, even when they are not returned. It hurts, but it is also real and sincere, because you loved honestly without expecting anything back. It is the art of giving without receiving, of holding on to a feeling that has no place to land. A beautiful ache, soft, lingering, and unfinished, like a story that was never meant to be told, only felt.',
  albumCredits: "Produced by Dranoel Beatz & Ranexgoin'crazy · Mixed & mastered by HRLD VICADA",
  heroImage: '/images/promo-02.webp',
  portraitImage: '/images/promo-01.webp',
  albumArt: '/images/album-art.webp',
  ambientVideo: '/video/anino-ambient.mp4',
  ambientPoster: '/images/anino-ambient-poster.webp',
  platforms: [
    {
      id: 'spotify',
      name: 'Spotify',
      subtitle: 'Full discography & late-night playlists',
      cta: 'Stream on Spotify',
      accent: '#1DB954',
      url: 'https://open.spotify.com/artist/0lixGvt1N79NJzJh0O2Oaf?si=aQdyslzaR8Gzf4ienlZiJg',
    },
    {
      id: 'apple-music',
      name: 'Apple Music',
      subtitle: 'Lossless studio tracks & debut album',
      cta: 'Stream on Apple Music',
      accent: '#FA243C',
      url: 'https://music.apple.com/ph/artist/kerls/1763224501',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      subtitle: '@kerlscgy — lyric videos & sessions',
      cta: 'Watch on YouTube',
      accent: '#C83E4D',
      url: 'https://www.youtube.com/@kerlscgy',
    },
  ] as const,
};

export const SINGLES_TRACKS: Track[] = [
  {
    id: 'saudade',
    trackNumber: '01',
    title: 'Saudade',
    project: 'Singles',
    producer: 'Dranoel Beatz',
    src: encodeURI('/audio/tracks/Saudade - Kerls (Official Lyric Video) prod. Dranoel Beatz.mp3'),
    note: 'Bittersweet longing over lush, atmospheric textures produced by Dranoel Beatz.',
    previewImageSrc: '/images/promo-02.webp',
  },
  {
    id: 'can-you',
    trackNumber: '02',
    title: 'CAN YOU',
    project: 'Singles',
    producer: 'Dranoel Beatz',
    src: encodeURI('/audio/tracks/Kerls - CAN YOU (Prod. Dranoel Beatz).mp3'),
    note: 'Silky cadence and pocketed drums crafted alongside Dranoel Beatz.',
    previewImageSrc: '/images/promo-04.webp',
  },
  {
    id: 'ngano',
    trackNumber: '03',
    title: 'NGANO',
    project: 'Singles',
    producer: 'Dranoel Beatz Collective',
    src: encodeURI('/audio/tracks/NGANO.mp3'),
    note: 'Rooted in Cagayan de Oro storytelling—honest questioning carried by warm melodies.',
    previewImageSrc: '/images/promo-01.webp',
  },
];

// Official Unrequited Love sequence (1 through 8)
export const UNREQUITED_LOVE_TRACKS: Track[] = [
  {
    id: 'confession',
    trackNumber: '01',
    title: 'Confession',
    project: 'Unrequited Love',
    src: encodeURI('/audio/unrequited-love/Confession.mp3'),
    note: 'Stripped-back emotion putting unspoken feelings into plain, sincere words.',
    previewImageSrc: '/images/album-art.webp',
  },
  {
    id: 'ill-give-you',
    trackNumber: '02',
    title: "I'll Give You",
    project: 'Unrequited Love',
    featured: 'Renée, HRLD VICADA',
    src: encodeURI("/audio/unrequited-love/Kerls - I'll Give You feat. Renée, HRLD VICADA (Official Lyric Video).mp3"),
    note: 'Layered vocal harmonies with Renée and HRLD VICADA in quiet vulnerability.',
    previewImageSrc: '/images/promo-02.webp',
  },
  {
    id: 'u',
    trackNumber: '03',
    title: 'U',
    project: 'Unrequited Love',
    featured: 'Ecy',
    src: encodeURI('/audio/unrequited-love/Kerls - U feat. Ecy (Official Lyric Video).mp3'),
    note: 'Warm R&B dialogue featuring Ecy, balancing tenderness and restraint.',
    videoPreviewSrc: '/video/u-visualizer.mp4',
    videoPosterSrc: '/images/u-poster.webp',
    previewImageSrc: '/images/u-poster.webp',
  },
  {
    id: 'feather',
    trackNumber: '04',
    title: 'Feather',
    project: 'Unrequited Love',
    featured: 'HRLD VICADA',
    src: encodeURI('/audio/unrequited-love/Kerls - Feather feat. HRLD VICADA (Official Lyric Video).mp3'),
    note: 'Airy chords and soft pocket percussion framing Kerls and HRLD VICADA.',
    previewImageSrc: '/images/promo-04.webp',
  },
  {
    id: 'tanggap',
    trackNumber: '05',
    title: 'Tanggap',
    project: 'Unrequited Love',
    src: encodeURI('/audio/unrequited-love/Tanggap.mp3'),
    note: 'Making peace with loving honestly even when affection goes unreturned.',
    previewImageSrc: '/images/promo-03.webp',
  },
  {
    id: 'anino',
    trackNumber: '06',
    title: 'Anino',
    project: 'Unrequited Love',
    src: encodeURI('/audio/unrequited-love/Anino.mp3'),
    note: 'A midnight reflection on lingering memories that walk beside you after someone leaves.',
    videoPreviewSrc: '/video/anino-intro-clip.mp4',
    videoPosterSrc: '/images/anino-poster.webp',
    previewImageSrc: '/images/anino-poster.webp',
  },
  {
    id: 'di-makausad',
    trackNumber: '07',
    title: 'Di Makausad',
    project: 'Unrequited Love',
    src: encodeURI('/audio/unrequited-love/Kerls - Di Makausad (Official Lyric Video).mp3'),
    note: 'Caught between moving forward and holding onto a feeling with no place to land.',
    previewImageSrc: '/images/promo-05.webp',
  },
  {
    id: 'selfish',
    trackNumber: '08',
    title: 'Selfish',
    project: 'Unrequited Love',
    src: encodeURI('/audio/unrequited-love/Kerls - Selfish (Official Lyric Video).mp3'),
    note: 'Admitting the quiet conflict between self-preservation and wishing someone would stay.',
    previewImageSrc: '/images/promo-01.webp',
  },
];

export const ALL_TRACKS: Track[] = [...SINGLES_TRACKS, ...UNREQUITED_LOVE_TRACKS];

export const LOOKBOOK_FRAMES: LookbookFrame[] = [
  {
    id: 'frame-01',
    src: '/images/promo-01.webp',
    alt: 'Kerls seated barefoot on white coral rocks holding crimson roses',
    caption: 'Coral Shore',
    aspect: 'portrait',
  },
  {
    id: 'frame-03',
    src: '/images/promo-03.webp',
    alt: 'Amber sunset silhouette of Kerls wading in rippled water with roses',
    caption: 'Sunset Tide',
    aspect: 'square',
  },
  {
    id: 'frame-cover',
    src: '/images/album-art.webp',
    alt: 'Kerls holding red roses in dark reflective coastal water',
    caption: 'Unrequited Love',
    aspect: 'square',
  },
  {
    id: 'frame-04',
    src: '/images/promo-04.webp',
    alt: 'Grainy analog portrait of Kerls ankle-deep in deep midnight tide holding roses',
    caption: 'Midnight Tide',
    aspect: 'square',
  },
];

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

export const ARTIST_JOURNEY_CHAPTERS: JourneyChapter[] = [
  {
    id: 'cdo-roots',
    era: 'Cagayan de Oro City',
    title: 'Writing from quiet, lived honesty',
    narrative:
      'Growing up in Cagayan de Oro City gave Kerls an unhurried way of listening to the world. Before studio polish or public releases, songwriting began as a private habit—turning quiet nights, unanswered questions, and personal growth into plain, sincere words.',
    reflection:
      'Singing in both English and local vernacular allowed emotions to land naturally without forcing complexity.',
    imageSrc: '/images/promo-01.webp',
    imageAlt: 'Kerls seated along white coastal rock holding crimson roses',
    featuredTrackIds: ['ngano'],
  },
  {
    id: 'collective-craft',
    era: 'Dranoel Beatz Collective',
    title: 'Finding a creative home and pocket',
    narrative:
      'Joining forces with the Dranoel Beatz Collective transformed solitary notebook melodies into lush Alternative R&B records. Surrounded by producers and peers who understood subtle bounce and atmospheric space, Kerls began shaping his signature balance of warm chords and understated drums.',
    reflection:
      'Early singles like Saudade and CAN YOU established a sound built on patience, texture, and late-night intimacy.',
    imageSrc: '/images/promo-04.webp',
    imageAlt: 'Analog midnight portrait of Kerls standing in shallow tide',
    featuredTrackIds: ['saudade', 'can-you'],
  },
  {
    id: 'nocturnal-identity',
    era: 'Sound & Visual World',
    title: 'Letting atmosphere carry what words leave unsaid',
    narrative:
      'As new songs took shape alongside collaborators Renée, Ecy, and HRLD VICADA, Kerls leaned deeper into mood and restraint—pairing layered vocal harmonies with midnight coastal imagery where shadows, tide, and memory move at the same pace.',
    reflection:
      'Every arrangement leaves room to breathe so the listener feels inside the room rather than performed at.',
    imageSrc: '/images/promo-03.webp',
    imageAlt: 'Sunset reflection of Kerls wading through calm coastal water',
    featuredTrackIds: ['anino', 'u'],
  },
  {
    id: 'unrequited-love-era',
    era: 'Debut Album · July 2026',
    title: 'Unrequited Love — eight songs meant to be felt',
    narrative:
      "Produced with Dranoel Beatz and Ranexgoin'crazy and mixed and mastered by HRLD VICADA, Unrequited Love gathers eight honest chapters—from Confession to Selfish—into one cohesive body of work about loving sincerely even when affection has nowhere to land.",
    reflection:
      'Not a loud statement, but a lasting one: music written for anyone carrying a quiet story of their own.',
    imageSrc: '/images/album-art.webp',
    imageAlt: 'Official Unrequited Love cover portrait in deep reflective water',
    featuredTrackIds: ['confession', 'tanggap'],
  },
];
