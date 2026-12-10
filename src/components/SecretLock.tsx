import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Lock, User, KeyRound, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { PHOTO_CONFIG } from '../config/photos';
import { CountdownTimer } from './CountdownTimer';

interface SecretLockProps {
  onUnlock: () => void;
  isUnlocked: boolean;
}

const VALID_USERNAME = 'miss_photophile30';
const VALID_PASSWORD = 'stella@301206';
const TYPING_TITLE = 'Happy Birthday Stella';

// Curated Stella photos for the slow cinematic reveal (Mehandi, Car, Current Login Photo)
const CINEMATIC_PHOTOS = [
  { src: '/assets/presents/mehandi.jpg', isBW: false },
  { src: PHOTO_CONFIG.carMemoryPhoto, isBW: true },
  { src: PHOTO_CONFIG.heroPhoto, isBW: false },
];

// Floating background quotes & wishes shown during the final 5 minutes before midnight
const LAST_FIVE_MIN_QUOTES = [
  {
    text: '“May your year ahead glow as effortlessly as your smile.”',
    posClass:
      'top-[4%] left-[4%] lg:top-[20%] lg:left-[1.5%] xl:left-[3%] max-w-[175px] xl:max-w-[230px]',
    delay: '0s',
  },
  {
    text: '“Wishing endless laughter, calm mornings & dreams coming true.”',
    posClass:
      'top-[4%] right-[4%] lg:top-[24%] lg:right-[1.5%] xl:right-[3%] text-right max-w-[175px] xl:max-w-[235px]',
    delay: '0.9s',
  },
  {
    text: '“Another year brighter, kinder, and deeply cherished.”',
    posClass:
      'bottom-[4%] left-[4%] lg:bottom-[22%] lg:left-[2%] xl:left-[3.5%] max-w-[175px] xl:max-w-[225px]',
    delay: '1.8s',
  },
  {
    text: '“Here’s to the most unforgettable birthday yet ✨”',
    posClass:
      'bottom-[4%] right-[4%] lg:bottom-[18%] lg:right-[2%] xl:right-[3.5%] text-right max-w-[175px] xl:max-w-[225px]',
    delay: '2.7s',
  },
];

type UnlockPhase = 'idle' | 'typing' | 'slideshow' | 'collage' | 'exiting';

