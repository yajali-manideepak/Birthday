import React, { useState, useEffect, useRef } from 'react';
import { ParticleBackground } from './components/ParticleBackground';
import { SecretLock } from './components/SecretLock';
import { CinematicIntroTransition } from './components/CinematicIntroTransition';
import { CalendarScene } from './components/CalendarScene';
import { BirthdayCakeScene } from './components/BirthdayCakeScene';
import { BouquetScene } from './components/BouquetScene';
import { PortraitScene } from './components/PortraitScene';
import { MemoriesScene } from './components/MemoriesScene';
import { TheFeelingScene } from './components/TheFeelingScene';
import { LetterScene } from './components/LetterScene';
import { FutureWishesScene } from './components/FutureWishesScene';
import { BirthdayRevealScene } from './components/BirthdayRevealScene';
import { FinalScene } from './components/FinalScene';
import { LightboxModal } from './components/LightboxModal';
import { CustomCursor } from './components/CustomCursor';
import { ScrollReveal } from './components/ScrollReveal';
import { GalleryPhoto } from './config/photos';

const STORY_CHAPTERS = [
  { id: 'calendar-section', label: 'The day it began' },
  { id: 'birthday-cake-section', label: 'The celebration' },
  { id: 'memories-section', label: 'Our memories' },
  { id: 'feeling-section', label: 'A little feeling' },
  { id: 'portrait-section', label: 'A portrait of you' },
  { id: 'letter-section', label: 'A letter for you' },
  { id: 'future-section', label: 'Your next chapter' },
  { id: 'birthday-reveal-section', label: 'A birthday reveal' },
  { id: 'final-section', label: 'The finale' },
];

