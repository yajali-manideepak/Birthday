import React, { useEffect, useRef, useState } from 'react';
import { PHOTO_CONFIG } from '../config/photos';

interface CinematicIntroTransitionProps {
  onRevealPage: () => void;
  onComplete: () => void;
}

interface EditShot {
  id: string;
  src: string;
  origin: string;
  animation: string;
  durationMs: number;
  isBW?: boolean;
  filterWash: string;
  ambientGlow: string;
}

// Borderless cinema reel with unique photos, color-grade LUTs, rack-focus cuts, and multi-directional eye transitions
const CINEMA_EDIT_SHOTS: EditShot[] = [
  {
    id: 'shot-selfie-eyes',
    src: '/assets/photos/stella selfie.jpeg',
    origin: '64% 55%',
    animation: 'editEyeZoomOutWhipLeft 1320ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
    durationMs: 1260,
    filterWash:
      'radial-gradient(ellipse 85% 75% at 50% 45%, rgba(255, 214, 130, 0.28), rgba(212, 175, 55, 0.1) 50%, transparent 80%)',
    ambientGlow: 'rgba(245, 196, 100, 0.22)',
  },
  {
    id: 'shot-car-tiltdown',
    src: PHOTO_CONFIG.carMemoryPhoto,
    origin: '63% 36%',
    animation: 'editEyeEmergeTiltDownWhipUp 1300ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
    durationMs: 1220,
    isBW: true,
    filterWash:
      'radial-gradient(ellipse 85% 75% at 55% 48%, rgba(215, 228, 248, 0.24), rgba(165, 185, 215, 0.08) 52%, transparent 80%)',
    ambientGlow: 'rgba(200, 218, 245, 0.16)',
  },
  {
    id: 'shot-mehandi-tiltup',
    src: '/assets/presents/mehandi.jpg',
    origin: '50% 48%',
    animation: 'editWhipUpSweepRight 1220ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
    durationMs: 1150,
    filterWash:
      'radial-gradient(ellipse 85% 75% at 52% 52%, rgba(255, 190, 110, 0.3), rgba(218, 130, 65, 0.1) 50%, transparent 80%)',
    ambientGlow: 'rgba(245, 168, 95, 0.22)',
  },
  {
    id: 'shot-mehandi2-pan',
    src: '/assets/photos/mehandi 2.jpg',
    origin: '52% 48%',
    animation: 'editWhipLeftZoomBurn 1220ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
    durationMs: 1150,
    filterWash:
      'radial-gradient(ellipse 85% 75% at 48% 50%, rgba(255, 235, 185, 0.26), rgba(212, 175, 55, 0.09) 52%, transparent 80%)',
    ambientGlow: 'rgba(245, 220, 155, 0.2)',
  },
  {
    id: 'shot-hero-finale',
    src: PHOTO_CONFIG.heroPhoto,
    origin: '50% 34%',
    animation: 'editHeroRevealOutro 1450ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
    durationMs: 1360,
    filterWash:
      'radial-gradient(ellipse 90% 80% at 50% 45%, rgba(255, 242, 198, 0.34), rgba(212, 175, 55, 0.14) 55%, transparent 82%)',
    ambientGlow: 'rgba(255, 228, 145, 0.24)',
  },
];

type IntroStage = 'title' | 'reel' | 'portal';

