import React, { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Track } from '../data/catalog';
import { usePortfolio } from '../context/PortfolioContext';
import { MorphPiece, useSectionMorph } from './ScrollMorphSection';

interface SoulLoungeStageProps {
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

const SPINE_COLORS: Record<string, string> = {
  saudade: '#3D7EFF',
  'can-you': '#97AED6',
  ngano: '#D98A4E',
  confession: '#C83E4D',
  'ill-give-you': '#5B8CFF',
  u: '#97AED6',
  feather: '#D98A4E',
  tanggap: '#E05263',
  anino: '#3D7EFF',
  'di-makausad': '#7C93BC',
  selfish: '#C83E4D',
};

const PALETTE_SPINE_COLORS = [
  '#3D7EFF',
  '#C83E4D',
  '#97AED6',
  '#D98A4E',
  '#5B8CFF',
  '#E05263',
  '#7C93BC',
  '#E86D7A',
];

const SLOTS_PER_ROW = 8;

function getTrackSpineColor(track: Track, index = 0): string {
  return (
    track.spineColor ||
    SPINE_COLORS[track.id] ||
    PALETTE_SPINE_COLORS[index % PALETTE_SPINE_COLORS.length]
  );
}

const WINDOW_STARS = [
  { cx: 196, cy: 125, span: 4.5, tilt: 8, dur: '2.6s', delay: '-0.4s', color: '#FFFFFF' },
  { cx: 214, cy: 147, span: 3.3, tilt: -14, dur: '3.3s', delay: '-1.8s', color: '#D4E4FF' },
  { cx: 202, cy: 158, span: 3.9, tilt: 11, dur: '2.9s', delay: '-1.1s', color: '#FFFFFF' },
  { cx: 218, cy: 127, span: 2.9, tilt: -8, dur: '3.7s', delay: '-2.4s', color: '#B8CCEE' },
  { cx: 195, cy: 185, span: 4.4, tilt: -12, dur: '2.5s', delay: '-0.9s', color: '#FFFFFF' },
  { cx: 215, cy: 197, span: 3.2, tilt: 9, dur: '3.4s', delay: '-2.1s', color: '#E6EEFC' },
  { cx: 201, cy: 214, span: 4.0, tilt: 6, dur: '3.0s', delay: '-1.5s', color: '#D4E4FF' },
  { cx: 239, cy: 156, span: 3.8, tilt: -10, dur: '2.7s', delay: '-0.6s', color: '#FFFFFF' },
  { cx: 261, cy: 158, span: 3.0, tilt: 14, dur: '3.5s', delay: '-2.6s', color: '#B8CCEE' },
  { cx: 243, cy: 186, span: 4.6, tilt: 7, dur: '2.8s', delay: '-1.3s', color: '#FFFFFF' },
  { cx: 259, cy: 204, span: 3.5, tilt: -15, dur: '3.2s', delay: '-0.2s', color: '#E6EEFC' },
  { cx: 244, cy: 216, span: 3.0, tilt: 10, dur: '3.6s', delay: '-1.9s', color: '#B8CCEE' },
];

interface PoseKeyframe {
  charX: number;
  facing: number; // +1 right, -1 left
  hipX: number;
  hipY: number; // relative to floorY = 350 (up is negative)
  torsoDeg: number;
  headDeg: number;
  backAnkleX: number;
  backAnkleY: number;
  backFootDeg: number;
  frontAnkleX: number;
  frontAnkleY: number;
  frontFootDeg: number;
  frontWristX: number;
  frontWristY: number;
  frontElbowBend: number;
  backWristX: number;
  backWristY: number;
  backElbowBend: number;
}

const CHILL_POSE: PoseKeyframe = {
  charX: 468,
  facing: 1,
  hipX: 0,
  hipY: -86,
  torsoDeg: 0,
  headDeg: 0,
  backAnkleX: -4,
  backAnkleY: -12,
  backFootDeg: 0,
  frontAnkleX: 2,
  frontAnkleY: -12,
  frontFootDeg: 0,
  frontWristX: 7,
  frontWristY: -78,
  frontElbowBend: -1,
  backWristX: 6,
  backWristY: -78,
  backElbowBend: -1,
};

// Deep athletic squat matching reference frames f_007 - f_013
const CROUCH_HEAD_OFF_POSE: PoseKeyframe = {
  charX: 463,
  facing: 1,
  hipX: -18,
  hipY: -64,
  torsoDeg: 32,
  headDeg: 10,
  backAnkleX: -16,
  backAnkleY: -12,
  backFootDeg: 0,
  frontAnkleX: 10,
  frontAnkleY: -17,
  frontFootDeg: 21,
  frontWristX: 46,
  frontWristY: -82,
  frontElbowBend: -1,
  backWristX: 18,
  backWristY: -146, // reaching up to lift headphones off cap (f_008)
  backElbowBend: 1,
};

const CROUCH_SHELF_DROP_POSE: PoseKeyframe = {
  ...CROUCH_HEAD_OFF_POSE,
  frontWristX: 64,
  frontWristY: -90, // holding vinyl right up to platter front-left rim (f_011)
  backWristX: -45,
  backWristY: -143, // exact pixel contact (418, 207) placing headphones onto shelf top (384, 190)
  backElbowBend: -0.85,
};

const CROUCH_VINYL_PLACE_POSE: PoseKeyframe = {
  ...CROUCH_HEAD_OFF_POSE,
  frontWristX: 68,
  frontWristY: -96, // releasing vinyl onto platter & cueing tonearm (f_013)
  backWristX: 44,
  backWristY: -86, // back hand resting near console edge for balance (f_012-f_013)
  backElbowBend: -1,
};

// Action 1: Seated comfortably in the right-side studio lounge chair facing the spinning turntable
const SIT_CHAIR_POSE: PoseKeyframe = {
  charX: 846,
  facing: -1,
  hipX: -14,
  hipY: -56,
  torsoDeg: -13,
  headDeg: -3,
  backAnkleX: 28,
  backAnkleY: -12,
  backFootDeg: -5,
  frontAnkleX: 21,
  frontAnkleY: -12,
  frontFootDeg: 0,
  frontWristX: 8,
  frontWristY: -57,
  frontElbowBend: -1,
  backWristX: -2,
  backWristY: -66,
  backElbowBend: -1,
};

// Seated Action A: Leaning forward in studio chair holding head / cap brim feeling the lyric
const CHAIR_FEEL_HEAD_POSE: PoseKeyframe = {
  ...SIT_CHAIR_POSE,
  hipX: -12,
  torsoDeg: 18,
  headDeg: 14,
  frontWristX: 18,
  frontWristY: -122,
  frontElbowBend: -1,
  backWristX: 12,
  backWristY: -56,
  backElbowBend: -1,
};

// Seated Action B: Reclining deep in lounge chair with hand over chest/heart absorbing the melody
const CHAIR_FEEL_HEART_POSE: PoseKeyframe = {
  ...SIT_CHAIR_POSE,
  torsoDeg: -17,
  headDeg: -15,
  frontWristX: 1,
  frontWristY: -90,
  frontElbowBend: -1,
  backWristX: 8,
  backWristY: -58,
  backElbowBend: -1,
};

type SeatedEmoteAction = 'chair-feel-head' | 'chair-feel-heart';

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function lerpPose(a: PoseKeyframe, b: PoseKeyframe, rawT: number): PoseKeyframe {
  const t = easeInOutCubic(Math.max(0, Math.min(1, rawT)));
  return {
    charX: lerp(a.charX, b.charX, t),
    facing: rawT < 0.5 ? a.facing : b.facing,
    hipX: lerp(a.hipX, b.hipX, t),
    hipY: lerp(a.hipY, b.hipY, t),
    torsoDeg: lerp(a.torsoDeg, b.torsoDeg, t),
    headDeg: lerp(a.headDeg, b.headDeg, t),
    backAnkleX: lerp(a.backAnkleX, b.backAnkleX, t),
    backAnkleY: lerp(a.backAnkleY, b.backAnkleY, t),
    backFootDeg: lerp(a.backFootDeg, b.backFootDeg, t),
    frontAnkleX: lerp(a.frontAnkleX, b.frontAnkleX, t),
    frontAnkleY: lerp(a.frontAnkleY, b.frontAnkleY, t),
    frontFootDeg: lerp(a.frontFootDeg, b.frontFootDeg, t),
    frontWristX: lerp(a.frontWristX, b.frontWristX, t),
    frontWristY: lerp(a.frontWristY, b.frontWristY, t),
    frontElbowBend: lerp(a.frontElbowBend, b.frontElbowBend, t),
    backWristX: lerp(a.backWristX, b.backWristX, t),
    backWristY: lerp(a.backWristY, b.backWristY, t),
    backElbowBend: lerp(a.backElbowBend, b.backElbowBend, t),
  };
}

/**
 * 2-bone analytical Inverse Kinematics so limb lengths never stretch, detach, or clip.
 */
function solveIK(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  L1: number,
  L2: number,
  bendFactor: number
): [number, number] {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(Math.max(dist, Math.abs(L1 - L2) + 0.2), L1 + L2 - 0.2);
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const angleA = Math.acos(cosA);
  const base = Math.atan2(dy, dx);
  const jointAngle = base - bendFactor * angleA;
  return [ax + L1 * Math.cos(jointAngle), ay + L1 * Math.sin(jointAngle)];
}

/**
 * Generates a natural 2-leg walking stride pose at horizontal world coordinate charX.
 */
function makeWalkPose(charX: number, cyclePhase: number, facing: 1 | -1): PoseKeyframe {
  const angle = cyclePhase * Math.PI * 2;
  const s = Math.sin(angle);
  const c = Math.cos(angle);

  // Front leg phase
  const frontLift = Math.max(0, c) * 9;
  const frontFootDeg = c > 0 ? -8 * c : s < -0.35 ? 18 * (-s - 0.35) : 0;

  // Opposite phase for back leg
  const sBack = -s;
  const cBack = -c;
  const backLift = Math.max(0, cBack) * 9;
  const backFootDeg = cBack > 0 ? -8 * cBack : sBack < -0.35 ? 18 * (-sBack - 0.35) : 0;

  return {
    charX,
    facing,
    hipX: 0,
    hipY: -86 - 2.2 * Math.abs(c),
    torsoDeg: 3.5,
    headDeg: 0,
    frontAnkleX: 2 + 17 * s,
    frontAnkleY: -12 - frontLift,
    frontFootDeg,
    backAnkleX: -2 + 17 * sBack,
    backAnkleY: -12 - backLift,
    backFootDeg,
    frontWristX: 4 - 14 * s,
    frontWristY: -84 - 4 * Math.max(0, -s),
    frontElbowBend: -1,
    backWristX: 2 + 13 * s,
    backWristY: -85 - 3 * Math.max(0, s),
    backElbowBend: -1,
  };
}

export const SoulLoungeStage: React.FC<SoulLoungeStageProps> = ({
  activeSide,
  onFlipSide,
  currentTrack,
  isPlaying,
  audioElementRef,
  onSelectTrack,
  onTogglePlay,
}) => {
  const { data } = usePortfolio();
  const profile = data.profile;
  const stageCopy = data.site.musicStage;
  const singlesTracks = data.tracks.singles;
  const albumTracks = data.tracks.album;
  const wallPosterThree = data.lookbook.frames[1]?.src ?? '/images/promo-03.webp';

  const [hoveredTrack, setHoveredTrack] = useState<Track | null>(null);
  const [draggingTurntable, setDraggingTurntable] = useState(false);
  const [singlesPage, setSinglesPage] = useState(0);
  const [albumPage, setAlbumPage] = useState(0);
  const sectionRef = useRef<HTMLElement | null>(null);
  const morphProgress = useSectionMorph(sectionRef);

  // Direct SVG DOM refs updated in rAF at 60/120fps without React re-renders
  const charRootRef = useRef<SVGGElement | null>(null);
  const shadowRef = useRef<SVGEllipseElement | null>(null);
  const backLegRef = useRef<SVGPathElement | null>(null);
  const backFootRef = useRef<SVGGElement | null>(null);
  const frontLegRef = useRef<SVGPathElement | null>(null);
  const frontFootRef = useRef<SVGGElement | null>(null);
  const backArmRef = useRef<SVGPathElement | null>(null);
  const frontArmRef = useRef<SVGPathElement | null>(null);
  const torsoGroupRef = useRef<SVGGElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);

