import React from 'react';
import { Heart, ExternalLink } from 'lucide-react';
import { PHOTO_CONFIG } from '../config/photos';
import { InstagramIcon } from './InstagramIcon';
import { CountdownTimer } from './CountdownTimer';

interface HeroSceneProps {
  onExploreSurprise: () => void;
}

export const HeroScene: React.FC<HeroSceneProps> = () => {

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
        <CountdownTimer className="max-w-2xl" />
      </div>

      {/* =========================================================================
          SCENE 2: BIRTHDAY REVEAL (PORTRAIT, WISH)
          ========================================================================= */}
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
  </div>
);
};
