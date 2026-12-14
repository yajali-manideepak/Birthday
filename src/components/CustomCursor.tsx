import React, { useEffect, useState, useRef } from 'react';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

interface FloatingGlyph {
  id: number;
  x: number;
  y: number;
  vx: number;
  opacity: number;
  rise: number;
  glyph: string;
}

interface BoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

type BuddyInputMode = 'idle' | 'username' | 'password';
type IdleActivity = 'wander' | 'eating' | 'sleeping' | 'drinking' | 'sitting' | 'admiring' | 'guiding';

interface BuddyState {
  x: number;
  y: number;
  tilt: number;
  facing: 1 | -1;
  hopY: number;
  stretchY: number;
  stretchX: number;
  shadowScale: number;
  coverProgress: number;
  peekProgress: number;
  kbProgress: number;
  leftArmY: number;
  rightArmY: number;
  activeKeyIdx: number;
  handPressOffset: number;
  activity: IdleActivity;
  actionBlend: number;
  blinkAmount: number;
  dizzyLoadingAmount: number;
  angryStage: 'none' | 'mad' | 'pout' | 'cooling';
  actionPhase: number;
  moving: boolean;
  dragging: boolean;
}

const PASSWORD_LINES = ['🙈 No peeking!', '🤫 Shhh, secret!', '🙅‍♀️ Eyes closed!'];
const TYPING_GLYPHS = ['✦', '•', '✨', '♥'];

const EATING_LINES = [
  '🧁 Mmm, birthday cupcake!',
  '🍰 Sweetest treat ever!',
  '🍓 Want a bite? Yum!',
];

const SLEEPING_LINES = [
  '😴 Just a tiny nap...',
  '💤 Dreaming of sparkles...',
  '🌙 Wake me for the cake!',
];

const DRINKING_LINES = [
  '💧 Water break! Stay hydrated!',
  '🥤 *Sip sip* So refreshing!',
  '💦 Fresh & glowing!',
];

const SITTING_LINES = [
  '🪑 Comfiest chair on the site!',
  '✨ Chilling right here~',
  '💛 Drag me or click anywhere!',
];

const CLICK_ARRIVE_LINES = [
  '✨ Came right here!',
  '💛 Present ma’am!',
  '🌟 Ooh, look at this!',
];

const DIZZY_SPIN_DRAG_LINES = [
  '😵‍💫 Stop spinning me!!',
  '😤 Hey!! Don’t shake me like that!',
];

const ANGRY_MAD_LINES = [
  '😤 Hmph!! I’m mad at you now!',
  '💢 Why did you spin me so much?!',
  '😠 Don’t even talk to me right now!',
];

const ANGRY_POUT_LINES = [
  '🙄 Hmph... say sorry first!',
  '😤 Fine, stay over there then!',
];

const ANGRY_COOL_LINES = [
  '🥺 ...okay fine, I forgive you 💛',
  '✨ Cool now—just don’t spin me again! 😊',
];

const CALENDAR_GUIDE_LINES = [
  '📅 Click Date 30! Open it ✨',
  '🎁 Psst... tap 30 to reveal the surprise!',
  '🎂 Touch December 30, Stella!',
];

const CAKE_GUIDE_LINES = [
  '🎂 Click & open the 3D Celebration Hall!',
  '🕯️ Go make a birthday wish inside!',
];

const VIDEO_GUIDE_LINES = [
  '🎬 Click to watch this memory!',
  '✨ Tap this video to open it!',
];

const STELLA_PHOTO_COMPLIMENTS = [
  '😍 Wait—look how pretty you look, Stella!',
  '🤩 That radiant smile steals the whole screen!',
  '✨ Pure golden elegance! You’re glowing!',
  '💖 Literally flawless! Love this photo of you!',
  '🌟 Nobody shines brighter than you right here!',
  '🫶 So graceful & unforgettable, Stella!',
];

const CAR_ADMIRE_LINES = [
  '🤩 Classic vintage queen vibes, Stella!',
  '😍 Timeless black & white elegance—wow!',
  '✨ Straight out of a movie, look at you!',
];

const MEHANDI_ADMIRE_LINES = [
  '😍 Look how graceful your hands look!',
  '✨ Intricate artistry—simply gorgeous!',
];

const PARTY_ADMIRE_LINES = [
  '🎉 Sparkling fairy lights & your bright smile!',
  '😍 What a magical glow, Stella!',
];

// Keep character & her floating speech bubble safely inside viewport borders
function getSafeBounds() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const minX = Math.min(115, Math.max(20, Math.floor(vw * 0.14)));
  const maxX = Math.max(minX + 10, vw - minX - 78);
  const minY = 86;
  const maxY = Math.max(minY + 10, vh - 165);
  return { minX, maxX, minY, maxY, vw, vh };
}

function clampToSafe(x: number, y: number) {
  const { minX, maxX, minY, maxY } = getSafeBounds();
  return {
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  };
}

// Gather visible photos, videos, modals, forms & text blocks so Stella sits BESIDE them, never ON TOP
function getProtectedRects(): BoxRect[] {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rects: BoxRect[] = [];

  const nodes = document.querySelectorAll(
    'img:not([data-stella-buddy-img]), video, iframe, form, [data-calendar-card], [data-calendar-wish], .glass-luxury, .glass-card, [role="dialog"] > div, h1, h2, h3, p'
  );

  nodes.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 18) return;
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) return;
    if (r.width > vw * 0.92 && r.height > vh * 0.88) return;

    rects.push({
      left: r.left - 12,
      top: r.top - 12,
      right: r.right + 12,
      bottom: r.bottom + 12,
    });
  });

  return rects;
}