export const CinematicIntroTransition: React.FC<CinematicIntroTransitionProps> = ({
  onRevealPage,
  onComplete,
}) => {
  const [stage, setStage] = useState<IntroStage>('title');
  const [titleExiting, setTitleExiting] = useState<boolean>(false);
  const [shotIndex, setShotIndex] = useState<number>(0);
  const [portalOpen, setPortalOpen] = useState<boolean>(false);
  const [cutWashKey, setCutWashKey] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heartsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heartsBurstFnRef = useRef<(() => void) | null>(null);
  const stageRef = useRef<IntroStage>('title');
  const completedRef = useRef<boolean>(false);

  stageRef.current = stage;

  // Preload & decode all photo assets before cuts begin
  useEffect(() => {
    CINEMA_EDIT_SHOTS.forEach((shot) => {
      const im = new Image();
      im.src = shot.src;
      if (typeof im.decode === 'function') {
        im.decode().catch(() => {});
      }
    });
  }, []);

  // Soft Volumetric Golden Dust Bokeh Canvas (Zero Lines or Streak Strokes)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = 1;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    interface BokehParticle {
      x: number;
      y: number;
      z: number;
      hue: number;
      baseRadius: number;
      driftX: number;
      driftY: number;
    }

    const PARTICLE_COUNT = 48;
    const particles: BokehParticle[] = Array.from({ length: PARTICLE_COUNT }).map(() => ({
      x: (Math.random() - 0.5) * w * 1.4,
      y: (Math.random() - 0.5) * h * 1.4,
      z: Math.random() * 880 + 120,
      hue: Math.random() > 0.3 ? 44 : 340,
      baseRadius: 1.8 + Math.random() * 4.5,
      driftX: (Math.random() - 0.5) * 0.35,
      driftY: (Math.random() - 0.5) * 0.28,
    }));

    let depthSpeed = 1.1;

    const render = () => {
      const st = stageRef.current;
      const targetSpeed = st === 'portal' ? 5.5 : st === 'reel' ? 2.2 : 1.1;
      depthSpeed += (targetSpeed - depthSpeed) * 0.06;

      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;

      for (const p of particles) {
        p.z -= depthSpeed;
        p.x += p.driftX;
        p.y += p.driftY;

        if (p.z <= 40) {
          p.x = (Math.random() - 0.5) * w * 1.4;
          p.y = (Math.random() - 0.5) * h * 1.4;
          p.z = 940;
        }

        const fov = 440;
        const sx = cx + (p.x / p.z) * fov;
        const sy = cy + (p.y / p.z) * fov;

        if (sx < -60 || sx > w + 60 || sy < -60 || sy > h + 60) continue;

        const depthRatio = Math.max(0, Math.min(1, 1 - p.z / 940));
        const r = Math.max(1.2, depthRatio * p.baseRadius * 2.2);
        const alpha = depthRatio * 0.55;

        const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
        glow.addColorStop(0, `hsla(${p.hue}, 90%, 84%, ${alpha})`);
        glow.addColorStop(0.45, `hsla(${p.hue}, 82%, 70%, ${alpha * 0.45})`);
        glow.addColorStop(1, `hsla(${p.hue}, 80%, 60%, 0)`);

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, []);

  // Floating Hearts Burst Overlay Canvas (exact user-supplied physics)
  useEffect(() => {
    const cvs = heartsCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      cvs.width = window.innerWidth;
      cvs.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    interface HeartPart {
      x: number;
      y: number;
      vy: number;
      sway: number;
      swaySpeed: number;
      size: number;
      ch: string;
      life: number;
      max: number;
    }

    const hearts = ['❤️', '💖', '💕', '💗', '💓', '🩷'];
    let parts: HeartPart[] = [];
    let animId = 0;

    const burst = () => {
      const wave: HeartPart[] = Array.from({ length: 60 }, () => ({
        x: Math.random() * cvs.width,
        y: cvs.height + Math.random() * 200,
        vy: -(Math.random() * 2.5 + 1.5),
        sway: Math.random() * Math.PI * 2,
        swaySpeed: Math.random() * 0.04 + 0.01,
        size: Math.random() * 22 + 16,
        ch: hearts[Math.floor(Math.random() * hearts.length)],
        life: 400 + Math.random() * 100,
        max: 500,
      }));
      parts = parts.length > 90 ? wave : parts.concat(wave);
    };

    heartsBurstFnRef.current = burst;

    const loop = () => {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      for (const p of parts) {
        p.y += p.vy;
        p.sway += p.swaySpeed;
        p.x += Math.sin(p.sway) * 1.2;
        p.life--;
        ctx.globalAlpha = Math.min(1, p.life / 100);
        ctx.font = p.size + 'px serif';
        ctx.fillText(p.ch, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      parts = parts.filter((p) => p.life > 0 && p.y > -50);
      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);

    return () => {
      heartsBurstFnRef.current = null;
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, []);

  const triggerPortalExit = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setStage('portal');
    onRevealPage();

    window.setTimeout(() => {
      setPortalOpen(true);
    }, 45);

    window.setTimeout(() => {
      onComplete();
    }, 940);
  };

  // Choreography: Title Card Intro (once) -> Title Dissolves Out -> Clean Borderless Filtered Photo Edit -> Portal Open
  useEffect(() => {
    if (stage === 'title') {
      const fadeOutTimer = window.setTimeout(() => {
        setTitleExiting(true);
      }, 1850);

      const startReelTimer = window.setTimeout(() => {
        setShotIndex(0);
        setCutWashKey((k) => k + 1);
        setStage('reel');
      }, 2400);

      return () => {
        window.clearTimeout(fadeOutTimer);
        window.clearTimeout(startReelTimer);
      };
    }

    if (stage === 'reel') {
      if (shotIndex === 0) {
        heartsBurstFnRef.current?.();
      }
      const currentShot = CINEMA_EDIT_SHOTS[shotIndex];
      const nextTimer = window.setTimeout(() => {
        if (shotIndex < CINEMA_EDIT_SHOTS.length - 1) {
          setShotIndex((prev) => prev + 1);
          setCutWashKey((k) => k + 1);
        } else {
          triggerPortalExit();
        }
      }, currentShot.durationMs);

      return () => window.clearTimeout(nextTimer);
    }
  }, [stage, shotIndex]);

  const currentShot = CINEMA_EDIT_SHOTS[shotIndex];

  return (
    <div
      onClick={triggerPortalExit}
      className="fixed inset-0 z-[60] overflow-hidden cursor-pointer select-none"
    >
      {/* Seamless Full-Screen Velvet Backdrop Veil (No Split Curtains, No Matte Lines) */}
      <div
        className={`pointer-events-none fixed inset-0 bg-[#040308] transition-all duration-[920ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          portalOpen ? 'opacity-0 scale-105 blur-md' : 'opacity-100 scale-100'
        }`}
      />

      {/* Soft Floating Bokeh Depth Particles */}
      <canvas
        ref={canvasRef}
        className={`pointer-events-none fixed inset-0 w-full h-full transition-opacity duration-700 ${
          portalOpen ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />

      {/* =================================================================
          OPENING TITLE CARD (APPEARS ONCE, THEN DISSOLVES BEFORE PHOTOS)
          ================================================================= */}
      {stage === 'title' && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-6 text-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            titleExiting ? 'opacity-0 scale-110 blur-md' : 'opacity-100 scale-100'
          }`}
        >
          {/* Ambient Soft Radial Glow Behind Text */}
          <div
            className="pointer-events-none absolute w-[min(90vw,560px)] h-[240px] rounded-full blur-3xl opacity-45"
            style={{
              background:
                'radial-gradient(circle, rgba(245, 222, 76, 0.28) 0%, rgba(212, 175, 55, 0.08) 50%, transparent 78%)',
            }}
          />

          <div className="relative flex flex-col items-center gap-2 sm:gap-3">
            <span className="animate-title-reveal font-serif text-2xl sm:text-4xl md:text-5xl font-medium tracking-wider gold-metallic-text drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
              Happy Birthday
            </span>
            <h2 className="animate-title-name-reveal font-handwriting text-6xl sm:text-8xl md:text-9xl font-bold gold-metallic-text drop-shadow-[0_8px_36px_rgba(212,175,55,0.45)] leading-tight py-1">
              Stella
            </h2>
          </div>
        </div>
      )}

      {/* =================================================================
          PURE BORDERLESS CINEMA PHOTO REEL WITH OPTICAL FILTER CUTS
          (ZERO TEXT OVERLAYS ON PHOTOS, ZERO LINES)
          ================================================================= */}
      {stage === 'reel' && currentShot && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 flex items-center justify-center overflow-hidden transition-opacity duration-700 ${
            portalOpen ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            key={currentShot.id}
            className="relative w-full h-full flex items-center justify-center overflow-hidden"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 72% 76% at 50% 50%, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 94%)',
              maskImage:
                'radial-gradient(ellipse 72% 76% at 50% 50%, rgba(0,0,0,1) 42%, rgba(0,0,0,0) 94%)',
            }}
          >
            {/* Soft Color-Matched Ambient Depth Glow */}
            <div
              className="pointer-events-none fixed inset-0 transition-colors duration-700"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${currentShot.ambientGlow}, transparent 72%)`,
              }}
            />

            {/* Blurred Atmospheric Under-Layer */}
            <img
              src={currentShot.src}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 w-full h-full object-cover blur-3xl opacity-35 scale-125 ${
                currentShot.isBW ? 'bw-authentic' : ''
              }`}
            />

            {/* Primary Borderless Shot With Eye-Zoom, Directional Whip-Cuts & LUT Filter Grade */}
            <img
              src={currentShot.src}
              alt=""
              style={{
                transformOrigin: currentShot.origin,
                animation: currentShot.animation,
                WebkitMaskImage:
                  'radial-gradient(ellipse 76% 80% at 50% 50%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 96%)',
                maskImage:
                  'radial-gradient(ellipse 76% 80% at 50% 50%, rgba(0,0,0,1) 48%, rgba(0,0,0,0) 96%)',
              }}
              className={`relative z-10 max-h-[90vh] max-w-[90vw] w-auto h-auto object-contain ${
                currentShot.isBW ? 'bw-authentic' : ''
              }`}
            />
          </div>

          {/* Optical Color-Filter Light-Leak Wash Between Transitions (No Lines) */}
          <div
            key={`wash-${cutWashKey}`}
            style={{
              animation: 'softColorLeakPulse 620ms ease-out forwards',
              background: currentShot.filterWash,
            }}
            className="pointer-events-none fixed inset-0 z-20 mix-blend-screen"
          />

          {/* Seamless Soft Edge Vignette */}
          <div
            className="pointer-events-none fixed inset-0 z-20"
            style={{
              background:
                'radial-gradient(ellipse 76% 74% at 50% 50%, transparent 40%, rgba(4, 3, 8, 0.88) 98%)',
            }}
          />
        </div>
      )}

      {/* Floating Hearts Burst Canvas Over Slideshow */}
      <canvas
        ref={heartsCanvasRef}
        className={`pointer-events-none fixed inset-0 z-30 w-full h-full transition-opacity duration-700 ${
          portalOpen ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      />
    </div>
  );
};
