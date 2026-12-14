import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Lock, User, KeyRound, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { PHOTO_CONFIG } from '../config/photos';
import { CountdownTimer } from './CountdownTimer';

interface SecretLockProps {
  onAuthSuccess: () => void;
}

const VALID_USERNAME = 'miss_photophile30';
const VALID_PASSWORD = 'stella@301206';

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

export const SecretLock: React.FC<SecretLockProps> = ({ onAuthSuccess }) => {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [shake, setShake] = useState<boolean>(false);
  const [usernameError, setUsernameError] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isLeaving, setIsLeaving] = useState<boolean>(false);

  const isUrlPreview =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'last5min';
  const [isLastFiveMinutes, setIsLastFiveMinutes] = useState<boolean>(false);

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

  // Preload curated cinematic photos immediately on mount
  useEffect(() => {
    ['/assets/presents/mehandi.jpg', PHOTO_CONFIG.carMemoryPhoto, PHOTO_CONFIG.heroPhoto].forEach(
      (src) => {
        const img = new Image();
        img.src = src;
      }
    );
  }, []);

  const handleLastFiveStatus = useCallback((active: boolean) => {
    setIsLastFiveMinutes(active);
  }, []);

  const showFinalBackdrop = isUrlPreview || isLastFiveMinutes;

  // Ambient 60fps floating gold stardust canvas behind the intro login
  useEffect(() => {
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
  }, [showFinalBackdrop]);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isLeaving || !cardRef.current) return;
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
    if (isLeaving) return;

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
      setIsLeaving(true);
      const t = window.setTimeout(() => {
        onAuthSuccess();
      }, 280);
      timersRef.current.push(t);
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
      {showFinalBackdrop && (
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
      <div
        className={`login-entry relative z-10 w-full max-w-5xl flex flex-col items-center gap-6 sm:gap-7 transition-all duration-300 ${
          isLeaving ? 'opacity-0 scale-95 blur-sm' : 'opacity-100 scale-100'
        }`}
      >
          <div className="login-title-block animate-cinematic-text">
            <h1>Happy Birthday <span>Stella</span></h1>
            <p>A little journey, made just for you.</p>
          </div>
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
            className={`login-feature-card relative w-full rounded-3xl overflow-hidden backdrop-blur-2xl bg-gradient-to-br from-white/[0.09] via-black/65 to-black/85 border shadow-[0_32px_90px_rgba(0,0,0,0.88),inset_0_1px_1px_rgba(255,255,255,0.28)] grid grid-cols-1 md:grid-cols-2 ${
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
            <div className="login-portrait relative min-h-[300px] sm:min-h-[360px] md:min-h-[500px] overflow-hidden bg-black/60 border-b md:border-b-0 md:border-r border-gold-400/20 group select-none">
              <img
                src={PHOTO_CONFIG.heroPhoto}
                alt="Stella"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                className="absolute inset-0 w-full h-full object-cover object-[center_22%] select-none transition-transform duration-700 group-hover:scale-105"
              />
            </div>

            {/* RIGHT BOX: USERNAME & PASSWORD LOGIN INTERFACE */}
            <div className="login-form-panel relative z-10 p-7 sm:p-10 flex flex-col justify-center bg-black/35 backdrop-blur-xl">
              <div className="login-form-heading">
                <span>YOUR INVITATION</span>
                <h2>Sign in to begin</h2>
              </div>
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
                  <span>Login</span>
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
    </section>
  );
};
