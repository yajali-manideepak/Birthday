import React, { useState, useEffect } from 'react';
import { ParticleBackground } from './components/ParticleBackground';
import { SecretLock } from './components/SecretLock';
import { CinematicIntroTransition } from './components/CinematicIntroTransition';
import { CalendarScene } from './components/CalendarScene';
import { BirthdayCakeScene } from './components/BirthdayCakeScene';
import { MemoriesScene } from './components/MemoriesScene';
import { TheFeelingScene } from './components/TheFeelingScene';
import { LetterScene } from './components/LetterScene';
import { FutureWishesScene } from './components/FutureWishesScene';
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
  { id: 'letter-section', label: 'A letter for you' },
  { id: 'future-section', label: 'Your next chapter' },
  { id: 'final-section', label: 'The finale' },
];

export function App() {
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [showCinematicIntro, setShowCinematicIntro] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [activeChapter, setActiveChapter] = useState<number>(0);

  useEffect(() => {
    const handleScroll = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (total > 0) {
        setScrollProgress((window.scrollY / total) * 100);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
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
        if (chapterIndex >= 0) setActiveChapter(chapterIndex);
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
    setActiveChapter(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      onDragStart={(e) => e.preventDefault()}
      className="stella-cinematic relative min-h-screen text-white selection:bg-gold-500/30 selection:text-gold-200 overflow-x-hidden"
      data-story-chapter={isUnlocked ? activeChapter : 'login'}
    >
      <div className="cinema-atmosphere" aria-hidden="true" />
      {/* Luxury Golden Scroll Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none bg-black/40">
        <div
          className="h-full bg-gradient-to-r from-gold-500 via-amber-300 to-yellow-200 shadow-[0_0_12px_rgba(212,175,55,0.85)] transition-all duration-100 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Interactive Luxury Animated Cursor with Rings & Stardust */}
      <CustomCursor />

      {/* Dynamic Golden Particle Field & Stardust */}
      <ParticleBackground />

      {/* Main Continuous Journey */}
      <main className="journey-main relative z-10">
        {!isUnlocked && !showCinematicIntro && (
          /* Interface 1: Split Login Gate + Countdown (nothing after login is visible until unlocked) */
          <SecretLock onAuthSuccess={handleAuthSuccess} />
        )}

        {isUnlocked && (
          <div className="story-journey animate-portal-arrive space-y-4" data-story-chapter={activeChapter}>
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

            {/* Scene 10: Personal Message */}
            <ScrollReveal direction="up" delay={110}>
              <LetterScene />
            </ScrollReveal>

            {/* Scene 11: Wishes For Her Future */}
            <ScrollReveal direction="left" delay={90}>
              <FutureWishesScene />
            </ScrollReveal>

            {/* Scene 12 & Finale: Final Tribute & Replay */}
            <ScrollReveal direction="up" delay={130}>
              <FinalScene onReplay={handleReplay} />
            </ScrollReveal>
          </div>
        )}
      </main>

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
