import React, { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Film,
  Pause,
  Play,
  RefreshCw,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import {
  SINGLES_TRACKS,
  Track,
  UNREQUITED_LOVE_TRACKS,
} from '../data/catalog';

interface SoulLoungeStageProps {
  activeSide: 'A' | 'B';
  onFlipSide: (side: 'A' | 'B') => void;
  currentTrack: Track;
  isPlaying: boolean;
  audioElementRef: MutableRefObject<HTMLAudioElement | null>;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onWatchVideo: (track: Track) => void;
}

const SPINE_COLORS: Record<string, string> = {
  saudade: '#3D7EFF',
  'can-you': '#97AED6',
  ngano: '#D98A4E',
  confession: '#C83E4D',
  anino: '#3D7EFF',
  impostor: '#7E8BA3',
  pero: '#D98A4E',
  tanggap: '#C83E4D',
  u: '#97AED6',
  hindi: '#E86D7A',
  selfish: '#4C76C9',
};

const WINDOW_EQ_BARS = [
  { x: 204, maxH: 52, dur: '1.65s', delay: '0s', color: 'rgba(61,126,255,0.34)' },
  { x: 221, maxH: 72, dur: '1.35s', delay: '0.22s', color: 'rgba(151,174,214,0.28)' },
  { x: 238, maxH: 58, dur: '1.8s', delay: '0.4s', color: 'rgba(61,126,255,0.36)' },
  { x: 268, maxH: 78, dur: '1.45s', delay: '0.12s', color: 'rgba(200,62,77,0.28)' },
  { x: 285, maxH: 48, dur: '1.9s', delay: '0.5s', color: 'rgba(61,126,255,0.26)' },
  { x: 302, maxH: 66, dur: '1.55s', delay: '0.28s', color: 'rgba(151,174,214,0.3)' },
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
  charX: 466,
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
  frontWristX: 44,
  frontWristY: -82,
  frontElbowBend: -1,
  backWristX: 18,
  backWristY: -146, // reaching up to lift headphones off cap (f_008)
  backElbowBend: 1,
};

const CROUCH_SHELF_DROP_POSE: PoseKeyframe = {
  ...CROUCH_HEAD_OFF_POSE,
  frontWristX: 62,
  frontWristY: -90, // holding vinyl right up to platter front-left rim (f_011)
  backWristX: -48,
  backWristY: -137, // exact pixel contact (418, 213) placing headphones onto shelf top (384, 196)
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

// Action 2 (Standing): Holding forehead / cap brim while bowing gently into the lyric
const FEEL_HEAD_POSE: PoseKeyframe = {
  ...CHILL_POSE,
  hipX: -2,
  hipY: -85,
  torsoDeg: 8,
  headDeg: 14,
  frontWristX: 16,
  frontWristY: -156,
  frontElbowBend: -1,
  backWristX: 5,
  backWristY: -79,
  backElbowBend: -1,
};

// Action 3 (Standing): Hand over heart / chest, head tilted softly back absorbing the melody
const FEEL_HEART_POSE: PoseKeyframe = {
  ...CHILL_POSE,
  hipX: 2,
  hipY: -86,
  torsoDeg: -7,
  headDeg: -14,
  frontWristX: 15,
  frontWristY: -120,
  frontElbowBend: -1,
  backWristX: 22,
  backWristY: -96,
  backElbowBend: -1,
};

// Seated variant of Action 2: Leaning forward in studio chair holding head in hand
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

// Seated variant of Action 3: Reclining deep in lounge chair with hand over chest/heart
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

type RandomIdleAction =
  | 'sit-chair'
  | 'feel-head'
  | 'feel-heart'
  | 'return-deck'
  | 'chair-feel-head'
  | 'chair-feel-heart';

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
  onPrev,
  onNext,
  onWatchVideo,
}) => {
  const [hoveredTrack, setHoveredTrack] = useState<Track | null>(null);
  const [draggingTurntable, setDraggingTurntable] = useState(false);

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
  const currentPoseRef = useRef<PoseKeyframe>(CHILL_POSE);
  const locationRef = useRef<'deck' | 'chair'>('deck');
  const lastActionRef = useRef<RandomIdleAction | null>(null);
  const prevTrackIdRef = useRef<string>(currentTrack.id);
  const scheduleIdleRef = useRef<() => void>(() => {});
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const platterDragRef = useRef<{ active: boolean; lastX: number; scrubDeg: number }>({
    active: false,
    lastX: 0,
    scrubDeg: 0,
  });

  const visibleTracks = activeSide === 'A' ? SINGLES_TRACKS : UNREQUITED_LOVE_TRACKS;
  const inspectedTrack = hoveredTrack ?? currentTrack;
  const activeAccent = SPINE_COLORS[currentTrack.id] ?? '#3D7EFF';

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
        shadowRef.current.setAttribute('cx', pose.charX.toFixed(2));
        shadowRef.current.setAttribute('rx', pose.hipY > -75 ? '36' : '26');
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
   * Executes one of the 3 expressive random actions:
   * 1. Walk over & sit in the studio lounge chair (or walk back to deck)
   * 2. Hold his head / cap brim feeling the lyric
   * 3. Place hand over heart / chest leaning into the R&B atmosphere
   */
  const playIdleActionSequence = useCallback(
    (action: RandomIdleAction) => {
      stopAnimation();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      lastActionRef.current = action;
      const startPose = { ...currentPoseRef.current };
      const start = performance.now();

      if (action === 'sit-chair') {
        const standAtChair: PoseKeyframe = { ...CHILL_POSE, charX: 834, facing: -1 };
        const tick = (now: number) => {
          const elapsed = (now - start) / 1000;
          if (elapsed < 0.25) {
            const pose = lerpPose(startPose, { ...CHILL_POSE, charX: startPose.charX, facing: 1 }, elapsed / 0.25);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else if (elapsed < 1.55) {
            const p = (elapsed - 0.25) / 1.3;
            const x = lerp(startPose.charX, 834, p);
            const pose = makeWalkPose(x, (elapsed - 0.25) / 0.65, 1);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else if (elapsed < 2.15) {
            const p = (elapsed - 1.55) / 0.6;
            const pose = lerpPose(standAtChair, SIT_CHAIR_POSE, p);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else {
            locationRef.current = 'chair';
            applySceneFrame(SIT_CHAIR_POSE, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
            rafRef.current = null;
            scheduleIdleRef.current();
            return;
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (action === 'return-deck') {
        const standAtChair: PoseKeyframe = { ...CHILL_POSE, charX: 834, facing: -1 };
        const standAtDeckLeft: PoseKeyframe = { ...CHILL_POSE, charX: 468, facing: -1 };
        const tick = (now: number) => {
          const elapsed = (now - start) / 1000;
          if (elapsed < 0.5) {
            const pose = lerpPose(startPose, standAtChair, elapsed / 0.5);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else if (elapsed < 1.8) {
            const p = (elapsed - 0.5) / 1.3;
            const x = lerp(834, 468, p);
            const pose = makeWalkPose(x, (elapsed - 0.5) / 0.65, -1);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else if (elapsed < 2.15) {
            const pose = lerpPose(standAtDeckLeft, CHILL_POSE, (elapsed - 1.8) / 0.35);
            applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
          } else {
            locationRef.current = 'deck';
            applySceneFrame(CHILL_POSE, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
            rafRef.current = null;
            scheduleIdleRef.current();
            return;
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      // Expressive emotive hold poses (feel-head, feel-heart, chair-feel-head, chair-feel-heart)
      const targetEmote =
        action === 'feel-head'
          ? FEEL_HEAD_POSE
          : action === 'feel-heart'
            ? FEEL_HEART_POSE
            : action === 'chair-feel-head'
              ? CHAIR_FEEL_HEAD_POSE
              : CHAIR_FEEL_HEART_POSE;

      const restPose = locationRef.current === 'chair' ? SIT_CHAIR_POSE : CHILL_POSE;

      const tick = (now: number) => {
        const elapsed = (now - start) / 1000;
        if (elapsed < 0.65) {
          const pose = lerpPose(startPose, targetEmote, elapsed / 0.65);
          applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
        } else if (elapsed < 3.45) {
          // Subtle slow emotional breathing while holding the gesture
          const breath = Math.sin(((elapsed - 0.65) / 2.8) * Math.PI) * 1.6;
          const pose: PoseKeyframe = {
            ...targetEmote,
            hipY: targetEmote.hipY - breath * 0.5,
            headDeg: targetEmote.headDeg + breath * 1.4,
          };
          applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
        } else if (elapsed < 4.15) {
          const pose = lerpPose(targetEmote, restPose, (elapsed - 3.45) / 0.7);
          applySceneFrame(pose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
        } else {
          applySceneFrame(restPose, { headphonesLocation: 'shelf', vinylState: { mode: 'on-platter' }, tonearmDown: isPlayingRef.current ? 1 : 0 });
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

    const delayMs = 6200 + Math.random() * 4200;
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null;
      if (!isPlayingRef.current || rafRef.current !== null) return;

      const pool: RandomIdleAction[] =
        locationRef.current === 'deck'
          ? ['sit-chair', 'feel-head', 'feel-heart']
          : ['return-deck', 'chair-feel-head', 'chair-feel-heart'];

      const candidates = pool.filter((a) => a !== lastActionRef.current);
      const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];
      playIdleActionSequence(chosen);
    }, delayMs);
  }, [clearIdleTimer, playIdleActionSequence]);

  scheduleIdleRef.current = scheduleNextIdleAction;

  /**
   * Entrance Choreography matching frames f_002 -> f_006 -> f_008 -> f_011 -> f_013 -> f_014 -> f_038
   */
  const playEntranceSequence = useCallback(() => {
    stopAnimation();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      applySceneFrame(CHILL_POSE, {
        headphonesLocation: 'shelf',
        vinylState: { mode: 'on-platter' },
        tonearmDown: isPlayingRef.current ? 1 : 0,
      });
      return;
    }

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;

      if (elapsed < 1.25) {
        // 0.00 - 1.25s: Smooth 2-stride walk from STUDIO door (x=135) to deck spot (x=466) wearing headphones
        const p = elapsed / 1.25;
        const x = lerp(135, 466, p);
        const pose = makeWalkPose(x, elapsed / 0.65, 1);
        applySceneFrame(pose, {
          headphonesLocation: 'head',
          vinylState: { mode: 'hidden' },
          tonearmDown: 0,
        });
      } else if (elapsed < 1.75) {
        // 1.25 - 1.75s: Sink into athletic squat; back arm lifts headphones off cap, front arm brings out vinyl (f_006-f_008)
        const p = (elapsed - 1.25) / 0.5;
        const startStand = makeWalkPose(466, 1.25 / 0.65, 1);
        const pose = lerpPose(startStand, CROUCH_HEAD_OFF_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: p < 0.7 ? 'head' : 'back-hand',
          vinylState: p < 0.25 ? { mode: 'hidden' } : { mode: 'front-hand' },
          tonearmDown: 0,
        });
      } else if (elapsed < 2.3) {
        // 1.75 - 2.30s: Back arm reaches behind to place headphones onto shelf top; front arm extends vinyl to platter (f_010-f_012)
        const p = (elapsed - 1.75) / 0.55;
        const pose = lerpPose(CROUCH_HEAD_OFF_POSE, CROUCH_SHELF_DROP_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: p < 0.88 ? 'back-hand' : 'shelf',
          vinylState: { mode: 'front-hand' },
          tonearmDown: 0,
        });
      } else if (elapsed < 2.8) {
        // 2.30 - 2.80s: Vinyl lays flat in perspective onto silver platter + white tonearm lowers horizontally (f_012-f_013)
        const p = (elapsed - 2.3) / 0.5;
        const pose = lerpPose(CROUCH_SHELF_DROP_POSE, CROUCH_VINYL_PLACE_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: p < 0.72 ? { mode: 'morphing', progress: p / 0.72 } : { mode: 'on-platter' },
          tonearmDown: p < 0.5 ? 0 : (p - 0.5) / 0.5,
        });
      } else if (elapsed < 3.35) {
        // 2.80 - 3.35s: Smoothly straighten knees into calm upright chill stance beside spinning vinyl (f_014 -> f_038)
        const p = (elapsed - 2.8) / 0.55;
        const pose = lerpPose(CROUCH_VINYL_PLACE_POSE, CHILL_POSE, p);
        applySceneFrame(pose, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: isPlayingRef.current ? 1 : 0,
        });
      } else {
        locationRef.current = 'deck';
        applySceneFrame(CHILL_POSE, {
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
   * Shelf Pick Choreography: whether standing at the deck OR sitting in the right lounge chair
   * (including when a song finishes and auto-advances to next!), Kerls walks to the shelf,
   * pulls the new vinyl from the exact tier, crouches to swap & drop the needle, and chills.
   */
  const playShelfSwapSequence = useCallback(
    (isTopShelf: boolean) => {
      stopAnimation();
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        locationRef.current = 'deck';
        applySceneFrame(CHILL_POSE, {
          headphonesLocation: 'shelf',
          vinylState: { mode: 'on-platter' },
          tonearmDown: 1,
        });
        return;
      }

      const originPose = { ...currentPoseRef.current };
      const fromFarRight = originPose.charX > 520;
      const walkBackStandDur = fromFarRight ? 0.35 : 0;
      const walkBackDur = fromFarRight
        ? Math.max(0.65, ((originPose.charX - 458) / 376) * 1.2)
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

      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = (now - start) / 1000;

        if (fromFarRight && elapsed < walkBackStandDur) {
          // Smoothly stand up from lounge chair first
          const pose = lerpPose(originPose, standBeforeWalk, elapsed / walkBackStandDur);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else if (fromFarRight && elapsed < prefixDur) {
          // Walk left past the turntable back to the vinyl cabinet shelf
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
          // Lift tonearm & reach into the exact Singles or Album shelf tier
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
          // Pull record from shelf, turn right & sink into athletic crouch facing turntable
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
          // Lay vinyl flat into platter perspective + drop tonearm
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
        } else if (elapsed < prefixDur + 1.95) {
          // Stand smoothly back into calm chill posture at deck
          const p = (elapsed - (prefixDur + 1.42)) / 0.53;
          const pose = lerpPose(CROUCH_VINYL_PLACE_POSE, CHILL_POSE, p);
          applySceneFrame(pose, {
            headphonesLocation: 'shelf',
            vinylState: { mode: 'on-platter' },
            tonearmDown: 1,
          });
        } else {
          locationRef.current = 'deck';
          applySceneFrame(CHILL_POSE, {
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

  // Helper to render readable, titled vinyl jacket spines inside the 2-tier cabinet
  const renderSvgShelfRow = (
    tracks: Track[],
    startX: number,
    spineW: number,
    gap: number,
    rowBottomY: number,
    spineH: number,
    fontSize: number
  ) => {
    return tracks.map((track, index) => {
      const x = startX + index * (spineW + gap);
      const topY = rowBottomY - spineH;
      const isActive = track.id === currentTrack.id;
      const isHovered = hoveredTrack?.id === track.id;
      const col = SPINE_COLORS[track.id] ?? '#3D7EFF';
      const liftY = isHovered ? -8 : isActive ? -4 : 0;
      const centerX = x + spineW / 2;
      const textCenterY = topY + spineH / 2 + (isActive ? 4 : 2);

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
          {/* Hit area covering lifted travel */}
          <rect
            x={x - gap / 2}
            y={topY - 10}
            width={spineW + gap}
            height={spineH + 12}
            fill="transparent"
          />
          <g
            style={{
              transform: `translateY(${liftY}px)`,
              transition: 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Vinyl Jacket Spine Body */}
            <rect
              x={x}
              y={topY}
              width={spineW}
              height={spineH}
              rx={1.4}
              fill={isActive ? '#172954' : isHovered ? '#132246' : '#0C152C'}
              stroke={isActive || isHovered ? col : 'rgba(151,174,214,0.22)'}
              strokeWidth={isActive ? 1.2 : 0.75}
            />
            {/* Top Pressing Color Band */}
            <rect x={x + 0.8} y={topY + 0.8} width={spineW - 1.6} height={3.4} rx={0.8} fill={col} />

            {/* Music Note Symbol on Active Spine */}
            {isActive && (
              <text
                x={centerX}
                y={topY + 11.5}
                textAnchor="middle"
                fill="#F3F5F7"
                fontSize="7.5"
                fontWeight="700"
              >
                ♪
              </text>
            )}

            {/* Vertical Printed Song Title Along Spine */}
            <text
              x={centerX}
              y={textCenterY}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(-90 ${centerX} ${textCenterY})`}
              fill={isActive || isHovered ? '#FFFFFF' : '#C9D7F0'}
              fontSize={fontSize}
              fontFamily="JetBrains Mono, monospace"
              fontWeight="600"
              letterSpacing="0.3"
            >
              {track.title.toUpperCase()}
            </text>
          </g>
        </g>
      );
    });
  };

  return (
    <section
      id="discography"
      className="relative mx-auto w-full max-w-7xl border-b border-white/10 px-6 py-24 lg:px-10"
    >
      {/* Clean Singles / Album Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-8 md:flex-row md:items-end">
        <h2 className="font-serif text-4xl leading-none font-normal tracking-tight text-[#F3F5F7] sm:text-6xl">
          {activeSide === 'A' ? (
            <>Singles</>
          ) : (
            <>
              Album — <span className="italic">Unrequited Love</span>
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
              Singles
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
              Album
            </button>
          </div>

          <button
            type="button"
            onClick={() => onFlipSide(activeSide === 'A' ? 'B' : 'A')}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 font-mono text-[11px] tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:border-[#C83E4D]/70 hover:bg-[#C83E4D]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#E86D7A]" />
            {activeSide === 'A' ? 'Play Album' : 'Play Singles'}
          </button>
        </div>
      </div>

      {/* Unified Side-Elevation Studio Room Stage */}
      <div className="relative mt-12 overflow-hidden rounded-[28px] border border-white/12 bg-[#040918] shadow-[0_36px_90px_rgba(2,6,18,0.88)]">
        {/* Top Frosted Narrative Card + 33 RPM Status */}
        <div className="pointer-events-none relative z-20 flex items-start justify-between gap-4 px-5 pt-5 sm:absolute sm:inset-x-7 sm:top-6 sm:px-0 sm:pt-0">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/12 bg-[#060E20]/85 px-5 py-3.5 backdrop-blur-md shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#97AED6] uppercase">
                {currentTrack.project === 'Singles'
                  ? 'Singles'
                  : `Unrequited Love · Track ${currentTrack.trackNumber}`}
              </p>
              {currentTrack.videoPreviewSrc && (
                <button
                  type="button"
                  onClick={() => onWatchVideo(currentTrack)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#3D7EFF]/45 bg-[#3D7EFF]/12 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.14em] text-[#F3F5F7] uppercase transition-colors hover:bg-[#3D7EFF]/25"
                >
                  <Film className="h-3 w-3 text-[#3D7EFF]" />
                  Visual Loop
                </button>
              )}
            </div>
            <h3 className="mt-1 font-serif text-2xl sm:text-3xl leading-none font-normal text-[#F3F5F7]">
              {currentTrack.title}
            </h3>
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#D7E0F0]/75">
              {currentTrack.note}
            </p>
          </div>

          <span className="hidden sm:inline-block rounded-full border border-white/10 bg-[#060E20]/75 px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-[#97AED6]/85 uppercase backdrop-blur-sm">
            {isPlaying ? '33⅓ RPM' : 'Standby'}
          </span>
        </div>

        {/* Unified 960x400 Vector Room Canvas (guarantees 1:1 perspective & contact geometry at all viewport widths) */}
        <div className="relative w-full overflow-hidden pt-2 sm:pt-6">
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
                <rect x="196" y="106" width="126" height="128" />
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

            {/* 2. Night Window with Moon & Animated Equalizer Silhouettes */}
            <g aria-hidden="true">
              <rect
                x="192"
                y="102"
                width="134"
                height="136"
                fill="#040814"
                stroke="#0B152C"
                strokeWidth="4"
              />
              <g clipPath="url(#window-clip)">
                <circle cx="288" cy="130" r="10.5" fill="#EAEFF6" opacity="0.88" />
                {WINDOW_EQ_BARS.map((bar, idx) => (
                  <rect
                    key={idx}
                    x={bar.x}
                    y={234 - bar.maxH}
                    width="11"
                    height={bar.maxH}
                    fill={bar.color}
                    data-playing={isPlaying ? 'true' : 'false'}
                    className="kerls-window-eq-bar"
                    style={
                      {
                        transform: isPlaying ? undefined : 'scaleY(0.25)',
                        transformBox: 'fill-box',
                        '--eq-dur': bar.dur,
                        '--eq-delay': bar.delay,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </g>
              {/* Window Mullion Bars */}
              <rect x="257" y="104" width="4" height="132" fill="#081022" />
              <line x1="194" y1="236" x2="324" y2="236" stroke="#030712" strokeWidth="3" />
            </g>

            {/* 3. Three Taped Studio Wall Cover Posters (Kerls Artwork) */}
            <g aria-hidden="true">
              <g transform="rotate(-1.4 684 118)">
                <rect x="644" y="70" width="80" height="96" rx="2" fill="#040813" opacity="0.65" transform="translate(2 5)" />
                <rect x="644" y="70" width="80" height="96" rx="2" fill="#0A142B" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
                <image
                  href="/images/album-art.webp"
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
                  href="/images/promo-01.webp"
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
                  href="/images/promo-03.webp"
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

            {/* 5. Hoverable 2-Tier Vinyl Record Shelf Cabinet (x = 298..444, y = 216..350) */}
            <g>
              {/* Floating Track Preview Pill right above Shelf (Music Note icon instead of circle) */}
              <g transform="translate(371, 176)">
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
                      : (SPINE_COLORS[inspectedTrack.id] ?? '#3D7EFF')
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
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  letterSpacing="0.8"
                >
                  {inspectedTrack.title.toUpperCase()}
                </text>
              </g>

              {/* Cabinet Outer Frame */}
              <rect
                x="298"
                y="216"
                width="146"
                height="134"
                rx="2"
                fill="#070C18"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1.2"
              />

              {/* Top Tier Compartment (Singles — Clearly Titled Jackets) */}
              <rect x="303" y="221" width="136" height="58" fill="#03060E" />
              {/* Subtle Tier Divider Tab */}
              <g aria-hidden="true">
                <rect x="306" y="227" width="12" height="51" rx="1" fill="#091226" />
                <text
                  x="312"
                  y="252.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  transform="rotate(-90 312 252.5)"
                  fill="#7F95BE"
                  fontSize="5.4"
                  fontFamily="JetBrains Mono, monospace"
                  letterSpacing="1"
                >
                  SINGLES
                </text>
              </g>
              {renderSvgShelfRow(SINGLES_TRACKS, 323, 24, 5, 278, 54, 6.4)}
              {/* Angled Collector Sleeve Bookend on Right of Top Shelf */}
              <g aria-hidden="true" opacity="0.45">
                <polygon points="409,278 418,278 429,232 420,232" fill="#182749" />
                <rect x="431" y="238" width="5" height="40" rx="1" fill="#111C36" />
              </g>

              {/* Middle Divider Shelf */}
              <rect x="299" y="279" width="144" height="6" fill="#0E1830" />

              {/* Bottom Tier Compartment (All 8 Unrequited Love Album Jackets with Printed Titles) */}
              <rect x="303" y="285" width="136" height="60" fill="#03060E" />
              {renderSvgShelfRow(UNREQUITED_LOVE_TRACKS, 305.5, 14.8, 1.7, 344, 55, 5.5)}

              {/* Studio Headphones Resting on Top of Vinyl Shelf */}
              <g ref={headPhonesOnShelfRef} transform="translate(384, 196)" opacity="0">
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
                          href={currentTrack.previewImageSrc || '/images/album-art.webp'}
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

            {/* 6B. Right Studio Listening Lounge Chair (interactive + target for random sit action) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="Studio listening chair — click to have Kerls sit or return to turntable"
              onClick={() =>
                playIdleActionSequence(
                  locationRef.current === 'chair' ? 'return-deck' : 'sit-chair'
                )
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  playIdleActionSequence(
                    locationRef.current === 'chair' ? 'return-deck' : 'sit-chair'
                  );
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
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

        {/* Clean Bottom Transport & Track Selection Console Strip */}
        <div className="relative z-20 flex flex-col gap-5 border-t border-white/10 bg-[#060E20]/95 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 p-1">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous track"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#97AED6] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#3D7EFF]"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause vinyl' : 'Play vinyl'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C83E4D] text-white transition-colors hover:bg-[#d84c5b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C83E4D]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                aria-label="Next track"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#97AED6] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#3D7EFF]"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <span className="hidden xl:inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#97AED6]/70 uppercase">
              <Disc3 className="h-3.5 w-3.5 text-[#3D7EFF]" />
              Hover shelf spines or pick below
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {visibleTracks.map((track) => {
              const isActive = track.id === currentTrack.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handlePickTrack(track)}
                  onMouseEnter={() => setHoveredTrack(track)}
                  onMouseLeave={() => setHoveredTrack(null)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors ${
                    isActive
                      ? 'border-white/30 bg-white/12 text-[#F3F5F7]'
                      : 'border-white/10 bg-[#040916]/60 text-[#97AED6] hover:border-white/25 hover:text-[#F3F5F7]'
                  }`}
                >
                  {isActive && (
                    <span aria-hidden="true" className="text-xs leading-none text-[#E86D7A]">
                      ♪
                    </span>
                  )}
                  {track.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