export const SecretLock: React.FC<SecretLockProps> = ({ onUnlock, isUnlocked }) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const [usernameError, setUsernameError] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const isUrlPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'last5min';
  const [isLastFiveMinutes, setIsLastFiveMinutes] = useState<boolean>(false);

  const [phase, setPhase] = useState<UnlockPhase>('idle');
  const [typedCount, setTypedCount] = useState<number>(0);
  const [photoIndex, setPhotoIndex] = useState<number>(0);

  // 3D interactive tilt & cursor-following glass spotlight
  const [tilt, setTilt] = useState<{ rx: number; ry: number; mx: number; my: number; active: boolean }>({
    rx: 0,
    ry: 0,
    mx: 50,
    my: 50,
    active: false,
  });

  const usernameInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Preload all 3 curated cinematic photos immediately on mount
  useEffect(() => {
    if (isUnlocked) return;
    CINEMATIC_PHOTOS.forEach((photo) => {
      const img = new Image();
      img.src = photo.src;
    });
  }, [isUnlocked]);

  const handleLastFiveStatus = useCallback((active: boolean) => {
    setIsLastFiveMinutes(active);
  }, []);

  const showFinalBackdrop = isUrlPreview || isLastFiveMinutes;

  // Ambient 60fps floating gold stardust canvas behind the intro login
  useEffect(() => {
    if (isUnlocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = showFinalBackdrop ? 68 : 40;
    const particles = Array.from({ length: count }).map(() => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: (showFinalBackdrop ? 1.3 : 1) + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.35,
      alpha: (showFinalBackdrop ? 0.3 : 0.2) + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = (t: number) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = window.innerHeight + 10;
        if (p.x < -10) p.x = window.innerWidth + 10;
        if (p.x > window.innerWidth + 10) p.x = -10;

        const twinkle = 0.65 + 0.35 * Math.sin(t * 0.002 + p.phase);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.2);
        grad.addColorStop(0, `rgba(251, 245, 183, ${p.alpha * twinkle})`);
        grad.addColorStop(0.5, `rgba(212, 175, 55, ${p.alpha * 0.45 * twinkle})`);
        grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animId);
    };
  }, [isUnlocked, showFinalBackdrop]);

  const completeUnlock = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (typeof onUnlock === 'function') {
      onUnlock();
    }
    window.dispatchEvent(new CustomEvent('stella:unlocked'));
  }, [onUnlock]);

  // Choreograph Slow Smooth Cinematic Reveal: Typewriter -> Smooth Photo Crossfade -> 3-Photo Montage -> Exit
  useEffect(() => {
    if (phase === 'idle') return;

    if (phase === 'typing') {
      if (typedCount < TYPING_TITLE.length) {
        const t = window.setTimeout(() => {
          setTypedCount((prev) => prev + 1);
        }, 90);
        return () => window.clearTimeout(t);
      }
      const holdTimer = window.setTimeout(() => {
        setPhotoIndex(0);
        setPhase('slideshow');
      }, 650);
      return () => window.clearTimeout(holdTimer);
    }

    if (phase === 'slideshow') {
      if (photoIndex < CINEMATIC_PHOTOS.length - 1) {
        const nextPhotoTimer = window.setTimeout(() => {
          setPhotoIndex((prev) => prev + 1);
        }, 1650);
        return () => window.clearTimeout(nextPhotoTimer);
      }
      const collageTimer = window.setTimeout(() => {
        setPhase('collage');
      }, 1750);
      return () => window.clearTimeout(collageTimer);
    }

    if (phase === 'collage') {
      const exitTimer = window.setTimeout(() => {
        setPhase('exiting');
      }, 1450);
      return () => window.clearTimeout(exitTimer);
    }

    if (phase === 'exiting') {
      const openTimer = window.setTimeout(() => {
        completeUnlock();
      }, 750);
      return () => window.clearTimeout(openTimer);
    }
  }, [phase, typedCount, photoIndex, completeUnlock]);

  if (isUnlocked) {
    return null;
  }

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase !== 'idle' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const ry = ((xPct - 50) / 50) * 4;
    const rx = ((50 - yPct) / 50) * 3.5;
    setTilt({ rx, ry, mx: xPct, my: yPct, active: true });
  };

  const handleCardMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  };

  const blurTimerRef = useRef<number | null>(null);

  const emitBuddy = (detail: Record<string, unknown>) => {
    if (blurTimerRef.current) {
      window.clearTimeout(blurTimerRef.current);
      blurTimerRef.current = null;
    }
    window.dispatchEvent(new CustomEvent('stella:cursor-state', { detail }));
  };

  const handleFieldBlur = () => {
    if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
    blurTimerRef.current = window.setTimeout(() => {
      const active = document.activeElement;
      if (active === usernameInputRef.current || active === passwordInputRef.current) {
        return;
      }
      window.dispatchEvent(new CustomEvent('stella:cursor-state', { detail: { mode: 'idle' } }));
    }, 80);
  };

  const triggerError = (message: string, badUsername: boolean, badPassword: boolean) => {
    setErrorMessage(message);
    setUsernameError(badUsername);
    setPasswordError(badPassword);
    setShake(true);
    emitBuddy({ oopsUntil: performance.now() + 1000 });
    const id = window.setTimeout(() => {
      setShake(false);
    }, 650);
    timersRef.current.push(id);
  };

  const handleUsernameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      passwordInputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isUnlocked || phase !== 'idle') return;

    const cleanUsername = username.trim();
    const isUsernameEmpty = cleanUsername.length === 0;
    const isPasswordEmpty = password.length === 0;

    if (isUsernameEmpty && isPasswordEmpty) {
      triggerError('Please enter both username and password.', true, true);
      usernameInputRef.current?.focus();
      return;
    }

    if (isUsernameEmpty) {
      triggerError('Please enter your username.', true, false);
      usernameInputRef.current?.focus();
      return;
    }

    if (isPasswordEmpty) {
      triggerError('Please enter your password.', false, true);
      passwordInputRef.current?.focus();
      return;
    }

    const isUsernameValid = cleanUsername === VALID_USERNAME;
    const isPasswordValid = password === VALID_PASSWORD;

    if (isUsernameValid && isPasswordValid) {
      setShake(false);
      setUsernameError(false);
      setPasswordError(false);
      setErrorMessage('');
      emitBuddy({ mode: 'idle', peeking: false });
      setTypedCount(0);
      setPhotoIndex(0);
      setPhase('typing');
    } else if (!isUsernameValid && !isPasswordValid) {
      triggerError('Wrong username and password.', true, true);
    } else if (!isUsernameValid) {
      triggerError('Wrong username.', true, false);
      usernameInputRef.current?.focus();
    } else {
      triggerError('Wrong password.', false, true);
      passwordInputRef.current?.focus();
    }
  };

  return (
    <section
      data-login-gate="true"
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-20 overflow-hidden"
    >
      {/* Live 60fps Bokeh Stardust Canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full -z-10"
        aria-hidden="true"
      />

      {/* Ambient Glow */}
      <div
        className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[820px] h-[380px] sm:h-[820px] blur-3xl -z-10 transition-opacity duration-1000 ${
          showFinalBackdrop
            ? 'bg-gradient-to-br from-gold-400/25 via-amber-500/15 to-transparent opacity-100'
            : 'bg-gradient-to-br from-gold-500/15 via-amber-500/10 to-transparent opacity-80'
        }`}
      />

      {/* =================================================================
          FINAL 5 MINUTES AMBIENT BACKGROUND: HAPPY BIRTHDAY + QUOTES
          ================================================================= */}
      {phase === 'idle' && showFinalBackdrop && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden animate-cinematic-fade"
        >
          {/* Subtle Repeating Golden "Happy Birthday" Background Motif */}
          <div className="absolute inset-0 flex flex-col justify-between py-6 opacity-[0.09] select-none">
            <div className="flex justify-around text-4xl sm:text-6xl font-script text-gold-200 whitespace-nowrap">
              <span>Happy Birthday Stella</span>
              <span className="hidden md:inline">Happy Birthday</span>
              <span className="hidden lg:inline">Happy Birthday Stella</span>
            </div>
            <div className="flex justify-between px-8 text-5xl sm:text-7xl font-handwriting text-gold-300 whitespace-nowrap">
              <span>Happy Birthday</span>
              <span>Happy Birthday</span>
            </div>
            <div className="flex justify-around text-4xl sm:text-6xl font-script text-gold-200 whitespace-nowrap">
              <span className="hidden lg:inline">Happy Birthday Stella</span>
              <span>Happy Birthday</span>
              <span className="hidden md:inline">Happy Birthday Stella</span>
            </div>
          </div>

          {/* Floating Poetic Birthday Quotes Around the Screen */}
          {LAST_FIVE_MIN_QUOTES.map((quote) => (
            <div
              key={quote.text}
              style={{ animationDelay: quote.delay }}
              className={`absolute ${quote.posClass} px-3.5 py-2.5 rounded-2xl backdrop-blur-md bg-gold-500/[0.06] border border-gold-300/20 shadow-[0_8px_28px_rgba(0,0,0,0.4)] animate-ambient-drift`}
            >
              <p className="text-[11px] xl:text-xs font-serif italic text-gold-100/80 leading-relaxed">
                {quote.text}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* =================================================================
          LOGIN INTERFACE: COUNTDOWN + LEFT CLEAN PHOTO + RIGHT FORM
          ================================================================= */}
      {phase === 'idle' && (
        <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-6 sm:gap-7">
          <div
            ref={cardRef}
            onMouseMove={handleCardMouseMove}
            onMouseLeave={handleCardMouseLeave}
            style={{
              transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: tilt.active
                ? 'transform 120ms ease-out'
                : 'transform 500ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className={`relative w-full rounded-3xl overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-white/[0.09] via-black/65 to-black/85 border shadow-[0_32px_90px_rgba(0,0,0,0.88),inset_0_1px_1px_rgba(255,255,255,0.28)] grid grid-cols-1 md:grid-cols-2 ${
              shake
                ? 'border-red-500/80 shadow-[0_0_38px_rgba(239,68,68,0.45)] animate-shake'
                : 'border-gold-300/35 hover:border-gold-300/60'
            }`}
          >
            {/* Cursor-Reactive Glass Spotlight Sheen */}
            <div
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{
                opacity: tilt.active ? 1 : 0,
                background: `radial-gradient(480px circle at ${tilt.mx}% ${tilt.my}%, rgba(251, 245, 183, 0.13), transparent 60%)`,
              }}
            />

            {/* Top Specular Glass Line */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-gold-200/85 to-transparent z-30" />

            {/* LEFT BOX: STELLA'S PHOTO (CLEAN, NO SQUARE BOX OVERLAY) */}
            <div className="relative min-h-[300px] sm:min-h-[360px] md:min-h-[430px] overflow-hidden bg-black/60 border-b md:border-b-0 md:border-r border-gold-400/20 group select-none">
              <img
                src={PHOTO_CONFIG.heroPhoto}
                alt="Stella"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                className="absolute inset-0 w-full h-full object-cover object-[center_22%] select-none transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            {/* RIGHT BOX: USERNAME & PASSWORD LOGIN INTERFACE */}
            <div className="relative z-10 p-7 sm:p-10 flex flex-col justify-center bg-black/35 backdrop-blur-xl">
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                {/* Username Field */}
                <div>
                  <label
                    htmlFor="stella-username"
                    className="block text-xs font-sans uppercase tracking-[0.2em] text-gold-200/85 mb-2"
                  >
                    Username
                  </label>
                  <div className="relative group/field">
                    <User
                      size={16}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                        usernameError
                          ? 'text-red-400'
                          : 'text-gold-300/75 group-focus-within/field:text-gold-200'
                      }`}
                    />
                    <input
                      ref={usernameInputRef}
                      id="stella-username"
                      type="text"
                      value={username}
                      onFocus={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        emitBuddy({
                          mode: 'username',
                          rect: { right: r.right, top: r.top },
                        });
                      }}
                      onBlur={handleFieldBlur}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (usernameError) setUsernameError(false);
                        if (errorMessage) setErrorMessage('');
                        const r = e.currentTarget.getBoundingClientRect();
                        emitBuddy({
                          mode: 'username',
                          keystroke: performance.now(),
                          rect: { right: r.right, top: r.top },
                        });
                      }}
                      onKeyDown={handleUsernameKeyDown}
                      placeholder="Enter username"
                      enterKeyHint="next"
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`w-full pl-10 pr-4 py-3.5 rounded-xl bg-black/55 backdrop-blur-md border focus:outline-none focus:ring-2 text-sm text-white placeholder:text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all ${
                        usernameError
                          ? 'border-red-400/80 focus:border-red-400 focus:ring-red-400/25'
                          : 'border-gold-400/30 focus:border-gold-300 focus:ring-gold-400/25'
                      }`}
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <label
                    htmlFor="stella-password"
                    className="block text-xs font-sans uppercase tracking-[0.2em] text-gold-200/85 mb-2"
                  >
                    Password
                  </label>
                  <div className="relative group/field">
                    <Lock
                      size={16}
                      className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                        passwordError
                          ? 'text-red-400'
                          : 'text-gold-300/75 group-focus-within/field:text-gold-200'
                      }`}
                    />
                    <input
                      ref={passwordInputRef}
                      id="stella-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onFocus={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        emitBuddy({
                          mode: 'password',
                          peeking: showPassword,
                          rect: { right: r.right, top: r.top },
                        });
                      }}
                      onBlur={handleFieldBlur}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError(false);
                        if (errorMessage) setErrorMessage('');
                        const r = e.currentTarget.getBoundingClientRect();
                        emitBuddy({
                          mode: 'password',
                          peeking: showPassword,
                          keystroke: performance.now(),
                          rect: { right: r.right, top: r.top },
                        });
                      }}
                      placeholder="Enter password"
                      enterKeyHint="done"
                      autoComplete="off"
                      className={`w-full pl-10 pr-11 py-3.5 rounded-xl bg-black/55 backdrop-blur-md border focus:outline-none focus:ring-2 text-sm text-white placeholder:text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-all ${
                        passwordError
                          ? 'border-red-400/80 focus:border-red-400 focus:ring-red-400/25'
                          : 'border-gold-400/30 focus:border-gold-300 focus:ring-gold-400/25'
                      }`}
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        const next = !showPassword;
                        setShowPassword(next);
                        emitBuddy({ mode: 'password', peeking: next });
                      }}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-gold-200 transition-colors p-1"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Field-Specific Error Message (No password clue) */}
                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-400/35 text-xs text-red-300 font-medium animate-fade-in"
                  >
                    <AlertCircle size={15} className="shrink-0 text-red-400" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  className="btn-gold relative overflow-hidden w-full py-3.5 px-6 rounded-xl flex items-center justify-center gap-2.5 text-sm sm:text-base tracking-wide uppercase font-cinzel cursor-pointer group/btn"
                >
                  <KeyRound size={17} className="transition-transform duration-300 group-hover/btn:rotate-[-12deg]" />
                  <span>Unlock Surprise</span>
                </button>
              </form>
            </div>
          </div>

          {/* Frosted-Glass Countdown right on the Login Page */}
          <CountdownTimer
            compact
            className="max-w-2xl"
            previewLastFiveMinutes={isUrlPreview}
            onLastFiveMinutesChange={handleLastFiveStatus}
          />
        </div>
      )}

      {/* =================================================================
          SLOW CINEMATIC INTRO: TYPEWRITER + SMOOTH PHOTO REEL (NO TEXT BELOW)
          ================================================================= */}
      {phase !== 'idle' && (
        <div
          onClick={completeUnlock}
          className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-5 py-8 text-center bg-[#040407]/96 backdrop-blur-2xl cursor-pointer transition-all duration-700 ease-in-out animate-cinematic-fade ${
            phase === 'exiting' ? 'opacity-0 scale-105' : 'opacity-100 scale-100'
          }`}
        >
          {/* Cinema Letterbox Bars */}
          <div className="pointer-events-none fixed inset-x-0 top-0 h-10 sm:h-12 bg-gradient-to-b from-black via-black/90 to-transparent" />
          <div className="pointer-events-none fixed inset-x-0 bottom-0 h-10 sm:h-12 bg-gradient-to-t from-black via-black/90 to-transparent" />

          {/* Typed "Happy Birthday Stella" Heading (No Circles) */}
          <div className="relative z-10 mb-7 sm:mb-9">
            <h2 className="text-4xl sm:text-6xl md:text-7xl font-handwriting font-bold gold-metallic-text tracking-wide min-h-[1.25em] drop-shadow-[0_8px_28px_rgba(212,175,55,0.45)]">
              <span>{TYPING_TITLE.slice(0, typedCount)}</span>
              {phase === 'typing' && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[3px] h-[0.85em] ml-1.5 align-middle bg-gold-200 animate-pulse"
                />
              )}
            </h2>

            {typedCount >= TYPING_TITLE.length && (
              <div className="w-48 sm:w-72 mx-auto h-[2px] mt-3 bg-gradient-to-r from-transparent via-gold-300 to-transparent animate-cinematic-sweep" />
            )}
          </div>

          {/* Stage 2: Slow Silky Crossfade of Mehandi, Car & Login Photos (Portrait 9:16 Framing, No Text Below) */}
          {phase === 'slideshow' && (
            <div className="relative z-10 w-[220px] sm:w-[270px] md:w-[300px] max-h-[65vh]">
              <div className="relative aspect-[9/16] w-full rounded-2xl overflow-hidden border border-gold-300/45 shadow-[0_28px_80px_rgba(0,0,0,0.92),0_0_45px_rgba(212,175,55,0.2)] bg-black">
                {CINEMATIC_PHOTOS.map((photo, idx) => {
                  const isActive = idx === photoIndex;
                  return (
                    <div
                      key={photo.src}
                      className={`absolute inset-0 transition-all duration-[1100ms] ease-in-out ${
                        isActive ? 'opacity-100 scale-100' : 'opacity-0 scale-105'
                      }`}
                    >
                      {/* Soft ambient blurred fill so tall 9:20 car photo never shows harsh black bars */}
                      <img
                        src={photo.src}
                        alt=""
                        aria-hidden="true"
                        className={`absolute inset-0 w-full h-full object-cover blur-2xl opacity-45 scale-110 ${
                          photo.isBW ? 'bw-authentic' : ''
                        }`}
                      />
                      <img
                        src={photo.src}
                        alt={`Stella ${idx + 1}`}
                        className={`relative z-10 w-full h-full object-contain object-center ${
                          photo.isBW ? 'bw-authentic' : ''
                        }`}
                      />
                    </div>
                  );
                })}
                <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/25 via-transparent to-black/15" />
              </div>
            </div>
          )}

          {/* Stage 3: Final Slow Reveal of All 3 Photos Together (Portrait 9:16 Framing, No Text Below) */}
          {(phase === 'collage' || phase === 'exiting') && (
            <div className="relative z-10 w-full max-w-3xl animate-flash-all">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
                {CINEMATIC_PHOTOS.map((photo, idx) => (
                  <div
                    key={photo.src}
                    className="relative aspect-[9/16] max-h-[58vh] w-full rounded-2xl overflow-hidden border border-gold-300/40 shadow-[0_18px_45px_rgba(0,0,0,0.88)] bg-black"
                  >
                    <img
                      src={photo.src}
                      alt=""
                      aria-hidden="true"
                      className={`absolute inset-0 w-full h-full object-cover blur-xl opacity-40 scale-110 ${
                        photo.isBW ? 'bw-authentic' : ''
                      }`}
                    />
                    <img
                      src={photo.src}
                      alt={`Stella ${idx + 1}`}
                      className={`relative z-10 w-full h-full object-contain object-center ${
                        photo.isBW ? 'bw-authentic' : ''
                      }`}
                    />
                    <div className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