export function App() {
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [showBouquetIntro, setShowBouquetIntro] = useState<boolean>(false);
  const [showCinematicIntro, setShowCinematicIntro] = useState<boolean>(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const journeyRef = useRef<HTMLDivElement | null>(null);
  const scrollBarRef = useRef<HTMLDivElement | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const fadeAudioToRef = useRef<((target: number, durationMs?: number) => void) | null>(null);

  // Silent, zero-UI pleasant background music: soft while typing password, swells up after unlock
  useEffect(() => {
    const audio = bgAudioRef.current;
    if (!audio) return;

    const LOGIN_VOLUME = 0.06;
    let fadeTimer = 0;
    let started = false;

    const fadeTo = (target: number, durationMs = 1400) => {
      window.clearInterval(fadeTimer);
      const startVol = audio.volume;
      const steps = Math.max(1, Math.round(durationMs / 60));
      let count = 0;
      fadeTimer = window.setInterval(() => {
        if (!audio) {
          window.clearInterval(fadeTimer);
          return;
        }
        count++;
        const ratio = Math.min(1, count / steps);
        audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * ratio));
        if (ratio >= 1) {
          window.clearInterval(fadeTimer);
        }
      }, 60);
    };

    fadeAudioToRef.current = fadeTo;

    const tryStart = () => {
      if (started && !audio.paused) return;
      audio.loop = true;
      const isAlreadyPastLogin =
        rootRef.current?.getAttribute('data-story-chapter') !== 'login';
      const initialTarget = isAlreadyPastLogin ? 0.68 : LOGIN_VOLUME;

      const promise = audio.play();
      if (promise && typeof promise.then === 'function') {
        promise
          .then(() => {
            if (!started) {
              started = true;
              audio.volume = 0;
              fadeTo(initialTarget, 2400);
            }
            cleanupGestureListeners();
          })
          .catch(() => {
            // Browser blocked autoplay until first user gesture; retry silently on interaction
          });
      } else {
        started = true;
        audio.volume = 0;
        fadeTo(initialTarget, 2400);
        cleanupGestureListeners();
      }
    };

    const cleanupGestureListeners = () => {
      window.removeEventListener('pointerdown', tryStart, true);
      window.removeEventListener('touchstart', tryStart, true);
      window.removeEventListener('keydown', tryStart, true);
      window.removeEventListener('click', tryStart, true);
    };

    // Attempt immediate soft playback on open
    tryStart();

    // Fallback for strict autoplay policies (starts seamlessly on first interaction)
    window.addEventListener('pointerdown', tryStart, true);
    window.addEventListener('touchstart', tryStart, true);
    window.addEventListener('keydown', tryStart, true);
    window.addEventListener('click', tryStart, true);

    return () => {
      window.clearInterval(fadeTimer);
      fadeAudioToRef.current = null;
      cleanupGestureListeners();
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const updateScrollBar = () => {
      rafId = 0;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      if (scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollBar);
      }
    };

    updateScrollBar();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!isUnlocked) return;

    const chapterObserver = new IntersectionObserver(
      (entries) => {
        const activeEntry = entries.find((entry) => entry.isIntersecting);
        if (!activeEntry) return;
        const chapterIndex = STORY_CHAPTERS.findIndex(
          (chapter) => chapter.id === activeEntry.target.id
        );
        if (chapterIndex >= 0) {
          const val = String(chapterIndex);
          rootRef.current?.setAttribute('data-story-chapter', val);
          journeyRef.current?.setAttribute('data-story-chapter', val);
        }
      },
      { rootMargin: '-44% 0px -44% 0px', threshold: 0 }
    );

    STORY_CHAPTERS.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section) chapterObserver.observe(section);
    });

    return () => chapterObserver.disconnect();
  }, [isUnlocked]);

  const handleAuthSuccess = () => {
    const audio = bgAudioRef.current;
    if (audio) {
      audio.loop = true;
      if (audio.paused) {
        audio.volume = 0.06;
        audio.play().catch(() => {});
      }
      fadeAudioToRef.current?.(0.68, 2200);
    }
    setShowBouquetIntro(true);
  };

  const handleCompleteBouquetIntro = () => {
    setShowBouquetIntro(false);
    setShowCinematicIntro(true);
  };

  const handleRevealUnlockedPage = () => {
    setIsUnlocked(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleCompleteCinematicIntro = () => {
    setShowCinematicIntro(false);
    window.dispatchEvent(new CustomEvent('stella:unlocked'));
  };

  const handleOpenLightbox = (photo: GalleryPhoto) => {
    setSelectedPhoto(photo);
  };

  const handleCloseLightbox = () => {
    setSelectedPhoto(null);
  };

  const handleReplay = () => {
    rootRef.current?.setAttribute('data-story-chapter', '0');
    journeyRef.current?.setAttribute('data-story-chapter', '0');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      ref={rootRef}
      onDragStart={(e) => e.preventDefault()}
      className="stella-cinematic relative min-h-screen text-white selection:bg-gold-500/30 selection:text-gold-200 overflow-x-hidden"
      data-story-chapter={isUnlocked ? '0' : 'login'}
    >
      <div className="cinema-atmosphere" aria-hidden="true" />
      {/* Invisible looping background audio (zero UI, zero skip/controls) */}
      <audio
        ref={bgAudioRef}
        src="/assets/audio/bg-music.mp3"
        autoPlay
        loop
        preload="auto"
        playsInline
        aria-hidden="true"
        className="hidden"
      />
      {/* Luxury Golden Scroll Progress Bar (GPU transform, zero scroll re-renders) */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-black/40">
        <div
          ref={scrollBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-gold-500 via-amber-300 to-yellow-200 shadow-[0_0_12px_rgba(212,175,55,0.85)] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Interactive Luxury Animated Cursor with Rings & Stardust */}
      <CustomCursor />

      {/* Dynamic Golden Particle Field & Stardust */}
      <ParticleBackground />

      {/* Main Continuous Journey */}
      <main className="journey-main relative z-10">
        {!isUnlocked && !showBouquetIntro && !showCinematicIntro && (
          /* Interface 1: Split Login Gate + Countdown (nothing after login is visible until unlocked) */
          <SecretLock onAuthSuccess={handleAuthSuccess} />
        )}

        {isUnlocked && (
          <div ref={journeyRef} className="story-journey animate-portal-arrive space-y-4" data-story-chapter="0">
            {/* Post-Login Starts Directly from Scene 3: Calendar Interaction */}
            <ScrollReveal direction="up" delay={100}>
              <CalendarScene />
            </ScrollReveal>

            {/* Interactive Birthday Cake Celebration (3D Hall & Cake Cutting) */}
            <ScrollReveal direction="left" delay={90}>
              <BirthdayCakeScene />
            </ScrollReveal>

            {/* Scene 8: Our Memories */}
            <ScrollReveal direction="up" delay={120}>
              <MemoriesScene onOpenLightbox={handleOpenLightbox} />
            </ScrollReveal>

            {/* Scene 9: The Feeling */}
            <ScrollReveal direction="right" delay={90}>
              <TheFeelingScene />
            </ScrollReveal>

            {/* Interactive Dot-Matrix Portrait (right before the envelope letter) */}
            <ScrollReveal direction="up" delay={100}>
              <PortraitScene />
            </ScrollReveal>

            {/* Scene 10: Personal Message (Envelope) */}
            <ScrollReveal direction="up" delay={110}>
              <LetterScene />
            </ScrollReveal>

            {/* Scene 11: Wishes For Her Future */}
            <ScrollReveal direction="left" delay={90}>
              <FutureWishesScene />
            </ScrollReveal>

            {/* Romantic Animated Birthday Reveal (right before Finale / Recap) */}
            <ScrollReveal direction="up" delay={100}>
              <BirthdayRevealScene />
            </ScrollReveal>

            {/* Scene 12 & Finale: Final Tribute & Replay */}
            <ScrollReveal direction="up" delay={130}>
              <FinalScene onReplay={handleReplay} />
            </ScrollReveal>
          </div>
        )}
      </main>

      {/* Glowing 3D Flower Bouquet Intro (right after password, before image slideshow) */}
      {showBouquetIntro && (
        <BouquetScene onContinue={handleCompleteBouquetIntro} />
      )}

      {/* Volumetric 3D Cinema Intro + Split-Curtain Navigation Transition */}
      {showCinematicIntro && (
        <CinematicIntroTransition
          onRevealPage={handleRevealUnlockedPage}
          onComplete={handleCompleteCinematicIntro}
        />
      )}

      {/* High-Resolution Lightbox Modal */}
      {selectedPhoto && (
        <LightboxModal
          isOpen={Boolean(selectedPhoto)}
          onClose={handleCloseLightbox}
          imageSrc={selectedPhoto.src}
          videoSrc={selectedPhoto.videoSrc}
          title={selectedPhoto.title}
          caption={selectedPhoto.caption}
          isBlackAndWhite={selectedPhoto.isBlackAndWhite}
        />
      )}
    </div>
  );
}

export default App;