  const headPhonesOnHeadRef = useRef<SVGGElement | null>(null);
  const headPhonesInHandRef = useRef<SVGGElement | null>(null);
  const headPhonesOnShelfRef = useRef<SVGGElement | null>(null);

  const flyingVinylGroupRef = useRef<SVGGElement | null>(null);
  const flyingVinylOuterRef = useRef<SVGEllipseElement | null>(null);
  const flyingVinylLabelRef = useRef<SVGEllipseElement | null>(null);

  const platterVinylGroupRef = useRef<SVGGElement | null>(null);
  const tonearmLineRef = useRef<SVGLineElement | null>(null);
  const tonearmHeadRef = useRef<SVGGElement | null>(null);
  const notesGroupRef = useRef<SVGGElement | null>(null);
  const grooveSpinRef = useRef<SVGGElement | null>(null);

  const rafRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const currentPoseRef = useRef<PoseKeyframe>(SIT_CHAIR_POSE);
  const lastActionRef = useRef<SeatedEmoteAction | null>(null);
  const prevTrackIdRef = useRef<string>(currentTrack.id);
  const scheduleIdleRef = useRef<() => void>(() => {});
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const platterDragRef = useRef<{ active: boolean; lastX: number; scrubDeg: number }>({
    active: false,
    lastX: 0,
    scrubDeg: 0,
  });

  const inspectedTrack = hoveredTrack ?? currentTrack;
  const activeAccent = getTrackSpineColor(currentTrack);

  const singlesTotalPages = Math.max(1, Math.ceil(singlesTracks.length / SLOTS_PER_ROW));
  const albumTotalPages = Math.max(1, Math.ceil(albumTracks.length / SLOTS_PER_ROW));

  useEffect(() => {
    const sIdx = singlesTracks.findIndex((t) => t.id === currentTrack.id);
    if (sIdx >= 0) {
      setSinglesPage(Math.floor(sIdx / SLOTS_PER_ROW));
    }
    const aIdx = albumTracks.findIndex((t) => t.id === currentTrack.id);
    if (aIdx >= 0) {
      setAlbumPage(Math.floor(aIdx / SLOTS_PER_ROW));
    }
  }, [currentTrack.id, singlesTracks, albumTracks]);

  const safeSinglesPage = Math.min(singlesPage, singlesTotalPages - 1);
  const safeAlbumPage = Math.min(albumPage, albumTotalPages - 1);
  const visibleSingles = singlesTracks.slice(
    safeSinglesPage * SLOTS_PER_ROW,
    (safeSinglesPage + 1) * SLOTS_PER_ROW
  );
  const visibleAlbum = albumTracks.slice(
    safeAlbumPage * SLOTS_PER_ROW,
    (safeAlbumPage + 1) * SLOTS_PER_ROW
  );

  const FLOOR_Y = 350;