// Smaller tight hit-check specifically for text/dates/buttons under mini Stella (Projector mode)
function isOverReadableContent(x: number, y: number): boolean {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bLeft = x;
  const bRight = x + 78;
  const bTop = y - 16;
  const bBottom = y + 132;

  const nodes = document.querySelectorAll(
    '[data-calendar-wish], [data-calendar-card], .glass-luxury, .glass-card, p, h1, h2, h3, h4, button, a'
  );

  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (el.closest('[data-stella-buddy-root="true"]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 12 || r.height < 10) continue;
    if (r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw) continue;
    if (r.width > vw * 0.92 && r.height > vh * 0.88) continue;

    const ix = Math.max(0, Math.min(bRight, r.right) - Math.max(bLeft, r.left));
    const iy = Math.max(0, Math.min(bBottom, r.bottom) - Math.max(bTop, r.top));
    if (ix * iy > 140) {
      return true;
    }
  }
  return false;
}

function overlapAreaWithRects(x: number, y: number, rects: BoxRect[]): number {
  // Include buddy footprint + speech bubble clearance above head
  const bLeft = x - 18;
  const bRight = x + 96;
  const bTop = y - 42;
  const bBottom = y + 148;

  let total = 0;
  for (const r of rects) {
    const ix = Math.max(0, Math.min(bRight, r.right) - Math.max(bLeft, r.left));
    const iy = Math.max(0, Math.min(bBottom, r.bottom) - Math.max(bTop, r.top));
    total += ix * iy;
  }
  return total;
}

// Find an open spot away from screen borders, photos, videos & text
function findCleanSpot(rects: BoxRect[], nearY?: number): { x: number; y: number } {
  const { minX, maxX, minY, maxY, vw, vh } = getSafeBounds();
  const candidates: { x: number; y: number }[] = [];

  // Open side gutters first (left/right edges just inside safe margin)
  const sampleYs = nearY
    ? [nearY, Math.max(minY, nearY - 90), Math.min(maxY, nearY + 90), minY + 40, maxY - 40]
    : [
        minY + 30,
        Math.round(vh * 0.3),
        Math.round(vh * 0.52),
        Math.round(vh * 0.72),
        maxY - 20,
      ];

  for (const sy of sampleYs) {
    candidates.push({ x: minX + 8, y: sy });
    candidates.push({ x: maxX - 8, y: sy });
    candidates.push({ x: Math.round(minX + vw * 0.06), y: sy });
    candidates.push({ x: Math.round(maxX - vw * 0.06), y: sy });
  }

  // Plus random open points across viewport
  for (let i = 0; i < 20; i++) {
    candidates.push({
      x: minX + Math.random() * Math.max(10, maxX - minX),
      y: minY + Math.random() * Math.max(10, maxY - minY),
    });
  }

  let best = clampToSafe(candidates[0].x, candidates[0].y);
  let bestScore = Infinity;

  for (const c of candidates) {
    const clamped = clampToSafe(c.x, c.y);
    const score = overlapAreaWithRects(clamped.x, clamped.y, rects);
    if (score === 0) {
      return clamped;
    }
    if (score < bestScore) {
      bestScore = score;
      best = clamped;
    }
  }

  return best;
}

// Place Stella neatly BESIDE a photo/element rather than ON TOP of it
function placeBesideTarget(targetRect: DOMRect, rects: BoxRect[]): { x: number; y: number } {
  const { minX, maxX, minY, maxY } = getSafeBounds();
  const midY = Math.min(maxY, Math.max(minY, targetRect.top + targetRect.height * 0.4));

  const trySpots = [
    { x: targetRect.right + 18, y: midY },
    { x: targetRect.left - 98, y: midY },
    { x: targetRect.right + 18, y: Math.max(minY, targetRect.top - 10) },
    { x: targetRect.left - 98, y: Math.max(minY, targetRect.top - 10) },
  ];

  let best = findCleanSpot(rects, midY);
  let bestScore = overlapAreaWithRects(best.x, best.y, rects);

  for (const s of trySpots) {
    if (s.x < minX || s.x > maxX) continue;
    const clamped = clampToSafe(s.x, s.y);
    const score = overlapAreaWithRects(clamped.x, clamped.y, rects);
    if (score < bestScore) {
      bestScore = score;
      best = clamped;
    }
  }

  return best;
}

function findPhotoElement(target: HTMLElement | null): HTMLImageElement | null {
  if (!target) return null;
  if (target.closest('[data-stella-buddy-root="true"]')) return null;

  if (target.tagName === 'IMG') {
    return target as HTMLImageElement;
  }

  const parent = target.parentElement;
  if (parent) {
    const siblingImg = parent.querySelector(
      ':scope > img:not([data-stella-buddy-img])'
    ) as HTMLImageElement | null;
    if (siblingImg) return siblingImg;
  }

  return null;
}

function pickStellaAdmireSpeech(img: HTMLImageElement, count: number): string {
  const hint = `${img.src} ${img.alt}`.toLowerCase();
  if (hint.includes('car')) {
    return CAR_ADMIRE_LINES[count % CAR_ADMIRE_LINES.length];
  }
  if (hint.includes('mehandi')) {
    return MEHANDI_ADMIRE_LINES[count % MEHANDI_ADMIRE_LINES.length];
  }
  if (hint.includes('party')) {
    return PARTY_ADMIRE_LINES[count % PARTY_ADMIRE_LINES.length];
  }
  return STELLA_PHOTO_COMPLIMENTS[count % STELLA_PHOTO_COMPLIMENTS.length];
}

const ROAM_ACTIVITIES: IdleActivity[] = ['eating', 'sitting', 'drinking', 'sleeping'];

export const CustomCursor: React.FC = () => {
  const [buddy, setBuddy] = useState<BuddyState>({
    x: 80,
    y: 120,
    tilt: 0,
    facing: 1,
    hopY: 0,
    stretchY: 1,
    stretchX: 1,
    shadowScale: 1,
    coverProgress: 0,
    peekProgress: 0,
    kbProgress: 0,
    leftArmY: 0,
    rightArmY: 0,
    activeKeyIdx: 0,
    handPressOffset: 0,
    activity: 'wander',
    actionBlend: 0,
    blinkAmount: 0,
    dizzyLoadingAmount: 0,
    angryStage: 'none',
    actionPhase: 0,
    moving: false,
    dragging: false,
  });

  const [inputMode, setInputMode] = useState<BuddyInputMode>('idle');
  const [isPeeking, setIsPeeking] = useState<boolean>(false);
  const [oopsActive, setOopsActive] = useState<boolean>(false);
  const [pwCaptionIdx, setPwCaptionIdx] = useState<number>(0);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [isImpressed, setIsImpressed] = useState<boolean>(false);
  const [isDraggingUI, setIsDraggingUI] = useState<boolean>(false);
  const [isOverText, setIsOverText] = useState<boolean>(false);

  const [isHovered, setIsHovered] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [trail, setTrail] = useState<Particle[]>([]);
  const [glyphs, setGlyphs] = useState<FloatingGlyph[]>([]);

  const targetRef = useRef({ x: -100, y: -100 });
  const currentTrailingRef = useRef({ x: -100, y: -100 });
  const cursorDotRef = useRef<HTMLDivElement | null>(null);
  const cursorRingRef = useRef<HTMLDivElement | null>(null);
  const buddyRootRef = useRef<HTMLDivElement | null>(null);
  const hoveredStateRef = useRef<boolean>(false);
  const buddyCurrentRef = useRef({
    x: 130,
    y: 140,
    goalX: 130,
    goalY: 140,
    facing: 1 as 1 | -1,
    isDragging: false,
    dragOffsetX: 38,
    dragOffsetY: 56,
    dragVx: 0,
    dragSegDx: 0,
    dragSegDy: 0,
    dragWindingRad: 0,
    dragPeakWindingRad: 0,
    lastDragClientX: 0,
    lastDragClientY: 0,
    dragSpinAngle: 0,
    dragSpinWarned: false,
    dizzyLoadingUntil: 0,
    angryStartAt: 0,
    angryUntil: 0,
    angryLastStage: 'none' as 'none' | 'mad' | 'pout' | 'cooling',
    clickJumpUntil: 0,
    clickHoldUntil: 0,
    nextActionAt: 0,
    lastOverlapCheckAt: 0,
    lastPhotoScanAt: 0,
    lastBuddySyncAt: 0,
    lastTrailAt: 0,
    activity: 'wander' as IdleActivity,
    lastKeystrokeAt: 0,
    lastGlyphAt: 0,
    tapCount: 0,
    photoCounter: 0,
    cycleCounter: 0,
    guideCounter: 0,
    dragCounter: 0,
    lastHoverGuideAt: 0,
    seenImgSrcs: new Set<string>(),
    activePhotoEl: null as HTMLImageElement | null,
    impressedUntil: 0,
    speechUntil: 0,
    mode: 'idle' as BuddyInputMode,
    peeking: false,
    oopsUntil: 0,
    coverProgress: 0,
    peekProgress: 0,
    kbProgress: 0,
    leftArmY: 0,
    rightArmY: 0,
    smoothHopY: 0,
    smoothTilt: 0,
    smoothStretchX: 1,
    smoothStretchY: 1,
    actionBlend: 0,
  });
  const requestRef = useRef<number | null>(null);

  const handleBuddyMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const ref = buddyCurrentRef.current;

    ref.isDragging = true;
    ref.dragOffsetX = e.clientX - ref.x;
    ref.dragOffsetY = e.clientY - ref.y;
    ref.lastDragClientX = e.clientX;
    ref.lastDragClientY = e.clientY;
    ref.dragVx = 0;
    ref.dragSegDx = 0;
    ref.dragSegDy = 0;
    ref.dragWindingRad = 0;
    ref.dragPeakWindingRad = 0;
    ref.dragSpinAngle = 0;
    ref.dragSpinWarned = false;
    ref.dizzyLoadingUntil = 0;

    ref.activity = 'wander';
    ref.impressedUntil = 0;
    ref.clickHoldUntil = 0;
    ref.angryUntil = 0;
    ref.angryLastStage = 'none';
    ref.activePhotoEl = null;
    ref.mode = 'idle';
    setInputMode('idle');
    setIsImpressed(false);
    setIsDraggingUI(true);
    setSpeechBubble(null);
    ref.speechUntil = 0;

    ref.dragCounter += 1;
  };

  useEffect(() => {
    const isPointerFine =
      window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(any-pointer: fine)').matches;
    if (!isPointerFine) return;

    setIsVisible(true);
    const initialRects = getProtectedRects();
    const cleanStart = findCleanSpot(initialRects);
    buddyCurrentRef.current.x = cleanStart.x;
    buddyCurrentRef.current.y = cleanStart.y;
    buddyCurrentRef.current.goalX = cleanStart.x;
    buddyCurrentRef.current.goalY = cleanStart.y;
    buddyCurrentRef.current.nextActionAt = performance.now() + 1800;

    let particleId = 0;

    const triggerPhotoAdmire = (img: HTMLImageElement, now: number, moveBeside: boolean) => {
      const ref = buddyCurrentRef.current;
      if (ref.isDragging || now < ref.angryUntil) return;

      ref.activePhotoEl = img;
      ref.activity = 'admiring';
      ref.impressedUntil = now + 3400;
      ref.nextActionAt = now + 3600;
      setIsImpressed(true);

      const rect = img.getBoundingClientRect();
      if (moveBeside) {
        const rects = getProtectedRects();
        const spot = placeBesideTarget(rect, rects);
        ref.goalX = spot.x;
        ref.goalY = spot.y;
      }

      ref.photoCounter += 1;
      ref.speechUntil = now + 3200;
      setSpeechBubble(pickStellaAdmireSpeech(img, ref.photoCounter));

      const photoCenterX = rect.left + rect.width / 2;
      ref.facing = photoCenterX > ref.goalX + 36 ? -1 : 1;

      setGlyphs((prev) => [
        ...prev.slice(-5),
        {
          id: now + Math.random(),
          x: ref.x + 28,
          y: ref.y - 6,
          vx: -0.3,
          opacity: 1,
          rise: 0,
          glyph: '😍',
        },
        {
          id: now + Math.random() + 1,
          x: ref.x + 52,
          y: ref.y - 2,
          vx: 0.35,
          opacity: 1,
          rise: 0,
          glyph: '💖',
        },
      ]);
    };

    const onCursorState = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      const ref = buddyCurrentRef.current;
      if (detail.mode) {
        ref.mode = detail.mode;
        setInputMode(detail.mode);

        if (detail.mode !== 'idle') {
          ref.isDragging = false;
          ref.angryUntil = 0;
          ref.dizzyLoadingUntil = 0;
          ref.dragSpinAngle = 0;
          setIsDraggingUI(false);
          setIsVisible(true);
          setIsImpressed(false);
          setSpeechBubble(null);
          ref.activity = 'wander';
          if (detail.rect) {
            const safe = clampToSafe(detail.rect.right + 16, detail.rect.top - 16);
            ref.goalX = safe.x;
            ref.goalY = safe.y;
          }
        } else {
          ref.nextActionAt = performance.now() + 1200;
        }
      }
      if (typeof detail.peeking === 'boolean') {
        ref.peeking = detail.peeking;
        setIsPeeking(detail.peeking);
      }
      if (typeof detail.oopsUntil === 'number') {
        ref.oopsUntil = detail.oopsUntil;
        setOopsActive(true);
      }
      if (typeof detail.keystroke === 'number') {
        ref.lastKeystrokeAt = detail.keystroke;
        ref.tapCount += 1;

        if (ref.mode === 'password') {
          setPwCaptionIdx(Math.floor(ref.tapCount / 3) % PASSWORD_LINES.length);
          if (ref.tapCount % 2 === 0) {
            setGlyphs((prev) => [
              ...prev.slice(-4),
              {
                id: detail.keystroke + Math.random(),
                x: ref.x + (ref.tapCount % 4 === 0 ? 12 : 62),
                y: ref.y + 18,
                vx: (Math.random() - 0.5) * 0.7,
                opacity: 1,
                rise: 0,
                glyph: ref.peeking ? '🫣' : '🔒',
              },
            ]);
          }
        }

        if (ref.mode === 'username') {
          const isLeft = ref.tapCount % 2 === 0;
          setGlyphs((prev) => [
            ...prev.slice(-5),
            {
              id: detail.keystroke + Math.random(),
              x: ref.x + (isLeft ? 22 : 52),
              y: ref.y + 68,
              vx: isLeft ? -0.45 : 0.45,
              opacity: 1,
              rise: 0,
              glyph: TYPING_GLYPHS[ref.tapCount % TYPING_GLYPHS.length],
            },
          ]);
        }
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const now = performance.now();
      const ref = buddyCurrentRef.current;
      setIsVisible((prev) => (prev ? prev : true));
      targetRef.current = { x: e.clientX, y: e.clientY };
      if (cursorDotRef.current) {
        cursorDotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
        cursorDotRef.current.style.opacity = '1';
      }

      if (ref.isDragging) {
        const { minX, maxX, minY, maxY } = getSafeBounds();
        const nextX = Math.min(maxX, Math.max(minX, e.clientX - ref.dragOffsetX));
        const nextY = Math.min(maxY, Math.max(minY, e.clientY - ref.dragOffsetY));
        const stepDx = e.clientX - ref.lastDragClientX;
        const stepDy = e.clientY - ref.lastDragClientY;
        const stepDist = Math.hypot(stepDx, stepDy);

        if (stepDist >= 6) {
          if (ref.dragSegDx !== 0 || ref.dragSegDy !== 0) {
            const cross = ref.dragSegDx * stepDy - ref.dragSegDy * stepDx;
            const dot = ref.dragSegDx * stepDx + ref.dragSegDy * stepDy;
            const dTheta = Math.atan2(cross, dot);

            if (Math.abs(dTheta) < 0.08) {
              ref.dragWindingRad *= 0.9;
            } else {
              ref.dragWindingRad += dTheta;
            }

            const absWind = Math.abs(ref.dragWindingRad);
            if (absWind > ref.dragPeakWindingRad) {
              ref.dragPeakWindingRad = absWind;
            }

            const SPIN_THRESHOLD = Math.PI * 2.2;
            if (absWind >= SPIN_THRESHOLD) {
              const sign = ref.dragWindingRad >= 0 ? 1 : -1;
              ref.dragSpinAngle = sign * ((absWind - SPIN_THRESHOLD) * (180 / Math.PI)) * 1.4;
            } else {
              ref.dragSpinAngle = 0;
            }

            if (!ref.dragSpinWarned && ref.dragPeakWindingRad >= Math.PI * 2.8) {
              ref.dragSpinWarned = true;
              ref.speechUntil = now + 2200;
              setSpeechBubble(DIZZY_SPIN_DRAG_LINES[ref.dragCounter % DIZZY_SPIN_DRAG_LINES.length]);
            }
          }

          ref.dragSegDx = stepDx;
          ref.dragSegDy = stepDy;
          ref.lastDragClientX = e.clientX;
          ref.lastDragClientY = e.clientY;
        }

        ref.dragVx = stepDx;
        ref.x = nextX;
        ref.y = nextY;
        ref.goalX = nextX;
        ref.goalY = nextY;
        return;
      }

      if (now - ref.lastTrailAt > 32 && Math.random() > 0.35) {
        ref.lastTrailAt = now;
        particleId++;
        setTrail((prev) => [
          ...prev.slice(-10),
          {
            id: particleId,
            x: e.clientX + (Math.random() * 6 - 3),
            y: e.clientY + (Math.random() * 6 - 3),
            size: Math.random() * 3 + 1.5,
            opacity: 0.75,
          },
        ]);
      }

      const target = e.target as HTMLElement | null;
      if (target) {
        const isInteractive = Boolean(
          target.closest('button, a, input, textarea, [role="button"], .cursor-pointer, label')
        );
        if (isInteractive !== hoveredStateRef.current) {
          hoveredStateRef.current = isInteractive;
          setIsHovered(isInteractive);
        }

        if (ref.mode === 'idle' && now >= ref.angryUntil && now - ref.lastHoverGuideAt > 3600) {
          if (target.closest('[data-calendar-day30="true"]')) {
            ref.lastHoverGuideAt = now;
            ref.guideCounter += 1;
            ref.speechUntil = now + 2600;
            setSpeechBubble(CALENDAR_GUIDE_LINES[ref.guideCounter % CALENDAR_GUIDE_LINES.length]);
          } else if (target.closest('#birthday-cake-section a')) {
            ref.lastHoverGuideAt = now;
            ref.guideCounter += 1;
            ref.speechUntil = now + 2600;
            setSpeechBubble(CAKE_GUIDE_LINES[ref.guideCounter % CAKE_GUIDE_LINES.length]);
          } else if (target.closest('.group\\/video')) {
            ref.lastHoverGuideAt = now;
            ref.guideCounter += 1;
            ref.speechUntil = now + 2600;
            setSpeechBubble(VIDEO_GUIDE_LINES[ref.guideCounter % VIDEO_GUIDE_LINES.length]);
          }
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      const now = performance.now();
      const ref = buddyCurrentRef.current;
      const target = e.target as HTMLElement | null;

      if (target?.closest('[data-stella-buddy-root="true"]')) {
        return;
      }

      setIsClicking(true);
      ref.clickJumpUntil = now + 450;

      const rippleId = Date.now();
      setRipples((prev) => [...prev.slice(-3), { id: rippleId, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, 700);

      const isFormInput = Boolean(target?.closest('input, button[aria-label*="password"]'));
      if (isFormInput) {
        ref.angryUntil = 0;
        const formEl = (target?.closest('form') || target) as HTMLElement | null;
        if (formEl) {
          const spot = placeBesideTarget(formEl.getBoundingClientRect(), getProtectedRects());
          ref.goalX = spot.x;
          ref.goalY = spot.y;
        }
        return;
      }

      if (now < ref.angryUntil) {
        ref.speechUntil = now + 1800;
        setSpeechBubble('😤 No! Still mad at you!');
        return;
      }

      ref.clickHoldUntil = now + 3200;
      ref.nextActionAt = now + 3400;

      const photoEl = findPhotoElement(target);
      if (photoEl) {
        // Stand BESIDE the clicked photo rather than sitting ON TOP of it!
        triggerPhotoAdmire(photoEl, now, true);
      } else {
        ref.activity = 'wander';
        ref.impressedUntil = 0;
        setIsImpressed(false);
        const rects = getProtectedRects();
        const rawClick = clampToSafe(e.clientX - 30, e.clientY - 50);

        // If user clicked on a card, calendar date, or text, step neatly beside it so nothing underneath is covered
        if (overlapAreaWithRects(rawClick.x, rawClick.y, rects) > 1200 && target) {
          const block = (target.closest(
            '[data-calendar-card], [data-calendar-wish], .glass-luxury, .glass-card, p, h2, h3'
          ) || target) as HTMLElement;
          const beside = placeBesideTarget(block.getBoundingClientRect(), rects);
          ref.goalX = beside.x;
          ref.goalY = beside.y;
          ref.facing = beside.x > block.getBoundingClientRect().left ? 1 : -1;
        } else {
          ref.goalX = rawClick.x;
          ref.goalY = rawClick.y;
        }

        ref.cycleCounter += 1;
        ref.speechUntil = now + 2200;

        if (target?.closest('[data-calendar-day30="true"]')) {
          setSpeechBubble('🎉 Yay!! Look what popped up! ✨');
        } else if (target?.closest('[data-calendar-card]')) {
          const btnText = target.closest('button')?.textContent?.trim();
          if (btnText?.startsWith('25')) {
            setSpeechBubble('🎄 Merry Christmas, Stella!');
          } else if (btnText?.startsWith('31')) {
            setSpeechBubble('🎆 Happy New Year ahead!');
          } else {
            setSpeechBubble(CLICK_ARRIVE_LINES[ref.cycleCounter % CLICK_ARRIVE_LINES.length]);
          }
        } else {
          setSpeechBubble(CLICK_ARRIVE_LINES[ref.cycleCounter % CLICK_ARRIVE_LINES.length]);
        }

        setGlyphs((prev) => [
          ...prev.slice(-4),
          {
            id: rippleId + Math.random(),
            x: e.clientX,
            y: e.clientY - 12,
            vx: 0,
            opacity: 1,
            rise: 0,
            glyph: '💛',
          },
        ]);
      }
    };

    const onMouseUp = () => {
      const now = performance.now();
      const ref = buddyCurrentRef.current;
      setIsClicking(false);

      if (ref.isDragging) {
        const wasSpunAlot = ref.dragPeakWindingRad >= Math.PI * 2.8;
        ref.isDragging = false;
        ref.dragVx = 0;
        ref.dragSpinAngle = 0;
        ref.dragWindingRad = 0;
        ref.dragPeakWindingRad = 0;
        setIsDraggingUI(false);

        if (wasSpunAlot) {
          ref.angryStartAt = now;
          ref.angryUntil = now + 7200;
          ref.angryLastStage = 'mad';
          ref.dizzyLoadingUntil = now + 3200;
          ref.clickHoldUntil = now + 7400;
          ref.nextActionAt = now + 7600;
          ref.clickJumpUntil = now + 360;
          ref.speechUntil = now + 2800;
          setSpeechBubble(ANGRY_MAD_LINES[ref.dragCounter % ANGRY_MAD_LINES.length]);

          setGlyphs((prev) => [
            ...prev.slice(-4),
            {
              id: now + Math.random(),
              x: ref.x + 14,
              y: ref.y + 12,
              vx: -0.6,
              opacity: 1,
              rise: 0,
              glyph: '😤',
            },
            {
              id: now + Math.random() + 1,
              x: ref.x + 64,
              y: ref.y + 10,
              vx: 0.6,
              opacity: 1,
              rise: 0,
              glyph: '💢',
            },
          ]);
        } else {
          // Gentle drag & drop: stay cleanly inside safe bounds without covering text/photos
          ref.dizzyLoadingUntil = 0;
          ref.clickHoldUntil = now + 2200;
          ref.nextActionAt = now + 2400;
          ref.speechUntil = 0;
          setSpeechBubble(null);
        }
      }
    };

    const onMouseLeave = () => {
      targetRef.current = { x: -100, y: -100 };
      if (cursorDotRef.current) cursorDotRef.current.style.opacity = '0';
      if (cursorRingRef.current) cursorRingRef.current.style.opacity = '0';
    };
    const onMouseEnter = () => setIsVisible(true);

    window.addEventListener('stella:cursor-state', onCursorState);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    document.addEventListener('mouseleave', onMouseLeave);
    document.addEventListener('mouseenter', onMouseEnter);

    const animate = (now: number) => {
      requestRef.current = requestAnimationFrame(animate);
      if (document.hidden) return;
      const ref = buddyCurrentRef.current;

      const ease = 0.22;
      currentTrailingRef.current.x += (targetRef.current.x - currentTrailingRef.current.x) * ease;
      currentTrailingRef.current.y += (targetRef.current.y - currentTrailingRef.current.y) * ease;
      if (cursorRingRef.current && targetRef.current.x >= 0) {
        cursorRingRef.current.style.transform = `translate3d(${currentTrailingRef.current.x}px, ${currentTrailingRef.current.y}px, 0) translate(-50%, -50%)`;
        cursorRingRef.current.style.opacity = '1';
      }

      const mode = ref.mode;

      // Angry Girlfriend progression: mad -> pout -> cooling
      let angryStage: 'none' | 'mad' | 'pout' | 'cooling' = 'none';
      if (!ref.isDragging && now < ref.angryUntil) {
        const elapsedAngry = now - ref.angryStartAt;
        if (elapsedAngry < 2600) {
          angryStage = 'mad';
        } else if (elapsedAngry < 5200) {
          angryStage = 'pout';
        } else {
          angryStage = 'cooling';
        }

        if (angryStage !== ref.angryLastStage) {
          ref.angryLastStage = angryStage;
          ref.speechUntil = now + 2400;
          if (angryStage === 'pout') {
            setSpeechBubble(ANGRY_POUT_LINES[ref.dragCounter % ANGRY_POUT_LINES.length]);
          } else if (angryStage === 'cooling') {
            setSpeechBubble(ANGRY_COOL_LINES[ref.dragCounter % ANGRY_COOL_LINES.length]);
            setGlyphs((prev) => [
              ...prev.slice(-4),
              {
                id: now + Math.random(),
                x: ref.x + 38,
                y: ref.y - 4,
                vx: 0,
                opacity: 1,
                rise: 0,
                glyph: '💛',
              },
            ]);
          }
        }

        if ((angryStage === 'mad' || angryStage === 'pout') && now - ref.lastGlyphAt > 950) {
          ref.lastGlyphAt = now;
          setGlyphs((prev) => [
            ...prev.slice(-4),
            {
              id: now + Math.random(),
              x: ref.x + (angryStage === 'mad' ? 16 : 62),
              y: ref.y + 18,
              vx: angryStage === 'mad' ? -0.45 : 0.45,
              opacity: 0.95,
              rise: 0,
              glyph: angryStage === 'mad' ? '💢' : '💨',
            },
          ]);
        }
      } else if (ref.angryLastStage !== 'none') {
        ref.angryLastStage = 'none';
      }

      // Periodically ensure Stella clears opened content & activates projector transparency over text
      if (now - ref.lastOverlapCheckAt > 450) {
        ref.lastOverlapCheckAt = now;
        setIsOverText(!ref.isDragging && mode === 'idle' && isOverReadableContent(ref.x, ref.y));

        if (
          !ref.isDragging &&
          angryStage === 'none' &&
          mode === 'idle' &&
          now > ref.clickHoldUntil
        ) {
          const rects = getProtectedRects();
          if (overlapAreaWithRects(ref.goalX, ref.goalY, rects) > 1200) {
            const clean = findCleanSpot(rects, ref.goalY);
            ref.goalX = clean.x;
            ref.goalY = clean.y;
          }
        }
      }

      // Auto-admire newly opened photos (throttled DOM scan so scroll stays smooth)
      if (
        !ref.isDragging &&
        angryStage === 'none' &&
        mode === 'idle' &&
        now > ref.impressedUntil &&
        now > ref.clickHoldUntil &&
        now - ref.lastPhotoScanAt > 750
      ) {
        ref.lastPhotoScanAt = now;
        const visibleImgs = Array.from(
          document.querySelectorAll('img:not([data-stella-buddy-img])')
        ).filter((el) => {
          const r = el.getBoundingClientRect();
          const inFormSplit = Boolean(el.closest('section[data-login-gate="true"]'));
          return (
            !inFormSplit &&
            r.width > 80 &&
            r.height > 80 &&
            r.top >= 10 &&
            r.bottom <= window.innerHeight - 10
          );
        }) as HTMLImageElement[];

        const newlyVisiblePhoto = visibleImgs.find((im) => !ref.seenImgSrcs.has(im.src));
        if (newlyVisiblePhoto) {
          ref.seenImgSrcs.add(newlyVisiblePhoto.src);
          triggerPhotoAdmire(newlyVisiblePhoto, now, true);
        }
      }

      // Autonomous free-will roaming to OPEN clear spaces & beside photos/calendar
      if (
        !ref.isDragging &&
        angryStage === 'none' &&
        mode === 'idle' &&
        now > ref.clickHoldUntil &&
        now >= ref.nextActionAt
      ) {
        ref.cycleCounter += 1;
        const rects = getProtectedRects();

        if (ref.cycleCounter % 2 === 1) {
          const calSection = document.getElementById('calendar-section');
          const calDay30 = document.querySelector('[data-calendar-day30="true"]') as HTMLElement | null;
          const calNotRevealed = calSection?.getAttribute('data-calendar-revealed') === 'false';
          const day30Rect = calDay30?.getBoundingClientRect();
          const day30InView =
            Boolean(day30Rect) &&
            day30Rect!.top >= 30 &&
            day30Rect!.bottom <= window.innerHeight - 30;

          if (calNotRevealed && day30InView && ref.cycleCounter % 4 === 1) {
            const calCard = (calDay30!.closest('.backdrop-blur-2xl') || calDay30!) as HTMLElement;
            const besideCal = placeBesideTarget(calCard.getBoundingClientRect(), rects);
            ref.activity = 'guiding';
            ref.impressedUntil = 0;
            setIsImpressed(false);
            ref.goalX = besideCal.x;
            ref.goalY = besideCal.y;
            ref.facing = besideCal.x > calCard.getBoundingClientRect().left ? 1 : -1;
            ref.nextActionAt = now + 3800;
            ref.speechUntil = now + 3400;
            ref.guideCounter += 1;
            setSpeechBubble(CALENDAR_GUIDE_LINES[ref.guideCounter % CALENDAR_GUIDE_LINES.length]);
          } else {
            const visibleImgs = Array.from(
              document.querySelectorAll('img:not([data-stella-buddy-img])')
            ).filter((el) => {
              const r = el.getBoundingClientRect();
              return (
                r.width > 70 &&
                r.height > 70 &&
                r.top >= 10 &&
                r.bottom <= window.innerHeight - 10
              );
            }) as HTMLImageElement[];

            if (visibleImgs.length > 0 && ref.cycleCounter % 4 === 3) {
              const chosen = visibleImgs[ref.cycleCounter % visibleImgs.length];
              triggerPhotoAdmire(chosen, now, true);
            } else {
              const clean = findCleanSpot(rects);
              ref.activity = 'wander';
              ref.impressedUntil = 0;
              setIsImpressed(false);
              ref.goalX = clean.x;
              ref.goalY = clean.y;
              ref.nextActionAt = now + 2600;
            }
          }
        } else {
          // Ensure she settles in a clean open spot away from photos/text before eating/sleeping/drinking/sitting
          if (overlapAreaWithRects(ref.x, ref.y, rects) > 1200) {
            const clean = findCleanSpot(rects, ref.y);
            ref.goalX = clean.x;
            ref.goalY = clean.y;
          }

          const act = ROAM_ACTIVITIES[Math.floor(ref.cycleCounter / 2) % ROAM_ACTIVITIES.length];
          ref.activity = act;
          ref.impressedUntil = 0;
          setIsImpressed(false);
          ref.nextActionAt = now + 4800;
          ref.speechUntil = now + 4000;

          if (act === 'eating') {
            setSpeechBubble(EATING_LINES[ref.cycleCounter % EATING_LINES.length]);
          } else if (act === 'sleeping') {
            setSpeechBubble(SLEEPING_LINES[ref.cycleCounter % SLEEPING_LINES.length]);
          } else if (act === 'drinking') {
            setSpeechBubble(DRINKING_LINES[ref.cycleCounter % DRINKING_LINES.length]);
          } else if (act === 'sitting') {
            setSpeechBubble(SITTING_LINES[ref.cycleCounter % SITTING_LINES.length]);
          }
        }
      }

      const dx = ref.goalX - ref.x;
      const dy = ref.goalY - ref.y;
      const speed = Math.hypot(dx, dy);
      const moving = !ref.isDragging && speed > 2.2;

      if (!ref.isDragging) {
        const moveRate = mode !== 'idle' ? 0.16 : now < ref.clickHoldUntil ? 0.12 : 0.05;
        ref.x += dx * moveRate;
        ref.y += dy * moveRate;
      }

      const dizzyLoadingAmount = !ref.isDragging && now < ref.dizzyLoadingUntil ? 1 : 0;

      const targetBlend =
        !ref.isDragging &&
        angryStage === 'none' &&
        mode === 'idle' &&
        !moving &&
        ref.activity !== 'wander' &&
        ref.activity !== 'guiding'
          ? 1
          : 0;
      ref.actionBlend += (targetBlend - ref.actionBlend) * 0.16;

      if (!ref.isDragging && angryStage === 'none' && mode === 'idle' && !moving && now - ref.lastGlyphAt > 880) {
        if (ref.activity === 'sleeping') {
          ref.lastGlyphAt = now;
          setGlyphs((prev) => [
            ...prev.slice(-4),
            {
              id: now + Math.random(),
              x: ref.x + 54,
              y: ref.y + 8,
              vx: 0.35,
              opacity: 0.95,
              rise: 0,
              glyph: Math.random() > 0.4 ? '💤' : 'z',
            },
          ]);
        } else if (ref.activity === 'eating' && Math.random() > 0.35) {
          ref.lastGlyphAt = now;
          setGlyphs((prev) => [
            ...prev.slice(-4),
            {
              id: now + Math.random(),
              x: ref.x + 48,
              y: ref.y + 34,
              vx: (Math.random() - 0.5) * 0.5,
              opacity: 0.95,
              rise: 0,
              glyph: '✨',
            },
          ]);
        } else if (ref.activity === 'drinking' && Math.random() > 0.4) {
          ref.lastGlyphAt = now;
          setGlyphs((prev) => [
            ...prev.slice(-4),
            {
              id: now + Math.random(),
              x: ref.x + 46,
              y: ref.y + 36,
              vx: 0.25,
              opacity: 0.9,
              rise: 0,
              glyph: '💧',
            },
          ]);
        }
      }

      if (now > ref.impressedUntil) {
        setIsImpressed((prev) => (prev ? false : prev));
      }
      if (now > ref.speechUntil) {
        setSpeechBubble((prev) => (prev ? null : prev));
      }

      const recentlyTyped = now - ref.lastKeystrokeAt < 340;
      const targetCover = mode === 'password' ? 1 : 0;
      const targetPeek = mode === 'password' && ref.peeking ? 1 : 0;
      const targetKb = mode === 'username' ? 1 : 0;

      ref.coverProgress += (targetCover - ref.coverProgress) * 0.22;
      ref.peekProgress += (targetPeek - ref.peekProgress) * 0.2;
      ref.kbProgress += (targetKb - ref.kbProgress) * 0.22;

      if (angryStage === 'mad' || angryStage === 'pout') {
        ref.facing = -1;
      } else if (ref.isDragging || mode !== 'idle' || (!moving && ref.activity !== 'admiring')) {
        ref.facing = 1;
      } else if (dx > 2.4) {
        ref.facing = -1;
      } else if (dx < -2.4) {
        ref.facing = 1;
      }

      let targetHopY = 0;
      let targetTilt = 0;
      let targetStretchY = 1;
      let targetStretchX = 1;
      let targetLeftArmY = 0;
      let targetRightArmY = 0;
      let handPressOffset = 0;

      if (ref.isDragging) {
        ref.dragVx *= 0.85;
        if (Math.abs(ref.dragWindingRad) >= Math.PI * 2.2) {
          targetHopY = -6;
          targetTilt = ref.dragSpinAngle;
          targetStretchY = 1.02;
          targetStretchX = 0.98;
        } else {
          targetHopY = 0;
          targetTilt = 0;
          targetStretchY = 1;
          targetStretchX = 1;
        }
      } else if (angryStage === 'mad') {
        const stomp = Math.abs(Math.sin(now * 0.022));
        targetHopY = -7 * stomp;
        targetTilt = Math.sin(now * 0.028) * 11;
        targetStretchY = 0.94 + stomp * 0.08;
        targetStretchX = 1.06 - stomp * 0.04;
      } else if (angryStage === 'pout') {
        const tap = Math.sin(now * 0.014);
        targetHopY = -2 * Math.abs(tap);
        targetTilt = -8 + Math.sin(now * 0.005) * 3;
        targetStretchY = 0.97;
        targetStretchX = 1.03;
      } else if (angryStage === 'cooling') {
        const soften = Math.sin(now * 0.006);
        targetHopY = -3 * Math.abs(soften);
        targetTilt = soften * 4;
      } else if (now < ref.oopsUntil) {
        targetTilt = Math.sin(now * 0.045) * 15;
        targetHopY = -6 * Math.abs(Math.sin(now * 0.03));
      } else {
        setOopsActive((prev) => (prev ? false : prev));
        if (now < ref.clickJumpUntil) {
          const remaining = (ref.clickJumpUntil - now) / 450;
          const arc = Math.sin(remaining * Math.PI);
          targetHopY = -18 * arc;
          targetStretchY = 1 + 0.08 * arc;
          targetStretchX = 1 - 0.05 * arc;
        } else if (mode === 'username') {
          if (recentlyTyped) {
            const strikeCycle = now * 0.048;
            const leftStrike = Math.sin(strikeCycle);
            targetLeftArmY = leftStrike * 12;
            targetRightArmY = -leftStrike * 12;
            targetHopY = -5 - Math.abs(Math.sin(now * 0.032)) * 5;
            targetTilt = (ref.tapCount % 2 === 0 ? -1 : 1) * 7.5;
            targetStretchY = 0.96 + Math.abs(leftStrike) * 0.05;
            targetStretchX = 1.03 - Math.abs(leftStrike) * 0.03;
          } else {
            const idleWave = Math.sin(now * 0.008);
            targetLeftArmY = idleWave * 4;
            targetRightArmY = -idleWave * 4;
            targetHopY = idleWave * -2;
            targetTilt = Math.sin(now * 0.003) * 3.5;
          }
        } else if (mode === 'password') {
          if (recentlyTyped) {
            const frantic = Math.sin(now * 0.036);
            targetHopY = -3.5 * Math.abs(frantic);
            targetTilt = frantic * 12;
            targetStretchY = 0.94;
            targetStretchX = 1.06;
            handPressOffset = Math.sin(now * 0.045) * 3.5;
          } else {
            const shySway = Math.sin(now * 0.0042);
            targetHopY = -2 * Math.abs(shySway);
            targetTilt = shySway * 7.5;
            handPressOffset = shySway * 1.5;
          }
        } else if (moving) {
          const stride = now * 0.017;
          const stepBounce = Math.abs(Math.sin(stride));
          targetHopY = -8 * stepBounce;
          targetTilt = Math.sin(stride) * 6;
          targetStretchY = 0.96 + stepBounce * 0.07;
          targetStretchX = 1.03 - stepBounce * 0.04;
        } else if (ref.activity === 'sleeping') {
          const napBreath = Math.sin(now * 0.0022);
          targetHopY = 2 + napBreath * 1.5;
          targetTilt = 10 + Math.sin(now * 0.0014) * 2.5;
          targetStretchY = 1 + napBreath * 0.03;
          targetStretchX = 1 - napBreath * 0.02;
        } else if (ref.activity === 'eating') {
          const munch = Math.sin(now * 0.014);
          targetHopY = -Math.abs(munch) * 3;
          targetTilt = Math.sin(now * 0.006) * 4;
          targetStretchY = 1 + Math.abs(munch) * 0.03;
          targetStretchX = 1 - Math.abs(munch) * 0.02;
        } else if (ref.activity === 'drinking') {
          const sip = Math.sin(now * 0.006);
          targetHopY = -1.5;
          targetTilt = -6 + sip * 3.5;
        } else if (ref.activity === 'sitting') {
          const cozy = Math.sin(now * 0.003);
          targetHopY = 10;
          targetTilt = cozy * 3.5;
          targetStretchY = 0.95;
          targetStretchX = 1.04;
        } else if (ref.activity === 'guiding') {
          const eager = Math.sin(now * 0.011);
          targetHopY = -7 * Math.abs(eager);
          targetTilt = eager * 6;
        } else if (now < ref.impressedUntil) {
          const admire = Math.sin(now * 0.008);
          targetHopY = -4 * Math.abs(admire);
          targetTilt = admire * 5;
          targetStretchY = 1 + Math.abs(admire) * 0.04;
          targetStretchX = 1 - Math.abs(admire) * 0.02;
        } else {
          const breath = Math.sin(now * 0.0032);
          targetHopY = breath * -2.5;
          targetTilt = Math.sin(now * 0.0018) * 3;
          targetStretchY = 1 + breath * 0.025;
          targetStretchX = 1 - breath * 0.015;
        }
      }

      const velocityLean = moving ? Math.max(-10, Math.min(10, dx * 0.16)) : 0;
      const finalTargetTilt = velocityLean + targetTilt;

      ref.smoothHopY += (targetHopY - ref.smoothHopY) * 0.18;
      const tiltLerp = ref.isDragging && Math.abs(ref.dragWindingRad) >= Math.PI * 2.2 ? 0.35 : 0.2;
      ref.smoothTilt += (finalTargetTilt - ref.smoothTilt) * tiltLerp;
      ref.smoothStretchX += (targetStretchX - ref.smoothStretchX) * 0.18;
      ref.smoothStretchY += (targetStretchY - ref.smoothStretchY) * 0.18;
      ref.leftArmY += (targetLeftArmY - ref.leftArmY) * 0.45;
      ref.rightArmY += (targetRightArmY - ref.rightArmY) * 0.45;

      const shadowScale = ref.isDragging
        ? 0.48
        : Math.max(0.65, 1 + ref.smoothHopY * 0.016);

      if (buddyRootRef.current) {
        buddyRootRef.current.style.transform = `translate3d(${ref.x}px, ${ref.y}px, 0)`;
      }

      const syncInterval = ref.isDragging || mode !== 'idle' ? 16 : 32;
      if (now - ref.lastBuddySyncAt >= syncInterval) {
        ref.lastBuddySyncAt = now;
        setBuddy({
          x: ref.x,
          y: ref.y,
          tilt: ref.smoothTilt,
          facing: ref.facing,
          hopY: ref.smoothHopY,
          stretchY: ref.smoothStretchY,
          stretchX: ref.smoothStretchX,
          shadowScale,
          coverProgress: ref.coverProgress,
          peekProgress: ref.peekProgress,
          kbProgress: ref.kbProgress,
          leftArmY: ref.leftArmY,
          rightArmY: ref.rightArmY,
          activeKeyIdx: ref.tapCount % 6,
          handPressOffset,
          activity: ref.activity,
          actionBlend: ref.actionBlend,
          blinkAmount: 0,
          dizzyLoadingAmount,
          angryStage,
          actionPhase: now,
          moving,
          dragging: ref.isDragging,
        });
      }

      setTrail((prev) =>
        prev.length === 0
          ? prev
          : prev
              .map((p) => ({ ...p, opacity: p.opacity - 0.045, size: Math.max(0, p.size - 0.06) }))
              .filter((p) => p.opacity > 0)
      );

      setGlyphs((prev) =>
        prev.length === 0
          ? prev
          : prev
              .map((g) => ({
                ...g,
                x: g.x + g.vx,
                rise: g.rise + 1.05,
                opacity: g.opacity - 0.02,
              }))
              .filter((g) => g.opacity > 0)
      );
    };

    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('stella:cursor-state', onCursorState);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      document.removeEventListener('mouseenter', onMouseEnter);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  if (!isVisible) return null;

  const isPasswordCovering = inputMode === 'password';
  const isUsernameTyping = inputMode === 'username';
  const isAngry = buddy.angryStage === 'mad' || buddy.angryStage === 'pout';
  const showPropLayer =
    !buddy.dragging &&
    buddy.angryStage === 'none' &&
    inputMode === 'idle' &&
    buddy.actionBlend > 0.04;

  const activeBubble = oopsActive
    ? '🙊 Wrong!'
    : isPasswordCovering
    ? isPeeking
      ? '🫣 Peeking!'
      : PASSWORD_LINES[pwCaptionIdx]
    : isUsernameTyping
    ? '⌨️ Typing...'
    : speechBubble;

  const leftHandX = 16 + buddy.handPressOffset * 0.4;
  const leftHandY = 175 - buddy.coverProgress * 92 + buddy.handPressOffset;
  const rightHandX = 86 + buddy.peekProgress * 22 - buddy.handPressOffset * 0.4;
  const rightHandY =
    175 - buddy.coverProgress * 88 + buddy.peekProgress * 46 - buddy.handPressOffset;
  const rightHandRot = buddy.peekProgress * 24 - buddy.handPressOffset;

  const kbYOffset = (1 - buddy.kbProgress) * 24;
  const kbScale = 0.8 + buddy.kbProgress * 0.2;

  const eatBob = Math.sin(buddy.actionPhase * 0.009) * 8;
  const sipTilt = Math.sin(buddy.actionPhase * 0.005) * 6;
  const spinnerAngle = (buddy.actionPhase * 0.42) % 360;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden select-none">
      {/* Dynamic Stardust Trail behind mouse pointer */}
      {trail.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full bg-gradient-to-tr from-amber-300 via-gold-400 to-yellow-200 pointer-events-none transition-transform"
          style={{
            left: `${p.x}px`,
            top: `${p.y}px`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            opacity: p.opacity,
            transform: 'translate(-50%, -50%)',
            boxShadow: '0 0 6px rgba(245, 222, 76, 0.8)',
          }}
        />
      ))}

      {/* Ripple click waves */}
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="absolute rounded-full border border-gold-300 pointer-events-none animate-ping"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
            width: '40px',
            height: '40px',
            transform: 'translate(-50%, -50%)',
            boxShadow: '0 0 16px rgba(212, 175, 55, 0.7)',
          }}
        />
      ))}

      {/* Floating hearts, Zzz, anger sparks & water droplets */}
      {glyphs.map((g) => (
        <span
          key={g.id}
          className="absolute text-xs sm:text-sm text-gold-200 pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
          style={{
            left: `${g.x}px`,
            top: `${g.y - g.rise}px`,
            opacity: g.opacity,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {g.glyph}
        </span>
      ))}

      {/* Cursor Ring + Precise Dot (moved on GPU via DOM refs for zero layout lag) */}
      {!isDraggingUI && (
        <>
          <div
            ref={cursorRingRef}
            className="fixed top-0 left-0 pointer-events-none will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-100px, -100px, 0)',
            }}
          >
            <div
              className={`rounded-full -translate-x-1/2 -translate-y-1/2 transition-transform duration-100 ease-out ${
                isHovered
                  ? 'w-11 h-11 border-2 border-gold-300 bg-gold-400/10 shadow-[0_0_20px_rgba(212,175,55,0.6)] scale-110'
                  : isClicking
                  ? 'w-7 h-7 border border-gold-200 bg-gold-400/20 scale-90'
                  : 'w-8 h-8 border border-gold-400/65 shadow-[0_0_12px_rgba(212,175,55,0.35)] scale-100'
              }`}
            />
          </div>

          <div
            ref={cursorDotRef}
            className="fixed top-0 left-0 pointer-events-none will-change-transform"
            style={{
              opacity: 0,
              transform: 'translate3d(-100px, -100px, 0)',
            }}
          >
            <div
              className={`rounded-full -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-amber-200 via-gold-400 to-yellow-300 shadow-[0_0_8px_rgba(255,255,255,0.9)] transition-transform duration-100 ${
                isHovered
                  ? 'w-2 h-2 scale-150'
                  : isClicking
                  ? 'w-3 h-3 scale-75'
                  : 'w-2.5 h-2.5 scale-100'
              }`}
            />
          </div>
        </>
      )}

      {/* Draggable + Free-Roaming 3D Mini Stella Companion */}
      <div
        ref={buddyRootRef}
        data-stella-buddy-root="true"
        onMouseDown={handleBuddyMouseDown}
        onDragStart={(e) => e.preventDefault()}
        title="Drag me anywhere!"
        className={`fixed top-0 left-0 pointer-events-auto will-change-transform flex flex-col items-center ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          transform: `translate3d(${buddy.x}px, ${buddy.y}px, 0)`,
        }}
      >
        {/* Expressive Live Speech Bubble Above Mini Stella (wrapped cleanly inside borders) */}
        {activeBubble && (
          <div
            className={`pointer-events-none px-3 py-1 rounded-2xl max-w-[215px] text-center leading-tight backdrop-blur-md text-[10px] sm:text-[11px] font-sans font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.78)] animate-fade-in border ${
              buddy.dizzyLoadingAmount > 0.1 ? 'mb-5' : 'mb-1.5'
            } ${
              isAngry
                ? 'bg-rose-950/90 border-rose-400/75 text-rose-100'
                : 'bg-black/85 border-gold-300/60 text-gold-100'
            }`}
          >
            {activeBubble}
          </div>
        )}

        <div
          className={`relative w-16 sm:w-[78px] transition-opacity duration-200 ${
            isOverText ? 'opacity-25' : 'opacity-100'
          }`}
          style={{
            transform: `translateY(${buddy.hopY}px) rotate(${buddy.tilt}deg) scaleX(${
              buddy.facing * buddy.stretchX * (isImpressed ? 1.08 : 1)
            }) scaleY(${buddy.stretchY * (isImpressed ? 1.08 : 1)})`,
            transformOrigin: buddy.dragging ? 'center center' : 'bottom center',
          }}
        >
          {/* Background SVG Layer for 3D Velvet Armchair When Sitting */}
          {showPropLayer && buddy.activity === 'sitting' && (
            <svg
              viewBox="0 0 156 280"
              className="absolute inset-0 w-full h-full overflow-visible pointer-events-none -z-10"
              style={{
                opacity: buddy.actionBlend,
                transform: `scale(${0.92 + buddy.actionBlend * 0.08})`,
                transformOrigin: 'bottom center',
              }}
            >
              <defs>
                <linearGradient id="chairVelvet3d" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#be185d" />
                  <stop offset="55%" stopColor="#831843" />
                  <stop offset="100%" stopColor="#4c0519" />
                </linearGradient>
                <linearGradient id="chairSeat3d" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#9d174d" />
                  <stop offset="100%" stopColor="#3b0714" />
                </linearGradient>
                <filter id="chairShadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#000000" floodOpacity="0.65" />
                </filter>
              </defs>
              <g filter="url(#chairShadow)">
                <rect
                  x="8"
                  y="118"
                  width="140"
                  height="124"
                  rx="28"
                  fill="url(#chairVelvet3d)"
                  stroke="#f5de4c"
                  strokeWidth="3.5"
                />
                <rect
                  x="18"
                  y="128"
                  width="120"
                  height="96"
                  rx="20"
                  fill="none"
                  stroke="#fbcfe8"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                />
                <rect
                  x="4"
                  y="220"
                  width="148"
                  height="32"
                  rx="15"
                  fill="url(#chairSeat3d)"
                  stroke="#f5de4c"
                  strokeWidth="3"
                />
                <line x1="26" y1="252" x2="18" y2="278" stroke="#d4af37" strokeWidth="6" strokeLinecap="round" />
                <line x1="130" y1="252" x2="138" y2="278" stroke="#d4af37" strokeWidth="6" strokeLinecap="round" />
              </g>
            </svg>
          )}

          <img
            src="/assets/photos/stella-cursor-sticker.png"
            alt=""
            data-stella-buddy-img="true"
            draggable={false}
            className={`w-full h-auto select-none transition-all duration-200 ${
              isAngry
                ? 'drop-shadow-[0_0_16px_rgba(244,63,94,0.7)]'
                : isImpressed || buddy.dragging
                ? 'drop-shadow-[0_0_16px_rgba(245,222,76,0.65)]'
                : 'drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)]'
            }`}
          />

          {/* Foreground 60fps 3D-Shaded SVG Props & Natural Face Expressions (156x280) */}
          <svg
            viewBox="0 0 156 280"
            className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
          >
            <defs>
              <linearGradient id="stellaSkinHand" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f7c7a8" />
                <stop offset="65%" stopColor="#e39f77" />
                <stop offset="100%" stopColor="#be734c" />
              </linearGradient>
              <linearGradient id="stellaSleeveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f4b6cb" />
                <stop offset="100%" stopColor="#d97da0" />
              </linearGradient>
              <linearGradient id="miniKbBody" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#232334" />
                <stop offset="100%" stopColor="#090910" />
              </linearGradient>
              <linearGradient id="waterCupGrad3d" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.88" />
                <stop offset="35%" stopColor="#38bdf8" stopOpacity="0.82" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0.88" />
              </linearGradient>
              <radialGradient id="frosting3d" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#fbcfe8" />
                <stop offset="55%" stopColor="#f472b6" />
                <stop offset="100%" stopColor="#be185d" />
              </radialGradient>
              <linearGradient id="wrapperGold" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="50%" stopColor="#d4af37" />
                <stop offset="100%" stopColor="#92400e" />
              </linearGradient>
              <filter id="propSoftShadow" x="-25%" y="-25%" width="150%" height="150%">
                <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#000000" floodOpacity="0.45" />
              </filter>
            </defs>

            {/* Cute Mini Spinning Loading Ring Above Head Right After Spinning */}
            {buddy.dizzyLoadingAmount > 0.1 && (
              <g filter="url(#propSoftShadow)" transform="translate(78, -22)">
                <circle
                  cx="0"
                  cy="0"
                  r="17"
                  fill="rgba(5, 5, 10, 0.55)"
                  stroke="rgba(212, 175, 55, 0.28)"
                  strokeWidth="4"
                />
                <g transform={`rotate(${spinnerAngle})`}>
                  <circle
                    cx="0"
                    cy="0"
                    r="17"
                    fill="none"
                    stroke="#f5de4c"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="48 60"
                  />
                  <circle cx="17" cy="0" r="3" fill="#ffffff" />
                </g>
              </g>
            )}

            {/* Cute Angry Girlfriend Reaction */}
            {isAngry && (
              <g>
                <ellipse cx="32" cy="117" rx="10" ry="5" fill="#fb7185" opacity="0.55" />
                <ellipse cx="114" cy="119" rx="10" ry="5" fill="#fb7185" opacity="0.55" />

                <g transform="translate(120, 42)" stroke="#fb7185" strokeWidth="2.6" strokeLinecap="round" fill="none">
                  <path d="M 0 6 Q 6 6 6 0" />
                  <path d="M 12 0 Q 12 6 18 6" />
                  <path d="M 0 12 Q 6 12 6 18" />
                  <path d="M 12 18 Q 12 12 18 12" />
                </g>
              </g>
            )}

            {/* 3D Chair Armrests Wrapping Stella When Sitting */}
            {showPropLayer && buddy.activity === 'sitting' && (
              <g opacity={buddy.actionBlend} filter="url(#propSoftShadow)">
                <rect x="0" y="204" width="30" height="24" rx="11" fill="url(#chairVelvet3d)" stroke="#f5de4c" strokeWidth="2.5" />
                <rect x="126" y="204" width="30" height="24" rx="11" fill="url(#chairVelvet3d)" stroke="#f5de4c" strokeWidth="2.5" />
              </g>
            )}

            {/* Cozy Nap Soft Blush */}
            {showPropLayer && buddy.activity === 'sleeping' && (
              <g opacity={buddy.actionBlend}>
                <ellipse cx="32" cy="117" rx="8.5" ry="4" fill="#ff708d" opacity="0.35" />
                <ellipse cx="114" cy="119" rx="8.5" ry="4" fill="#ff708d" opacity="0.35" />
              </g>
            )}

            {/* Glossy 3D Birthday Cupcake When Eating */}
            {showPropLayer && buddy.activity === 'eating' && (
              <g opacity={buddy.actionBlend}>
                <ellipse cx="32" cy="117" rx="9" ry="4.5" fill="#ff6b8b" opacity="0.42" />
                <ellipse cx="114" cy="119" rx="9" ry="4.5" fill="#ff6b8b" opacity="0.42" />

                <g filter="url(#propSoftShadow)" transform={`translate(76, ${135 + eatBob}) rotate(${-8 + eatBob * 0.6})`}>
                  <polygon points="8,24 40,24 34,46 14,46" fill="url(#wrapperGold)" stroke="#78350f" strokeWidth="1.8" />
                  <path
                    d="M 4 24 Q 4 6 24 6 Q 44 6 44 24 Z"
                    fill="url(#frosting3d)"
                    stroke="#9d174d"
                    strokeWidth="1.8"
                  />
                  <ellipse cx="17" cy="13" rx="6" ry="2.5" fill="#ffffff" opacity="0.45" transform="rotate(-15 17 13)" />
                  <circle cx="15" cy="18" r="1.5" fill="#fef08a" />
                  <circle cx="29" cy="16" r="1.5" fill="#ffffff" />
                  <circle cx="33" cy="20" r="1.5" fill="#fef08a" />
                  <circle cx="24" cy="5" r="5.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
                  <circle cx="22" cy="3.5" r="1.8" fill="#fecaca" opacity="0.8" />
                  <circle cx="24" cy="42" r="8.5" fill="url(#stellaSkinHand)" stroke="#9a5636" strokeWidth="1.8" />
                </g>
              </g>
            )}

            {/* Glossy Crystal Water Tumbler with Straw When Hydrating */}
            {showPropLayer && buddy.activity === 'drinking' && (
              <g opacity={buddy.actionBlend}>
                <ellipse cx="34" cy="116" rx="9" ry="4.5" fill="#ff708d" opacity="0.38" />
                <ellipse cx="114" cy="118" rx="9" ry="4.5" fill="#ff708d" opacity="0.38" />
                <g filter="url(#propSoftShadow)" transform={`translate(75, 127) rotate(${-10 + sipTilt}, 16, 20)`}>
                  <path d="M 15 14 L 4 -4 L -4 -2" fill="none" stroke="#fef08a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                  <polygon
                    points="2,14 36,14 31,54 7,54"
                    fill="url(#waterCupGrad3d)"
                    stroke="#e0f2fe"
                    strokeWidth="2"
                  />
                  <line x1="10" y1="18" x2="12" y2="49" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
                  <path d="M 5 26 Q 19 22 33 26" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.75" />
                  <circle cx="24" cy="37" r="8.5" fill="url(#stellaSkinHand)" stroke="#9a5636" strokeWidth="1.8" />
                </g>
              </g>
            )}

            {/* Impressed Starry Cheek Blush & Sparkle Eyes Accent When Admiring Stella's Photos */}
            {isImpressed && !isAngry && !buddy.dragging && inputMode === 'idle' && (
              <g>
                <ellipse cx="34" cy="116" rx="10" ry="5" fill="#ff6b8b" opacity="0.5" />
                <ellipse cx="114" cy="118" rx="10" ry="5" fill="#ff6b8b" opacity="0.5" />
                <circle cx="44" cy="96" r="2.8" fill="#fffbeb" opacity="0.95" />
                <circle cx="109" cy="101" r="2.8" fill="#fffbeb" opacity="0.95" />
              </g>
            )}

            {/* Funny Chibi Hands + Forearms Rising Over Both Eyes for Password */}
            {buddy.coverProgress > 0.02 && (
              <g opacity={Math.min(1, buddy.coverProgress * 1.15)} filter="url(#propSoftShadow)">
                <g transform={`translate(${leftHandX}, ${leftHandY}) rotate(${-4 - buddy.handPressOffset * 0.8}, 24, 20)`}>
                  <path
                    d="M 10 34 Q 8 60 18 82 L 36 80 Q 32 58 34 34 Z"
                    fill="url(#stellaSkinHand)"
                    stroke="#9a5636"
                    strokeWidth="2"
                  />
                  <rect
                    x="0"
                    y="0"
                    width="50"
                    height="38"
                    rx="18"
                    fill="url(#stellaSkinHand)"
                    stroke="#9a5636"
                    strokeWidth="2.2"
                  />
                  <line x1="13" y1="3" x2="13" y2="21" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                  <line x1="25" y1="2" x2="25" y2="20" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                  <line x1="37" y1="3" x2="37" y2="21" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                </g>

                <g transform={`translate(${rightHandX}, ${rightHandY}) rotate(${rightHandRot + 4}, 24, 20)`}>
                  <path
                    d="M 14 34 Q 16 58 12 80 L 30 82 Q 40 60 38 34 Z"
                    fill="url(#stellaSkinHand)"
                    stroke="#9a5636"
                    strokeWidth="2"
                  />
                  <rect
                    x="0"
                    y="0"
                    width="50"
                    height="38"
                    rx="18"
                    fill="url(#stellaSkinHand)"
                    stroke="#9a5636"
                    strokeWidth="2.2"
                  />
                  <line x1="13" y1="3" x2="13" y2="21" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                  <line x1="25" y1="2" x2="25" y2="20" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                  <line x1="37" y1="3" x2="37" y2="21" stroke="#b96d49" strokeWidth="2" strokeLinecap="round" />
                </g>
              </g>
            )}

            {/* Animated Floating Mini Golden Keyboard & Fast Tapping Hands When Typing Username */}
            {buddy.kbProgress > 0.02 && (
              <g
                opacity={buddy.kbProgress}
                filter="url(#propSoftShadow)"
                transform={`translate(78, ${192 + kbYOffset}) scale(${kbScale}) translate(-78, -192)`}
              >
                <g transform="translate(8, 174) skewX(-6)">
                  <rect
                    x="0"
                    y="0"
                    width="140"
                    height="42"
                    rx="10"
                    fill="url(#miniKbBody)"
                    stroke="#f5de4c"
                    strokeWidth="2.4"
                  />
                  {[12, 32, 52, 72, 92, 112].map((kx, i) => (
                    <rect
                      key={`kb-r1-${kx}`}
                      x={kx}
                      y="9"
                      width="15"
                      height="9"
                      rx="2.5"
                      fill={buddy.activeKeyIdx === i ? '#ffffff' : i % 2 === 0 ? '#fef08a' : '#d4af37'}
                    />
                  ))}
                  {[16, 36, 98, 118].map((kx, i) => (
                    <rect
                      key={`kb-r2-${kx}`}
                      x={kx}
                      y="24"
                      width="14"
                      height="9"
                      rx="2.5"
                      fill={buddy.activeKeyIdx === (i + 2) % 6 ? '#ffffff' : '#aa771c'}
                    />
                  ))}
                  <rect x="54" y="24" width="38" height="9" rx="3" fill="#e5c158" />
                </g>

                <g transform={`translate(34, ${172 + buddy.leftArmY})`}>
                  <path d="M 6 -18 L 10 4 L 22 4 L 18 -18 Z" fill="url(#stellaSleeveGrad)" />
                  <circle cx="14" cy="8" r="11" fill="url(#stellaSkinHand)" stroke="#9a5636" strokeWidth="2.2" />
                </g>
                <g transform={`translate(98, ${172 + buddy.rightArmY})`}>
                  <path d="M 6 -18 L 2 4 L 14 4 L 18 -18 Z" fill="url(#stellaSleeveGrad)" />
                  <circle cx="10" cy="8" r="11" fill="url(#stellaSkinHand)" stroke="#9a5636" strokeWidth="2.2" />
                </g>
              </g>
            )}
          </svg>
        </div>

        {/* Soft 3D Ground Shadow Below Her Feet */}
        <div
          className="pointer-events-none w-10 h-2 -mt-1 rounded-full bg-black/55 blur-[3px]"
          style={{
            transform: `scale(${buddy.shadowScale})`,
          }}
        />
      </div>
    </div>
  );
};
