import React, { useState, useEffect } from 'react';
import { Heart, ExternalLink } from 'lucide-react';
import { PHOTO_CONFIG } from '../config/photos';
import { InstagramIcon } from './InstagramIcon';
import { SecretLock } from './SecretLock';

interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
}

interface HeroSceneProps {
  onExploreSurprise: () => void;
  isUnlocked: boolean;
  onUnlock: () => void;
}

export const HeroScene: React.FC<HeroSceneProps> = ({
  onExploreSurprise,
  isUnlocked,
  onUnlock,
}) => {
  const [timeLeft, setTimeLeft] = useState<CountdownTime>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isToday: false,
  });

  // Calculate dynamic countdown to December 30th
  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      let targetDate = new Date(currentYear, 11, 30, 0, 0, 0); // Month is 0-indexed (11 = Dec)

      // Check if today is Dec 30
      if (now.getMonth() === 11 && now.getDate() === 30) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isToday: true });
        return;
      }

      // If already past Dec 30 this year, set target to next year's Dec 30
      if (now.getTime() > targetDate.getTime()) {
        targetDate = new Date(currentYear + 1, 11, 30, 0, 0, 0);
      }

      const diff = targetDate.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({ days, hours, minutes, seconds, isToday: false });
    };

    calculateCountdown();
    const timer = setInterval(calculateCountdown, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div id="hero-section" className="relative min-h-screen flex flex-col justify-between items-center text-center px-4 py-12 md:py-20 z-10">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[600px] h-[350px] sm:h-[600px] bg-gradient-to-br from-gold-600/15 via-gold-500/10 to-transparent rounded-full blur-3xl pointer-events-none -z-10" />

      {/* Top intro decorative line */}
      <div className="flex items-center gap-3 text-gold-300/90 tracking-wide text-xl sm:text-2xl font-handwriting pt-4 animate-fade-in">
        <span className="w-8 sm:w-16 h-[1px] bg-gradient-to-r from-transparent to-gold-400/60" />
        <span className="flex items-center gap-1.5 font-semibold drop-shadow-[0_4px_14px_rgba(212,175,55,0.35)]">
          Happy Birthday Stella
        </span>
        <span className="w-8 sm:w-16 h-[1px] bg-gradient-to-l from-transparent to-gold-400/60" />
      </div>

      {/* =========================================================================
          SCENE 1: CINEMATIC OPENING (STELLA, 30 • 12 • 2006, COUNTDOWN)
          ========================================================================= */}
      <div className="flex flex-col items-center my-auto max-w-4xl">
        {/* Luxury Editorial Gold Stella Heading */}
        <div className="relative group my-4">
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <span className="text-gold-400/70 text-lg sm:text-2xl select-none">✦</span>
            <h1 className="text-7xl sm:text-8xl md:text-9xl lg:text-[10.5rem] font-script font-normal tracking-wide select-none gold-metallic-text drop-shadow-[0_14px_32px_rgba(212,175,55,0.45)] transition-transform duration-700 group-hover:scale-[1.02] px-4 py-1">
              Stella
            </h1>
            <span className="text-gold-400/70 text-lg sm:text-2xl select-none">✦</span>
          </div>

          {/* Under-glow reflection line */}
          <div className="w-3/4 mx-auto h-0.5 bg-gradient-to-r from-transparent via-gold-400 to-transparent opacity-75 blur-[1px] mt-1" />
        </div>

        {/* Date of Birth */}
        <p className="text-lg sm:text-2xl md:text-3xl font-serif text-gold-200/90 tracking-[0.35em] font-light mt-2 mb-4">
          30 • 12 • 2006
        </p>

        {/* Clickable Instagram Handle (@miss_photophile30) */}
        <a
          href={PHOTO_CONFIG.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open @miss_photophile30 on Instagram"
          className="inline-flex items-center gap-2.5 mb-7 px-5 py-2 rounded-full backdrop-blur-md bg-white/[0.07] hover:bg-gold-500/20 border border-gold-400/40 hover:border-gold-300 text-gold-100 hover:text-white shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] transition-all duration-300 hover:-translate-y-0.5 cursor-pointer group"
        >
          <InstagramIcon size={17} className="text-gold-300 group-hover:scale-110 transition-transform" />
          <span className="font-sans text-sm sm:text-base font-medium tracking-wider underline decoration-gold-400/40 underline-offset-4 group-hover:decoration-gold-200">
            {PHOTO_CONFIG.instagram}
          </span>
          <ExternalLink size={14} className="text-gold-300/80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>

        {/* Dynamic Birthday Countdown */}
        <div className="relative rounded-3xl p-5 sm:p-8 max-w-2xl w-full mx-auto backdrop-blur-2xl bg-gradient-to-b from-white/[0.09] via-gold-500/[0.04] to-black/65 border border-gold-300/35 shadow-[0_24px_65px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.28)] overflow-hidden">
          {/* Subtle top specular glass reflection */}
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-200/80 to-transparent" />
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-32 bg-gold-300/10 rounded-full blur-2xl" />

          {timeLeft.isToday ? (
            <div className="py-4 relative z-10">
              <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif text-gold-300 animate-pulse font-bold">
                🎉 TODAY IS THE SPECIAL DAY! 🎉
              </h3>
              <p className="text-gold-200/80 mt-2 font-light">
                Wishing the most wonderful birthday to Stella!
              </p>
            </div>
          ) : (
            <div className="relative z-10">
              <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
                {[
                  { label: 'Days', value: timeLeft.days, highlight: false },
                  { label: 'Hours', value: timeLeft.hours, highlight: false },
                  { label: 'Minutes', value: timeLeft.minutes, highlight: false },
                  { label: 'Seconds', value: timeLeft.seconds, highlight: true },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="relative flex flex-col items-center justify-center py-3 px-2 sm:py-4 sm:px-3 rounded-2xl bg-gradient-to-b from-white/[0.11] via-black/35 to-black/65 backdrop-blur-md border border-white/15 ring-1 ring-inset ring-gold-300/20 shadow-[0_10px_25px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] overflow-hidden"
                  >
                    {/* Split-flap glass crease */}
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/45 border-b border-white/10" />
                    <span
                      className={`relative text-2xl sm:text-4xl md:text-5xl font-serif font-bold tabular-nums tracking-tight drop-shadow-[0_2px_12px_rgba(245,222,76,0.35)] ${
                        unit.highlight ? 'text-gold-200' : 'gold-gradient-text'
                      }`}
                    >
                      {String(unit.value).padStart(2, '0')}
                    </span>
                    <span className="mt-2 px-2 py-0.5 rounded-full bg-gold-500/10 border border-gold-400/25 text-[9px] sm:text-[11px] font-sans font-medium tracking-[0.2em] text-gold-200/85 uppercase">
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>

              <p className="mt-5 text-xs sm:text-sm text-gold-200/80 font-serif italic tracking-wide">
                "Counting every moment until your special day..."
              </p>
            </div>
          )}
        </div>

        {/* Secret Passcode Gate (Code: 301206) */}
        <SecretLock onUnlock={onUnlock} isUnlocked={isUnlocked} />
      </div>

      {/* =========================================================================
          SCENE 2: BIRTHDAY REVEAL (PORTRAIT, WISH, SURPRISE BUTTON)
          Revealed only after entering secret passcode 301206
          ========================================================================= */}
      {isUnlocked && (
        <div id="birthday-reveal" className="flex flex-col items-center mt-12 sm:mt-16 w-full max-w-5xl animate-fade-in">

          <div id="portrait-section" className="flex flex-col items-center max-w-3xl w-full">
            <div className="w-16 h-1 bg-gradient-to-r from-transparent via-gold-400 to-transparent my-6" />

            <h2 className="text-4xl sm:text-6xl md:text-7xl font-handwriting font-bold text-white tracking-wide drop-shadow-[0_6px_18px_rgba(212,175,55,0.28)]">
              Happy Birthday
            </h2>

        <h3 className="text-2xl sm:text-4xl font-serif text-gold-300 italic flex items-center gap-2 mt-2">
          My Dear Mam
          <Heart size={24} className="fill-red-500/90 text-red-500 animate-pulse inline-block" />
        </h3>

        {/* Stella's Primary Hero Portrait Frame */}
        <div className="relative my-8 sm:my-12 group">
          {/* Glowing Aura Rings */}
          <div className="absolute -inset-3 sm:-inset-4 rounded-full bg-gradient-to-tr from-gold-600 via-amber-500 to-gold-300 opacity-40 blur-xl group-hover:opacity-75 transition-opacity duration-700 animate-pulse-glow" />
          <div className="absolute -inset-1 rounded-full border border-gold-300/60 animate-spin-slow pointer-events-none" />

          {/* Portrait Container */}
          <div className="relative w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 rounded-full overflow-hidden p-1.5 bg-gradient-to-b from-gold-300 via-gold-600 to-amber-900 shadow-2xl">
            <div className="w-full h-full rounded-full overflow-hidden bg-black/60 relative">
              <img
                src={PHOTO_CONFIG.heroPhoto}
                alt="Stella"
                className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
              />
              {/* Subtle glass reflection overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-white/10 pointer-events-none" />
            </div>
          </div>

          {/* Floating badge */}
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 glass-luxury px-4 py-1.5 rounded-full border border-gold-400/40 flex items-center gap-1.5 shadow-lg backdrop-blur-md">
            <Heart size={12} className="fill-red-500/80 text-red-500" />
            <span className="text-xs font-serif text-gold-200 tracking-wider font-semibold">
              The Birthday Star
            </span>
          </div>
        </div>

        {/* Instagram Handle */}
        <a
          href={PHOTO_CONFIG.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open @miss_photophile30 on Instagram"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-medium text-gold-100 hover:text-white transition-all py-2 px-5 rounded-full backdrop-blur-md bg-white/[0.07] hover:bg-gold-500/20 border border-gold-400/40 hover:border-gold-300 shadow-[0_8px_24px_rgba(0,0,0,0.4)] cursor-pointer group"
        >
          <InstagramIcon size={16} className="text-gold-300 group-hover:scale-110 transition-transform" />
          <span className="tracking-wider underline decoration-gold-400/40 underline-offset-4 group-hover:decoration-gold-200">{PHOTO_CONFIG.instagram}</span>
          <ExternalLink size={13} className="text-gold-300/80" />
        </a>
      </div>
    </div>
  )}
</div>
);
};