  /**
   * Renders a PoseKeyframe + scene props onto SVG attributes in <0.08ms with zero layout cost.
   */
  const applySceneFrame = useCallback(
    (
      pose: PoseKeyframe,
      opts: {
        headphonesLocation: 'head' | 'back-hand' | 'shelf';
        vinylState:
          | { mode: 'hidden' }
          | { mode: 'front-hand' }
          | { mode: 'morphing'; progress: number } // 0 = front hand circle, 1 = platter foreshortened ellipse
          | { mode: 'on-platter' };
        tonearmDown: number; // 0 = lifted (+18deg), 1 = horizontal on record
      }
    ) => {
      currentPoseRef.current = pose;
      const [backKneeX, backKneeY] = solveIK(
        pose.hipX - 2,
        pose.hipY,
        pose.backAnkleX,
        pose.backAnkleY,
        38,
        37,
        1
      );
      const [frontKneeX, frontKneeY] = solveIK(
        pose.hipX + 2,
        pose.hipY,
        pose.frontAnkleX,
        pose.frontAnkleY,
        38,
        37,
        1
      );

      // Shoulder position rotated around hip by torsoDeg
      const rad = (pose.torsoDeg * Math.PI) / 180;
      const sinT = Math.sin(rad);
      const cosT = Math.cos(rad);
      const shoulderX = pose.hipX + 3 * cosT + 50 * sinT;
      const shoulderY = pose.hipY + 3 * sinT - 50 * cosT;
      const neckX = pose.hipX + 2 * cosT + 59 * sinT;
      const neckY = pose.hipY + 2 * sinT - 59 * cosT;

      const [backElbowX, backElbowY] = solveIK(
        shoulderX - 2,
        shoulderY,
        pose.backWristX,
        pose.backWristY,
        33,
        32,
        pose.backElbowBend
      );
      const [frontElbowX, frontElbowY] = solveIK(
        shoulderX + 1,
        shoulderY,
        pose.frontWristX,
        pose.frontWristY,
        32,
        31,
        pose.frontElbowBend
      );

      if (charRootRef.current) {
        charRootRef.current.setAttribute(
          'transform',
          `translate(${pose.charX.toFixed(2)} ${FLOOR_Y}) scale(${pose.facing} 1)`
        );
      }
      if (shadowRef.current) {
        const isSeatedInChair = pose.charX > 800 && pose.hipY > -62;
        shadowRef.current.setAttribute(
          'cx',
          (isSeatedInChair ? pose.charX - 22 : pose.charX).toFixed(2)
        );
        shadowRef.current.setAttribute(
          'rx',
          isSeatedInChair ? '18' : pose.hipY > -75 ? '36' : '26'
        );
      }

      if (backLegRef.current) {
        backLegRef.current.setAttribute(
          'd',
          `M ${(pose.hipX - 2).toFixed(1)} ${pose.hipY.toFixed(1)} L ${backKneeX.toFixed(1)} ${backKneeY.toFixed(1)} L ${pose.backAnkleX.toFixed(1)} ${pose.backAnkleY.toFixed(1)}`
        );
      }
      if (backFootRef.current) {
        // Pivot around sneaker toe tip (+18px ahead of ankle) when pitching forward so sole never sinks through floor
        backFootRef.current.setAttribute(
          'transform',
          `translate(${pose.backAnkleX.toFixed(1)} ${pose.backAnkleY.toFixed(1)}) rotate(${pose.backFootDeg.toFixed(1)} 16 11)`
        );
      }

      if (frontLegRef.current) {
        frontLegRef.current.setAttribute(
          'd',
          `M ${(pose.hipX + 2).toFixed(1)} ${pose.hipY.toFixed(1)} L ${frontKneeX.toFixed(1)} ${frontKneeY.toFixed(1)} L ${pose.frontAnkleX.toFixed(1)} ${pose.frontAnkleY.toFixed(1)}`
        );
      }
      if (frontFootRef.current) {
        frontFootRef.current.setAttribute(
          'transform',
          `translate(${pose.frontAnkleX.toFixed(1)} ${pose.frontAnkleY.toFixed(1)}) rotate(${pose.frontFootDeg.toFixed(1)} 16 11)`
        );
      }

      if (backArmRef.current) {
        backArmRef.current.setAttribute(
          'd',
          `M ${(shoulderX - 2).toFixed(1)} ${shoulderY.toFixed(1)} L ${backElbowX.toFixed(1)} ${backElbowY.toFixed(1)} L ${pose.backWristX.toFixed(1)} ${pose.backWristY.toFixed(1)}`
        );
      }
      if (frontArmRef.current) {
        frontArmRef.current.setAttribute(
          'd',
          `M ${(shoulderX + 1).toFixed(1)} ${shoulderY.toFixed(1)} L ${frontElbowX.toFixed(1)} ${frontElbowY.toFixed(1)} L ${pose.frontWristX.toFixed(1)} ${pose.frontWristY.toFixed(1)}`
        );
      }

      if (torsoGroupRef.current) {
        torsoGroupRef.current.setAttribute(
          'transform',
          `translate(${pose.hipX.toFixed(1)} ${pose.hipY.toFixed(1)}) rotate(${pose.torsoDeg.toFixed(1)})`
        );
      }
      if (headGroupRef.current) {
        headGroupRef.current.setAttribute(
          'transform',
          `translate(${neckX.toFixed(1)} ${neckY.toFixed(1)}) rotate(${(pose.torsoDeg * 0.55 + pose.headDeg).toFixed(1)})`
        );
      }

      // Headphones visibility & world tracking (head -> back-hand -> shelf top)
      if (headPhonesOnHeadRef.current) {
        headPhonesOnHeadRef.current.setAttribute(
          'opacity',
          opts.headphonesLocation === 'head' ? '1' : '0'
        );
      }
      if (headPhonesOnShelfRef.current) {
        headPhonesOnShelfRef.current.setAttribute(
          'opacity',
          opts.headphonesLocation === 'shelf' ? '1' : '0'
        );
      }
      if (headPhonesInHandRef.current) {
        if (opts.headphonesLocation === 'back-hand') {
          const worldHandX = pose.charX + pose.facing * pose.backWristX;
          const worldHandY = FLOOR_Y + pose.backWristY;
          headPhonesInHandRef.current.setAttribute('opacity', '1');
          headPhonesInHandRef.current.setAttribute(
            'transform',
            `translate(${(worldHandX - 34).toFixed(1)} ${(worldHandY - 17).toFixed(1)})`
          );
        } else {
          headPhonesInHandRef.current.setAttribute('opacity', '0');
        }
      }

      // Vinyl transition: 2D face-on disc in hand -> foreshortened 3D platter ellipse at (626, 250.5)
      const worldFrontHandX = pose.charX + pose.facing * (pose.frontWristX + 10);
      const worldFrontHandY = FLOOR_Y + pose.frontWristY + 2;

      if (opts.vinylState.mode === 'on-platter') {
        platterVinylGroupRef.current?.setAttribute('opacity', '1');
        flyingVinylGroupRef.current?.setAttribute('opacity', '0');
      } else if (opts.vinylState.mode === 'hidden') {
        platterVinylGroupRef.current?.setAttribute('opacity', '0');
        flyingVinylGroupRef.current?.setAttribute('opacity', '0');
      } else if (opts.vinylState.mode === 'front-hand') {
        platterVinylGroupRef.current?.setAttribute('opacity', '0');
        flyingVinylGroupRef.current?.setAttribute('opacity', '1');
        flyingVinylGroupRef.current?.setAttribute(
          'transform',
          `translate(${worldFrontHandX.toFixed(1)} ${worldFrontHandY.toFixed(1)})`
        );
        flyingVinylOuterRef.current?.setAttribute('rx', '18');
        flyingVinylOuterRef.current?.setAttribute('ry', '18');
        flyingVinylLabelRef.current?.setAttribute('rx', '5.5');
        flyingVinylLabelRef.current?.setAttribute('ry', '5.5');
      } else {
        // Smooth 3D perspective lay-down morph from vertical hand disc into horizontal platter disc!
        const p = easeOutCubic(Math.max(0, Math.min(1, opts.vinylState.progress)));
        const vx = lerp(worldFrontHandX, 626, p);
        const vy = lerp(worldFrontHandY, 250.5, p);
        const rx = lerp(18, 79, p);
        const ry = lerp(18, 10.5, p);
        const lrx = lerp(5.5, 21, p);
        const lry = lerp(5.5, 3.2, p);

        platterVinylGroupRef.current?.setAttribute('opacity', '0');
        flyingVinylGroupRef.current?.setAttribute('opacity', '1');
        flyingVinylGroupRef.current?.setAttribute(
          'transform',
          `translate(${vx.toFixed(1)} ${vy.toFixed(1)})`
        );
        flyingVinylOuterRef.current?.setAttribute('rx', rx.toFixed(1));
        flyingVinylOuterRef.current?.setAttribute('ry', ry.toFixed(1));
        flyingVinylLabelRef.current?.setAttribute('rx', lrx.toFixed(1));
        flyingVinylLabelRef.current?.setAttribute('ry', lry.toFixed(1));
      }

      // Tonearm angle: 0 = lifted off right side (724, 246.8 -> 690, 234), 1 = lowered horizontally onto vinyl (724, 246.8 -> 638, 247.2)
      const td = easeInOutCubic(Math.max(0, Math.min(1, opts.tonearmDown)));
      const tipX = lerp(690, 638, td);
      const tipY = lerp(234, 247.2, td);
      const headRot = lerp(19, 0, td);
      if (tonearmLineRef.current) {
        tonearmLineRef.current.setAttribute('x2', tipX.toFixed(1));
        tonearmLineRef.current.setAttribute('y2', tipY.toFixed(1));
      }
      if (tonearmHeadRef.current) {
        tonearmHeadRef.current.setAttribute(
          'transform',
          `translate(${tipX.toFixed(1)} ${tipY.toFixed(1)}) rotate(${headRot.toFixed(1)})`
        );
      }

      if (notesGroupRef.current) {
        const showNotes =
          opts.vinylState.mode === 'on-platter' && opts.tonearmDown > 0.85 && isPlayingRef.current;
        notesGroupRef.current.setAttribute('opacity', showNotes ? '1' : '0');
      }
    },
    []
  );

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const stopAnimation = useCallback(() => {
    clearIdleTimer();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, [clearIdleTimer]);

  /**
   * Executes one of the two seated soulful R&B actions while Kerls stays in the lounge chair:
   * - 'chair-feel-head': Leaning forward holding his forehead / cap brim feeling the lyric
   * - 'chair-feel-heart': Reclining deep into the backrest with hand over heart absorbing the song
   */
  const playIdleActionSequence = useCallback(
    (action: SeatedEmoteAction) => {
      stopAnimation();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      lastActionRef.current = action;
      const startPose = { ...currentPoseRef.current };
      const targetEmote =
        action === 'chair-feel-head' ? CHAIR_FEEL_HEAD_POSE : CHAIR_FEEL_HEART_POSE;
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = (now - start) / 1000;
        if (elapsed < 0.7) {
          const pose = lerpPose(startPose, targetEmote, elapsed / 0.7);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: isPlayingRef.current ? 1 : 0,
          });
        } else if (elapsed < 3.6) {
          // Slow emotional breathing while holding the seated gesture
          const breath = Math.sin(((elapsed - 0.7) / 2.9) * Math.PI) * 1.6;
          const pose: PoseKeyframe = {
            ...targetEmote,
            hipY: targetEmote.hipY - breath * 0.45,
            headDeg: targetEmote.headDeg + breath * 1.4,
          };
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: isPlayingRef.current ? 1 : 0,
          });
        } else if (elapsed < 4.35) {
          const pose = lerpPose(targetEmote, SIT_CHAIR_POSE, (elapsed - 3.6) / 0.75);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: isPlayingRef.current ? 1 : 0,
          });
        } else {
          applySceneFrame(SIT_CHAIR_POSE, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: isPlayingRef.current ? 1 : 0,
          });
          rafRef.current = null;
          scheduleIdleRef.current();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [applySceneFrame, stopAnimation]
  );

  const scheduleNextIdleAction = useCallback(() => {
    clearIdleTimer();
    if (!isPlayingRef.current || rafRef.current !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const delayMs = 5800 + Math.random() * 4000;
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (!isPlayingRef.current || rafRef.current !== null) return;

      const pool: SeatedEmoteAction[] = ['chair-feel-head', 'chair-feel-heart'];
      // Alternate or randomly pick with variety
      const chosen =
        lastActionRef.current && Math.random() < 0.72
          ? pool.find((a) => a !== lastActionRef.current) ?? pool[0]
          : pool[Math.floor(Math.random() * pool.length)];
      playIdleActionSequence(chosen);
    }, delayMs);
  }, [clearIdleTimer, playIdleActionSequence]);

  scheduleIdleRef.current = scheduleNextIdleAction;

  /**
   * Entrance Choreography: walks in from STUDIO door -> crouches to set headphones on shelf & place vinyl ->
   * stands up -> walks over to the right studio chair -> sits down and stays chilling in the chair.
   */
  const playEntranceSequence = useCallback(() => {
    stopAnimation();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applySceneFrame(SIT_CHAIR_POSE, {
        headphonesLocation: 'shelf',
        vinylState: { mode: 'on-platter' },
        tonearmDown: isPlayingRef.current ? 1 : 0,
      });
      return;
    }

    const standAtChair: PoseKeyframe = { ...CHILL_POSE, charX: 834, facing: -1 };
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;

      if (elapsed < 1.25) {
        // 0.00 - 1.25s: Walk from STUDIO door (x=135) to deck spot (x=463) wearing headphones
        const p = elapsed / 1.25;
        const x = lerp(135, 463, p);
        const pose = makeWalkPose(x, elapsed / 0.65, 1);
        applySceneFrame(pose, {
          headphonesLocation: 'head',
          vinylState: { mode: 'hidden' },
          tonearmDown: 0,
        });
      } else if (elapsed < 1.75) {
        // 1.25 - 1.75s: Squat; back arm lifts headphones off cap, front arm brings out vinyl
        const p = (elapsed - 1.25) / 0.5;
        const startStand = makeWalkPose(463, 1.25 / 0.65, 1);
        const pose = lerpPose(startStand, CROUCH_HEAD_OFF_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: p < 0.7 ? 'head' : 'back-hand',
          vinylState: p < 0.25 ? { mode: 'hidden' } : { mode: 'front-hand' },
          tonearmDown: 0,
        });
      } else if (elapsed < 2.3) {
        // 1.75 - 2.30s: Back arm places headphones onto shelf; front arm extends vinyl to platter
        const p = (elapsed - 1.75) / 0.55;
        const pose = lerpPose(CROUCH_HEAD_OFF_POSE, CROUCH_SHELF_DROP_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: p < 0.88 ? 'back-hand' : 'shelf',
          vinylState: { mode: 'front-hand' },
          tonearmDown: 0,
        });
      } else if (elapsed < 2.8) {
        // 2.30 - 2.80s: Lay vinyl flat in perspective onto platter + lower tonearm
        const p = (elapsed - 2.3) / 0.5;
        const pose = lerpPose(CROUCH_SHELF_DROP_POSE, CROUCH_VINYL_PLACE_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: p < 0.72 ? { mode: 'morphing', progress: p / 0.72 } : { mode: 'on-platter' },
          tonearmDown: p < 0.5 ? 0 : (p - 0.5) / 0.5,
        });
      } else if (elapsed < 3.25) {
        // 2.80 - 3.25s: Straighten up cleanly at deck before walking to chair
        const p = (elapsed - 2.8) / 0.45;
        const pose = lerpPose(CROUCH_VINYL_PLACE_POSE, CHILL_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: isPlayingRef.current ? 1 : 0,
        });
      } else if (elapsed < 4.5) {
        // 3.25 - 4.50s: Walk calmly right past the turntable over to the lounge chair
        const walkElapsed = elapsed - 3.25;
        const p = walkElapsed / 1.25;
        const x = lerp(468, 834, p);
        const pose = makeWalkPose(x, walkElapsed / 0.65, 1);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: isPlayingRef.current ? 1 : 0,
        });
      } else if (elapsed < 5.08) {
        // 4.50 - 5.08s: Turn toward the turntable & sit back into the lounge chair
        const p = (elapsed - 4.5) / 0.58;
        const pose = lerpPose(standAtChair, SIT_CHAIR_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: isPlayingRef.current ? 1 : 0,
        });
      } else {
        applySceneFrame(SIT_CHAIR_POSE, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: isPlayingRef.current ? 1 : 0,
        });
        rafRef.current = null;
        scheduleIdleRef.current();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [applySceneFrame, stopAnimation]);

  /**
   * Song-Change Choreography (the ONLY time Kerls stands up from his chair!):
   * Stands up from lounge chair -> walks to shelf -> pulls new vinyl -> crouches to lay it on platter & cue needle ->
   * walks right back to the lounge chair and sits down to listen.
   */
  const playShelfSwapSequence = useCallback(
    (isTopShelf: boolean) => {
      stopAnimation();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        applySceneFrame(SIT_CHAIR_POSE, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: 1,
        });
        return;
      }

      const originPose = { ...currentPoseRef.current };
      const fromFarRight = originPose.charX > 520;
      const walkBackStandDur = fromFarRight ? 0.38 : 0;
      const walkBackDur = fromFarRight
        ? Math.max(0.65, ((originPose.charX - 458) / 376) * 1.22)
        : 0;
      const prefixDur = walkBackStandDur + walkBackDur;

      const standBeforeWalk: PoseKeyframe = {
        ...CHILL_POSE,
        charX: originPose.charX,
        facing: -1,
      };

      const shelfReachPose: PoseKeyframe = {
        ...CHILL_POSE,
        charX: 458,
        facing: -1,
        hipY: isTopShelf ? -85 : -74,
        torsoDeg: isTopShelf ? 10 : 24,
        frontAnkleX: 5,
        backAnkleX: -7,
        frontWristX: 34,
        frontWristY: isTopShelf ? -88 : -44,
        frontElbowBend: -1,
      };

      const standAtChair: PoseKeyframe = { ...CHILL_POSE, charX: 834, facing: -1 };
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = (now - start) / 1000;

        if (fromFarRight && elapsed < walkBackStandDur) {
          // 1. Stand up smoothly from the lounge chair
          const pose = lerpPose(originPose, standBeforeWalk, elapsed / walkBackStandDur);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else if (fromFarRight && elapsed < prefixDur) {
          // 2. Walk left past the turntable over to the vinyl cabinet shelf
          const walkElapsed = elapsed - walkBackStandDur;
          const p = walkElapsed / walkBackDur;
          const x = lerp(originPose.charX, 458, p);
          const pose = makeWalkPose(x, walkElapsed / 0.65, -1);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3,
          });
        } else if (elapsed < prefixDur + 0.42) {
          // 3. Lift tonearm & reach into the exact Singles or Album shelf tier
          const p = (elapsed - prefixDur) / 0.42;
          const reachOrigin = fromFarRight
            ? makeWalkPose(458, walkBackDur / 0.65, -1)
            : originPose;
          const pose = lerpPose(reachOrigin, shelfReachPose, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'hidden' },
            tonearmDown: 0,
          });
        } else if (elapsed < prefixDur + 0.92) {
          // 4. Pull record from shelf, turn right & crouch facing turntable
          const p = (elapsed - (prefixDur + 0.42)) / 0.5;
          const crouchHold: PoseKeyframe = {
            ...CROUCH_VINYL_PLACE_POSE,
            frontWristX: 56,
            frontWristY: -88,
          };
          const pose = lerpPose(shelfReachPose, crouchHold, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'front-hand' },
            tonearmDown: 0,
          });
        } else if (elapsed < prefixDur + 1.42) {
          // 5. Lay vinyl flat into platter perspective + drop tonearm
          const p = (elapsed - (prefixDur + 0.92)) / 0.5;
          const crouchHold: PoseKeyframe = {
            ...CROUCH_VINYL_PLACE_POSE,
            frontWristX: 56,
            frontWristY: -88,
          };
          const pose = lerpPose(crouchHold, CROUCH_VINYL_PLACE_POSE, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState:
              p < 0.72 ? { mode: 'morphing', progress: p / 0.72 } : { mode: 'on-platter' },
            tonearmDown: p < 0.48 ? 0 : (p - 0.48) / 0.52,
          });
        } else if (elapsed < prefixDur + 1.86) {
          // 6. Stand up cleanly beside turntable
          const p = (elapsed - (prefixDur + 1.42)) / 0.44;
          const pose = lerpPose(CROUCH_VINYL_PLACE_POSE, CHILL_POSE, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else if (elapsed < prefixDur + 3.11) {
          // 7. Walk calmly back over to the studio lounge chair
          const walkElapsed = elapsed - (prefixDur + 1.86);
          const p = walkElapsed / 1.25;
          const x = lerp(468, 834, p);
          const pose = makeWalkPose(x, walkElapsed / 0.65, 1);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else if (elapsed < prefixDur + 3.68) {
          // 8. Sit back down in the studio lounge chair
          const p = (elapsed - (prefixDur + 3.11)) / 0.57;
          const pose = lerpPose(standAtChair, SIT_CHAIR_POSE, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else {
          applySceneFrame(SIT_CHAIR_POSE, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: isPlayingRef.current ? 1 : 0,
          });
          rafRef.current = null;
          scheduleIdleRef.current();
          return;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [applySceneFrame, stopAnimation]
  );

  // Run entrance choreography once on mount
  useEffect(() => {
    playEntranceSequence();
    return () => stopAnimation();
  }, [playEntranceSequence, stopAnimation]);

  // Automatically trigger vinyl swap whenever currentTrack changes (including auto-next on track end & AudioDock controls!)
  useEffect(() => {
    if (prevTrackIdRef.current !== currentTrack.id) {
      prevTrackIdRef.current = currentTrack.id;
      playShelfSwapSequence(currentTrack.project === 'Singles');
    }
  }, [currentTrack.id, currentTrack.project, playShelfSwapSequence]);

  // Keep tonearm, notes, and random soulful actions synced with playback state
  useEffect(() => {
    if (rafRef.current === null) {
      if (tonearmLineRef.current) {
        tonearmLineRef.current.setAttribute('x2', isPlaying ? '638' : '690');
        tonearmLineRef.current.setAttribute('y2', isPlaying ? '247.2' : '234');
      }
      if (tonearmHeadRef.current) {
        tonearmHeadRef.current.setAttribute(
          'transform',
          isPlaying ? 'translate(638 247.2) rotate(0)' : 'translate(690 234) rotate(19)'
        );
      }
      if (notesGroupRef.current) {
        notesGroupRef.current.setAttribute('opacity', isPlaying ? '1' : '0');
      }
      if (isPlaying) {
        scheduleNextIdleAction();
      } else {
        clearIdleTimer();
      }
    } else if (!isPlaying) {
      clearIdleTimer();
    }
  }, [isPlaying, scheduleNextIdleAction, clearIdleTimer]);

  const handlePickTrack = (track: Track) => {
    const isSingles = track.project === 'Singles';
    const targetSide: 'A' | 'B' = isSingles ? 'A' : 'B';
    if (targetSide !== activeSide) {
      onFlipSide(targetSide);
    }
    if (track.id === currentTrack.id) {
      onTogglePlay();
      return;
    }
    onSelectTrack(track);
  };

  const handleSwitchMode = () => {
    const nextMode: 'A' | 'B' = activeSide === 'A' ? 'B' : 'A';
    onFlipSide(nextMode);
    const targetTrack = nextMode === 'A' ? singlesTracks[0] : albumTracks[0];
    if (!targetTrack) return;
    if (currentTrack.id === targetTrack.id) {
      if (!isPlaying) {
        onTogglePlay();
      }
    } else {
      onSelectTrack(targetTrack);
    }
  };

  const handlePlatterPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    const audio = audioElementRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    platterDragRef.current.active = true;
    platterDragRef.current.lastX = e.clientX;
    setDraggingTurntable(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePlatterPointerMove = (e: React.PointerEvent<SVGGElement>) => {
    if (!platterDragRef.current.active) return;
    const audio = audioElementRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const dx = e.clientX - platterDragRef.current.lastX;
    platterDragRef.current.lastX = e.clientX;
    platterDragRef.current.scrubDeg += dx * 2.4;
    if (grooveSpinRef.current) {
      grooveSpinRef.current.setAttribute(
        'transform',
        `rotate(${platterDragRef.current.scrubDeg.toFixed(1)})`
      );
    }
    audio.currentTime = Math.max(
      0,
      Math.min(audio.duration - 0.15, audio.currentTime + dx * 0.18)
    );
  };

  const handlePlatterPointerUp = (e: React.PointerEvent<SVGGElement>) => {
    if (!platterDragRef.current.active) return;
    platterDragRef.current.active = false;
    setDraggingTurntable(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Helper to render crisp, spacious, non-overlapping vinyl jacket spines inside the 2-tier cabinet
  const renderSvgShelfRow = (
    tracks: Track[],
    startX: number,
    spineW: number,
    gap: number,
    rowBottomY: number,
    spineH: number,
    baseFontSize: number
  ) => {
    return tracks.map((track, index) => {
      const x = startX + index * (spineW + gap);
      const topY = rowBottomY - spineH;
      const isActive = track.id === currentTrack.id;
      const isHovered = hoveredTrack?.id === track.id;
      const col = getTrackSpineColor(track, index);
      // Lift stays strictly inside the 9px compartment headroom so spines never cross shelf dividers
      const liftY = isHovered ? -5.5 : isActive ? -3.5 : 0;
      const centerX = x + spineW / 2;

      const label = track.title.toUpperCase();
      // Reserve top 13px exclusively for the color cap & active ♪ note so text never collides with ♪
      const safeTopPad = isActive ? 14.5 : 7.5;
      const safeBottomPad = 4.5;
      const availableTextLen = spineH - safeTopPad - safeBottomPad;
      const textCenterY = topY + safeTopPad + availableTextLen / 2;

      const scaledFontSize =
        label.length >= 12
          ? baseFontSize * 0.85
          : label.length >= 10
            ? baseFontSize * 0.92
            : baseFontSize;

      const needsCompress = label.length >= 11;

      return (
        <g
          key={track.id}
          role="button"
          tabIndex={0}
          aria-label={`Play ${track.title} (${track.project})`}
          onClick={() => handlePickTrack(track)}
          onMouseEnter={() => setHoveredTrack(track)}
          onMouseLeave={() => setHoveredTrack(null)}
          onFocus={() => setHoveredTrack(track)}
          onBlur={() => setHoveredTrack(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handlePickTrack(track);
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          {/* Hit area */}
          <rect
            x={x - gap / 2}
            y={topY - 8}
            width={spineW + gap}
            height={spineH + 10}
            fill="transparent"
          />
          <g
            style={{
              transform: `translateY(${liftY}px)`,
              transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Clean Jacket Spine Surface */}
            <rect
              x={x}
              y={topY}
              width={spineW}
              height={spineH}
              rx={1.8}
              fill={isActive ? '#162850' : isHovered ? '#122142' : '#0B1328'}
              stroke={isActive || isHovered ? col : 'rgba(151,174,214,0.2)'}
              strokeWidth={isActive ? 1.15 : 0.75}
            />
            {/* Top Pressing Color Accent Cap */}
            <rect
              x={x + 1.2}
              y={topY + 1.2}
              width={spineW - 2.4}
              height={2.8}
              rx={1}
              fill={col}
            />

            {/* Isolated Active Music Note Symbol at Top of Spine */}
            {isActive && (
              <text
                x={centerX}
                y={topY + 11.2}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7.2"
                fontWeight="700"
              >
                ♪
              </text>
            )}

            {/* Crisp Sans-Serif Vertical Song Title (zero overlap with note or border) */}
            <text
              x={centerX}
              y={textCenterY}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(-90 ${centerX} ${textCenterY})`}
              fill={isActive || isHovered ? '#FFFFFF' : '#DCE6F7'}
              fontSize={scaledFontSize}
              fontFamily="'Plus Jakarta Sans', sans-serif"
              fontWeight={isActive ? '700' : '600'}
              letterSpacing="0.35"
              textLength={needsCompress ? availableTextLen - 2 : undefined}
              lengthAdjust={needsCompress ? 'spacingAndGlyphs' : undefined}
            >
              {label}
            </text>
          </g>
        </g>
      );
    });
  };

  return (
    <section
      ref={sectionRef}
      id="discography"
      className="relative mx-auto w-full max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
    >
      {/* Clean Singles / Album Header */}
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

      {/* Unified Side-Elevation Studio Room Stage */}
      <MorphPiece
        progress={morphProgress}
        preset="stage"
        range={[0.14, 1]}
        className="relative mt-12 overflow-hidden rounded-[28px] border border-white/12 bg-[#040918] shadow-[0_36px_90px_rgba(2,6,18,0.88)]"
      >
        {/* Clean Minimal Track Card (no track number, no visual capsule pill) */}
        <div className="pointer-events-none relative z-20 px-5 pt-5 sm:absolute sm:top-6 sm:left-7 sm:px-0 sm:pt-0">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/12 bg-[#060E20]/85 px-5 py-3.5 backdrop-blur-md shadow-xl">
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#97AED6] uppercase">
              {currentTrack.project === 'Singles' ? stageCopy.singlesTabLabel : profile.releaseTitle}
            </p>
            <h3 className="mt-1 font-serif text-2xl sm:text-3xl leading-none font-normal text-[#F3F5F7]">
              {currentTrack.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#D7E0F0]/75">
              {currentTrack.note}
            </p>
          </div>
        </div>

        {/* Unified 960x400 Vector Room Canvas (translate="no" protects OPM/Bisaya titles from browser auto-translate) */}
        <div translate="no" className="notranslate relative w-full overflow-hidden pt-2 sm:pt-6">
          <svg
            viewBox="0 0 960 400"
            className="block h-auto w-full select-none"
            role="img"
            aria-label={`Kerls listening studio playing ${currentTrack.title}`}
          >
            <defs>
              <linearGradient id="kerls-room-wall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#09132B" />
                <stop offset="100%" stopColor="#050B1B" />
              </linearGradient>
              <radialGradient id="kerls-deck-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#3D7EFF" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#050B1B" stopOpacity="0" />
              </radialGradient>
              <pattern id="kerls-brick" width="38" height="18" patternUnits="userSpaceOnUse">
                <rect width="38" height="18" fill="#070E20" />
                <path
                  d="M 0 9 H 38 M 19 0 V 9 M 0 9 V 18"
                  stroke="rgba(151,174,214,0.06)"
                  strokeWidth="1"
                />
              </pattern>
              <clipPath id="poster-clip-1">
                <rect x="646" y="72" width="76" height="92" rx="1.5" />
              </clipPath>
              <clipPath id="poster-clip-2">
                <rect x="748" y="84" width="76" height="92" rx="1.5" />
              </clipPath>
              <clipPath id="poster-clip-3">
                <rect x="850" y="70" width="76" height="92" rx="1.5" />
              </clipPath>
              <clipPath id="window-clip">
                <rect x="184" y="112" width="86" height="116" />
              </clipPath>
              <clipPath id="shelf-top-clip">
                <rect x="291" y="215" width="150" height="61" />
              </clipPath>
              <clipPath id="shelf-bottom-clip">
                <rect x="291" y="282" width="150" height="63" />
              </clipPath>
              <clipPath id="platter-label-clip">
                <circle cx="0" cy="0" r="22" />
              </clipPath>
            </defs>

            {/* Studio Wall & Left Exterior Brick Partition */}
            <rect x="0" y="0" width="166" height="350" fill="url(#kerls-brick)" />
            <rect x="166" y="0" width="794" height="350" fill="url(#kerls-room-wall)" />
            <rect x="166" y="0" width="6" height="350" fill="#030712" />
            <rect x="166" y="0" width="794" height="8" fill="#030712" />

            {/* Soft Ambient Spotlight behind Record Shelf & Turntable */}
            <ellipse cx="560" cy="240" rx="280" ry="130" fill="url(#kerls-deck-glow)" />

            {/* 1. Left Studio Door ("STUDIO" warm sign plaque + window + doorknob) */}
            <g aria-hidden="true">
              <rect x="55" y="132" width="46" height="14" rx="1.5" fill="#D98A4E" />
              <text
                x="78"
                y="141.5"
                textAnchor="middle"
                fill="#060E20"
                fontSize="7"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
                letterSpacing="1.2"
              >
                STUDIO
              </text>
              <rect x="34" y="150" width="88" height="200" fill="#040812" />
              <rect x="40" y="156" width="76" height="194" fill="#182238" />
              <rect x="57" y="182" width="42" height="46" fill="#2A3B5E" opacity="0.65" />
              <circle cx="50" cy="264" r="2.3" fill="#D98A4E" />
              <circle cx="50" cy="274" r="3.4" fill="#97AED6" />
            </g>

            {/* 2. Starry Night Window with Moon & Smoothly Blinking Stars (cleanly left of shelf) */}
            <g aria-hidden="true">
              <rect
                x="180"
                y="108"
                width="94"
                height="124"
                fill="#030713"
                stroke="#0B152C"
                strokeWidth="4"
              />
              <g clipPath="url(#window-clip)">
                {/* Soft Moon Halo + Moon */}
                <circle cx="251" cy="131" r="15" fill="rgba(151,174,214,0.09)" />
                <circle cx="251" cy="131" r="8.5" fill="#EAEFF6" opacity="0.92" />

                {/* Smoothly Blinking Tapered 4-Vane Diffraction Stars (no basic round dots) */}
                {WINDOW_STARS.map((star, idx) => {
                  const s = star.span;
                  const w = s * 0.14;
                  const d = `M ${-s} 0 Q ${-w} ${-w} 0 ${-s} Q ${w} ${-w} ${s} 0 Q ${w} ${w} 0 ${s} Q ${-w} ${w} ${-s} 0 Z`;
                  return (
                    <g
                      key={idx}
                      transform={`translate(${star.cx} ${star.cy}) rotate(${star.tilt})`}
                    >
                      <g
                        className="kerls-window-star"
                        style={
                          {
                            '--star-dur': star.dur,
                            '--star-delay': star.delay,
                          } as React.CSSProperties
                        }
                      >
                        <path d={d} fill={star.color} />
                        <circle cx="0" cy="0" r={0.7} fill="#FFFFFF" />
                      </g>
                    </g>
                  );
                })}
              </g>
              {/* Window Mullion Bars (4-pane cross) */}
              <rect x="225" y="110" width="3.5" height="120" fill="#081022" />
              <rect x="182" y="168" width="90" height="3.5" fill="#081022" />
              <line x1="180" y1="231" x2="274" y2="231" stroke="#030712" strokeWidth="3" />
            </g>

            {/* 3. Three Taped Studio Wall Cover Posters (Kerls Artwork) */}
            <g aria-hidden="true">
              <g transform="rotate(-1.4 684 118)">
                <rect x="644" y="70" width="80" height="96" rx="2" fill="#040813" opacity="0.65" transform="translate(2 5)" />
                <rect x="644" y="70" width="80" height="96" rx="2" fill="#0A142B" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                <image
                  href={profile.albumArt}
                  x="646"
                  y="72"
                  width="76"
                  height="92"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#poster-clip-1)"
                />
                <rect x="676" y="66" width="16" height="6" fill="#C9D4E6" opacity="0.7" />
              </g>

              <g transform="rotate(1.2 786 130)">
                <rect x="746" y="82" width="80" height="96" rx="2" fill="#040813" opacity="0.65" transform="translate(2 5)" />
                <rect x="746" y="82" width="80" height="96" rx="2" fill="#0A142B" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                <image
                  href={profile.portraitImage}
                  x="748"
                  y="84"
                  width="76"
                  height="92"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#poster-clip-2)"
                />
                <rect x="778" y="78" width="16" height="6" fill="#C9D4E6" opacity="0.7" />
              </g>

              <g transform="rotate(-0.8 888 116)">
                <rect x="848" y="68" width="80" height="96" rx="2" fill="#040813" opacity="0.65" transform="translate(2 5)" />
                <rect x="848" y="68" width="80" height="96" rx="2" fill="#0A142B" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                <image
                  href={wallPosterThree}
                  x="850"
                  y="70"
                  width="76"
                  height="92"
                  preserveAspectRatio="xMidYMid slice"
                  clipPath="url(#poster-clip-3)"
                />
                <rect x="880" y="64" width="16" height="6" fill="#C9D4E6" opacity="0.7" />
              </g>
            </g>

            {/* 4. Slatted Studio Wood Floor (y = 350..400) */}
            <g aria-hidden="true">
              <rect x="0" y="350" width="960" height="50" fill="#171316" />
              <line x1="0" y1="350" x2="960" y2="350" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              {Array.from({ length: 22 }).map((_, idx) => (
                <line
                  key={idx}
                  x1={idx * 44}
                  y1="350"
                  x2={idx * 44 - 6}
                  y2="400"
                  stroke="rgba(0,0,0,0.42)"
                  strokeWidth="1.5"
                />
              ))}
            </g>

            {/* 5. Clean, High-Legibility 2-Tier Vinyl Record Shelf Cabinet (x = 286..446, y = 210..350) */}
            <g>
              {/* Floating Track Preview Pill right above Shelf */}
              <g transform="translate(366, 168)">
                <rect
                  x="-78"
                  y="-12"
                  width="156"
                  height="23"
                  rx="11.5"
                  fill="#060E20"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1"
                />
                <text
                  x="-62"
                  y="3.5"
                  textAnchor="middle"
                  fill={
                    inspectedTrack.id === currentTrack.id
                      ? '#E86D7A'
                      : getTrackSpineColor(inspectedTrack)
                  }
                  fontSize="11.5"
                  fontWeight="700"
                >
                  ♪
                </text>
                <text
                  x="-50"
                  y="2.8"
                  fill="#F3F5F7"
                  fontSize="8.5"
                  fontFamily="'Plus Jakarta Sans', sans-serif"
                  fontWeight="600"
                  letterSpacing="0.7"
                >
                  {inspectedTrack.title.toUpperCase()}
                </text>
              </g>

              {/* Cabinet Outer Frame */}
              <rect
                x="286"
                y="210"
                width="160"
                height="140"
                rx="2.5"
                fill="#070C18"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1.2"
              />

              {/* Top Tier Compartment (Singles — Consistent 16.5px Spines + Placeholder Vinyl Sleeves) */}
              <rect
                x="291"
                y="215"
                width="150"
                height="61"
                rx="1"
                fill="#03060E"
                stroke={activeSide === 'A' ? 'rgba(61,126,255,0.28)' : 'transparent'}
                strokeWidth="1"
              />
              <g clipPath="url(#shelf-top-clip)">
                {(() => {
                  const padLeft = Math.max(0, Math.floor((SLOTS_PER_ROW - visibleSingles.length) / 2));
                  const startX = 293 + padLeft * 18.5;
                  const placeholderCaps = ['#4C638A', '#7C93BC', '#C83E4D', '#D98A4E', '#5B8CFF'];
                  const emptySlots = Array.from({ length: SLOTS_PER_ROW }, (_, slot) => slot).filter(
                    (slot) => slot < padLeft || slot >= padLeft + visibleSingles.length
                  );
                  return (
                    <>
                      {emptySlots.map((slot) => {
                        const px = 293 + slot * 18.5;
                        const cap = placeholderCaps[slot % placeholderCaps.length];
                        return (
                          <g key={`ph-top-${slot}`} aria-hidden="true" opacity="0.34">
                            <rect
                              x={px}
                              y={224}
                              width={16.5}
                              height={51}
                              rx={1.8}
                              fill="#091124"
                              stroke="rgba(151,174,214,0.16)"
                              strokeWidth={0.7}
                            />
                            <rect x={px + 1.2} y={225.2} width={14.1} height={2.6} rx={1} fill={cap} />
                            <line
                              x1={px + 8.25}
                              y1={234}
                              x2={px + 8.25}
                              y2={267}
                              stroke="rgba(151,174,214,0.18)"
                              strokeWidth={1}
                              strokeLinecap="round"
                            />
                          </g>
                        );
                      })}
                      {renderSvgShelfRow(visibleSingles, startX, 16.5, 2, 275, 52, 6.2)}
                    </>
                  );
                })()}
              </g>

              {singlesTotalPages > 1 && (
                <g transform="translate(366, 198)">
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Previous singles shelf page"
                    onClick={() =>
                      setSinglesPage((p) => (p - 1 + singlesTotalPages) % singlesTotalPages)
                    }
                    className="cursor-pointer"
                  >
                    <rect x="-46" y="-8" width="20" height="15" rx="7" fill="#0B1328" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="-36" y="2.5" textAnchor="middle" fill="#F3F5F7" fontSize="9">
                      ‹
                    </text>
                  </g>
                  <text x="0" y="2" textAnchor="middle" fill="#97AED6" fontSize="7" fontFamily="'JetBrains Mono', monospace">
                    {safeSinglesPage + 1}/{singlesTotalPages}
                  </text>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Next singles shelf page"
                    onClick={() => setSinglesPage((p) => (p + 1) % singlesTotalPages)}
                    className="cursor-pointer"
                  >
                    <rect x="26" y="-8" width="20" height="15" rx="7" fill="#0B1328" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                    <text x="36" y="2.5" textAnchor="middle" fill="#F3F5F7" fontSize="9">
                      ›
                    </text>
                  </g>
                </g>
              )}

              {/* Middle Divider Shelf */}
              <rect x="287" y="276" width="158" height="6" fill="#0F1A34" />

              {/* Bottom Tier Compartment (Dynamic 8-slot Album shelf with pagination if > 8 tracks) */}
              <rect
                x="291"
                y="282"
                width="150"
                height="63"
                rx="1"
                fill="#03060E"
                stroke={activeSide === 'B' ? 'rgba(200,62,77,0.28)' : 'transparent'}
                strokeWidth="1"
              />
              <g clipPath="url(#shelf-bottom-clip)">
                {(() => {
                  const padLeft = Math.max(0, Math.floor((SLOTS_PER_ROW - visibleAlbum.length) / 2));
                  const startX = 293 + padLeft * 18.5;
                  const placeholderCaps = ['#C83E4D', '#3D7EFF', '#97AED6', '#D98A4E'];
                  const emptySlots = Array.from({ length: SLOTS_PER_ROW }, (_, slot) => slot).filter(
                    (slot) => slot < padLeft || slot >= padLeft + visibleAlbum.length
                  );
                  return (
                    <>
                      {emptySlots.map((slot) => {
                        const px = 293 + slot * 18.5;
                        const cap = placeholderCaps[slot % placeholderCaps.length];
                        return (
                          <g key={`ph-btm-${slot}`} aria-hidden="true" opacity="0.34">
                            <rect
                              x={px}
                              y={292}
                              width={16.5}
                              height={51}
                              rx={1.8}
                              fill="#091124"
                              stroke="rgba(151,174,214,0.16)"
                              strokeWidth={0.7}
                            />
                            <rect x={px + 1.2} y={293.2} width={14.1} height={2.6} rx={1} fill={cap} />
                            <line
                              x1={px + 8.25}
                              y1={302}
                              x2={px + 8.25}
                              y2={335}
                              stroke="rgba(151,174,214,0.18)"
                              strokeWidth={1}
                              strokeLinecap="round"
                            />
                          </g>
                        );
                      })}
                      {renderSvgShelfRow(visibleAlbum, startX, 16.5, 2, 344, 53, 6.2)}
                    </>
                  );
                })()}
              </g>

              {albumTotalPages > 1 && (
                <g transform="translate(366, 362)">
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Previous album shelf page"
                    onClick={() => setAlbumPage((p) => (p - 1 + albumTotalPages) % albumTotalPages)}
                    className="cursor-pointer"
                  >
                    <rect x="-46" y="-8" width="20" height="15" rx="7" fill="#0B1328" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
                    <text x="-36" y="2.5" textAnchor="middle" fill="#F3F5F7" fontSize="9">
                      ‹
                    </text>
                  </g>
                  <text x="0" y="2" textAnchor="middle" fill="#D7E0F0" fontSize="7" fontFamily="'JetBrains Mono', monospace">
                    {safeAlbumPage + 1}/{albumTotalPages}
                  </text>
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Next album shelf page"
                    onClick={() => setAlbumPage((p) => (p + 1) % albumTotalPages)}
                    className="cursor-pointer"
                  >
                    <rect x="26" y="-8" width="20" height="15" rx="7" fill="#0B1328" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
                    <text x="36" y="2.5" textAnchor="middle" fill="#F3F5F7" fontSize="9">
                      ›
                    </text>
                  </g>
                </g>
              )}

              {/* Studio Headphones Resting on Top of Vinyl Shelf */}
              <g ref={headPhonesOnShelfRef} transform="translate(384, 190)" opacity="0">
                <path
                  d="M 4 17 C 4 2, 34 2, 34 17"
                  fill="none"
                  stroke="#3D7EFF"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <rect x="-1" y="14" width="10" height="6" rx="3" fill="#3D7EFF" />
                <rect x="29" y="14" width="10" height="6" rx="3" fill="#3D7EFF" />
              </g>
            </g>

            {/* 6. Realistic Side-Elevation Turntable Console & Foreshortened Platter (x = 526..758) */}
            <g>
              {/* Console Base Cabinet */}
              <rect
                x="526"
                y="266"
                width="232"
                height="84"
                fill="#070C18"
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="1"
              />
              {/* Brushed Deck Plinth seated atop console */}
              <rect
                x="536"
                y="252"
                width="212"
                height="14"
                rx="1"
                fill="#1C2538"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="0.8"
              />
              {/* Power / Strobe Indicator Button on Right Front Face (f_006-f_014) */}
              <circle
                cx="726"
                cy="259"
                r="4"
                fill={isPlaying ? '#F3F5F7' : '#7E8BA3'}
              />

              {/* Interactive Platter Region (Drag horizontally to scrub/rewind track) */}
              <g
                role="slider"
                tabIndex={0}
                aria-label="Drag horizontally on turntable platter to scrub or rewind track"
                aria-valuetext={`${currentTrack.title} vinyl platter`}
                onPointerDown={handlePlatterPointerDown}
                onPointerMove={handlePlatterPointerMove}
                onPointerUp={handlePlatterPointerUp}
                onPointerCancel={handlePlatterPointerUp}
                onKeyDown={(e) => {
                  const audio = audioElementRef.current;
                  if (!audio) return;
                  if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
                  if (e.key === 'ArrowRight')
                    audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
                }}
                className={draggingTurntable ? 'cursor-grabbing' : 'cursor-grab'}
              >
                {/* Invisible touch/drag hit ellipse */}
                <ellipse cx="626" cy="250" rx="94" ry="22" fill="transparent" />

                {/* Empty Metallic Silver/Slate Platter Rim (always seated on deck; visible full when empty, outer bevel when vinyl placed!) */}
                <ellipse
                  cx="626"
                  cy="251"
                  rx="86"
                  ry="12.5"
                  fill="#7D879B"
                  stroke="#9BA6BC"
                  strokeWidth="0.8"
                />

                {/* Foreshortened 12" Black Vinyl Record (360° circular rotation projected via scale(1, 0.133) into true platter perspective!) */}
                <g ref={platterVinylGroupRef} opacity="0">
                  <g transform="translate(626 250.5) scale(1 0.133)">
                    <g ref={grooveSpinRef}>
                      <g
                        data-spinning={isPlaying && !draggingTurntable ? 'true' : 'false'}
                        className="kerls-platter-rotor"
                      >
                        <circle cx="0" cy="0" r="79" fill="#080B12" />
                        {/* Revolving dashed groove reflection arcs */}
                        <circle
                          cx="0"
                          cy="0"
                          r="64"
                          fill="none"
                          stroke="rgba(255,255,255,0.14)"
                          strokeWidth="2.2"
                          strokeDasharray="48 72"
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="46"
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="2"
                          strokeDasharray="34 56"
                        />
                        {/* Revolving Track Cover Artwork & Accent Ring Center Label */}
                        <circle cx="0" cy="0" r="23" fill={activeAccent} />
                        <image
                          href={
                            currentTrack.previewImageSrc ||
                            (currentTrack.project === 'Singles'
                              ? profile.portraitImage
                              : profile.albumArt)
                          }
                          x="-20"
                          y="-20"
                          width="40"
                          height="40"
                          preserveAspectRatio="xMidYMid slice"
                          clipPath="url(#platter-label-clip)"
                        />
                        <circle cx="0" cy="0" r="4" fill="#DCE4F2" />
                      </g>
                    </g>
                  </g>
                </g>
              </g>

              {/* Physically Mounted Tonearm Gimbal Base, Counterweight, Wand & Cartridge Stylus Pin */}
              <g aria-hidden="true">
                {/* Base Flange & Vertical Post seated solidly into Deck Plinth (y = 252) */}
                <rect x="717" y="250.5" width="14" height="2.5" rx="1" fill="#32415E" />
                <rect x="721.5" y="245.5" width="5" height="6.8" rx="1" fill="#97AED6" />
                {/* Counterweight behind pivot */}
                <rect x="726.8" y="245.2" width="5.2" height="3.6" rx="1" fill="#7D879B" />
                {/* Brushed Tonearm Wand */}
                <line
                  ref={tonearmLineRef}
                  x1="724"
                  y1="246.8"
                  x2="690"
                  y2="234"
                  stroke="#EAEFF6"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                {/* Top Gimbal Pivot Cap */}
                <circle cx="724" cy="246.8" r="3.1" fill="#DCE4F2" stroke="#1C2538" strokeWidth="0.6" />
                {/* Articulated Cartridge Headshell & Vertical Stylus Pin touching Vinyl Groove */}
                <g ref={tonearmHeadRef} transform="translate(690 234) rotate(19)">
                  <rect x="-6.5" y="-1.7" width="8" height="3.2" rx="0.9" fill="#C83E4D" />
                  <line
                    x1="-4.2"
                    y1="1.5"
                    x2="-4.2"
                    y2="3.5"
                    stroke="#F3F5F7"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </g>
              </g>

              {/* Diagonal Stream of Floating Musical Notes from Needle Contact (f_013 - f_038) */}
              <g ref={notesGroupRef} opacity="0" className="pointer-events-none">
                <text
                  x="630"
                  y="236"
                  fill="#3D7EFF"
                  fontSize="15"
                  className="kerls-floating-note"
                >
                  ♪
                </text>
                <text
                  x="648"
                  y="218"
                  fill="#E86D7A"
                  fontSize="17"
                  className="kerls-floating-note"
                  style={{ animationDelay: '0.9s' }}
                >
                  ♫
                </text>
                <text
                  x="664"
                  y="198"
                  fill="#3D7EFF"
                  fontSize="14"
                  className="kerls-floating-note"
                  style={{ animationDelay: '1.8s' }}
                >
                  ♪
                </text>
                <text
                  x="678"
                  y="178"
                  fill="#97AED6"
                  fontSize="16"
                  className="kerls-floating-note"
                  style={{ animationDelay: '2.5s' }}
                >
                  ♫
                </text>
              </g>
            </g>

            {/* 6B. Right Studio Listening Lounge Chair (where Kerls stays seated while listening) */}
            <g aria-hidden="true">
              {/* Chair Floor Shadow & Pedestal Base */}
              <ellipse cx="854" cy="350" rx="28" ry="3.2" fill="rgba(0,0,0,0.52)" />
              <rect x="830" y="346.5" width="48" height="3.5" rx="1.5" fill="#283550" />
              <path d="M 852 347 L 855 307 L 861 307 L 858 347 Z" fill="#1B263E" />

              {/* Lounge Seat Shell & Plush Cushion (y = 298..309) */}
              <path
                d="M 818 305 Q 848 312 875 305 L 873 309 Q 848 315 820 309 Z"
                fill="#2C211B"
              />
              <rect
                x="817"
                y="298"
                width="58"
                height="9.5"
                rx="4.5"
                fill="#121F3D"
                stroke="rgba(151,174,214,0.22)"
                strokeWidth="0.9"
              />

              {/* Reclined High Ergonomic Backrest + Subtle Cobalt Studio Accent Line */}
              <path
                d="M 871 305 L 883 228 C 884 224, 889 225, 888 230 L 876 307 Z"
                fill="#2C211B"
              />
              <path
                d="M 865 304 L 877 228 C 878 223, 885 224, 884 230 L 872 306 Z"
                fill="#152547"
                stroke="rgba(151,174,214,0.24)"
                strokeWidth="0.9"
              />
              <line
                x1="880"
                y1="236"
                x2="870.5"
                y2="298"
                stroke="#3D7EFF"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.72"
              />
            </g>

            {/* 7. Character Floor Contact Shadow */}
            <ellipse ref={shadowRef} cx="466" cy="350" rx="26" ry="3.8" fill="rgba(0,0,0,0.55)" />

            {/* 8. IK-Driven Continuous Flat-Vector Character Rig (gap-free rounded joints) */}
            <g ref={charRootRef} transform="translate(466 350)">
              {/* Back Arm (behind torso) */}
              <path
                ref={backArmRef}
                d="M 0 -136 L -2 -110 L 2 -84"
                fill="none"
                stroke="#B6C0D1"
                strokeWidth="9.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Back Leg (rounded knee joint, never detaches at any squat angle) */}
              <path
                ref={backLegRef}
                d="M -2 -86 L -2 -49 L -4 -12"
                fill="none"
                stroke="#5C6475"
                strokeWidth="13.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Back Sneaker */}
              <g ref={backFootRef} transform="translate(-4 -12)">
                <path d="M -7 0 L 11 0 L 20 8 L 20 11 L -8 11 Z" fill="#2D63CE" />
                <rect x="-8" y="9.5" width="28.5" height="2.8" rx="1.2" fill="#F3F5F7" />
              </g>

              {/* Front Leg */}
              <path
                ref={frontLegRef}
                d="M 2 -86 L 3 -49 L 2 -12"
                fill="none"
                stroke="#768094"
                strokeWidth="13.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Front Sneaker */}
              <g ref={frontFootRef} transform="translate(2 -12)">
                <path d="M -7 0 L 12 0 L 22 8 L 22 11 L -8 11 Z" fill="#3D7EFF" />
                <circle cx="8" cy="4.5" r="1" fill="#F3F5F7" />
                <circle cx="12" cy="6" r="1" fill="#F3F5F7" />
                <rect x="-8" y="9.5" width="30.5" height="2.8" rx="1.2" fill="#F3F5F7" />
              </g>

              {/* Hoodie Torso (pivots smoothly around hip) */}
              <g ref={torsoGroupRef} transform="translate(0 -86)">
                {/* Back Hood Bump */}
                <path
                  d="M -12 -52 C -21 -52, -23 -43, -16 -37 L -6 -40 Z"
                  fill="#DFE5F0"
                />
                {/* Main Hoodie Body */}
                <path
                  d="M -14 -53 C -12 -58, 12 -58, 15 -50 L 18 2 L -17 2 Z"
                  fill="#ECEFF5"
                />
                {/* Kangaroo Pocket & Drawstrings */}
                <path d="M -5 -22 L 10 -22 L 11 -9 L -5 -9 Z" fill="#6F788A" />
                <line
                  x1="9"
                  y1="-47"
                  x2="10"
                  y2="-31"
                  stroke="#7D879A"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <line
                  x1="13"
                  y1="-46"
                  x2="14"
                  y2="-33"
                  stroke="#7D879A"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <line x1="-16.5" y1="-3" x2="17.5" y2="-3" stroke="#7D879A" strokeWidth="1.8" />
              </g>

              {/* Head, Seamless Overlapping Neck, Cap & Worn Headphones */}
              <g ref={headGroupRef} transform="translate(2 -145)">
                {/* Extended Neck overlapping deep inside Hoodie Collar so zero gap ever appears */}
                <rect x="-4.5" y="-9" width="9.5" height="18" rx="4" fill="#ECEFF5" />
                <circle cx="2" cy="-16" r="12.5" fill="#F0F4FA" />
                {/* Nose silhouette */}
                <path d="M 13.5 -16 L 17.5 -13.5 L 13.5 -11.5 Z" fill="#F0F4FA" />
                {/* Fitted Cap & Brim */}
                <path
                  d="M -10.5 -20 C -9.5 -29, 1 -32, 11 -29.5 C 14.5 -28, 15.5 -23, 15 -19 Z"
                  fill="#7D8698"
                />
                <path d="M 6 -20.5 L 24 -18 L 23 -15.5 L 5 -18 Z" fill="#687182" />

                {/* Headphones worn on head during walk-in (f_002 - f_007) */}
                <g ref={headPhonesOnHeadRef} opacity="1">
                  <path
                    d="M 1 -17 L 3 -33"
                    stroke="#3D7EFF"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                  />
                  <rect x="-4" y="-22" width="10" height="15" rx="5" fill="#3D7EFF" />
                  <rect x="-1" y="-19" width="4" height="9" rx="2" fill="#8BB3FF" />
                </g>
              </g>

              {/* Front Arm (in front of torso) */}
              <path
                ref={frontArmRef}
                d="M 3 -136 L 0 -110 L 5 -83"
                fill="none"
                stroke="#ECEFF5"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* 9. World-Space Headphones Held in Back Hand During Transfer to Shelf (exact geometry match to headPhonesOnShelfRef) */}
            <g ref={headPhonesInHandRef} opacity="0" className="pointer-events-none">
              <path
                d="M 4 17 C 4 2, 34 2, 34 17"
                fill="none"
                stroke="#3D7EFF"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <rect x="-1" y="14" width="10" height="6" rx="3" fill="#3D7EFF" />
              <rect x="29" y="14" width="10" height="6" rx="3" fill="#3D7EFF" />
            </g>

            {/* 10. World-Space Vinyl Disc Carried in Hand & Morphing into Platter Perspective (f_006 - f_013) */}
            <g ref={flyingVinylGroupRef} opacity="0" className="pointer-events-none">
              <ellipse
                ref={flyingVinylOuterRef}
                cx="0"
                cy="0"
                rx="18"
                ry="18"
                fill="#070A10"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="0.8"
              />
              <ellipse
                ref={flyingVinylLabelRef}
                cx="0"
                cy="0"
                rx="5.5"
                ry="5.5"
                fill={activeAccent}
              />
            </g>
          </svg>
        </div>
      </MorphPiece>
    </section>
  );
};
