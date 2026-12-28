import React, { useEffect, useState, useRef } from 'react';

interface BouquetSceneProps {
  onContinue: () => void;
}

export const BouquetScene: React.FC<BouquetSceneProps> = ({ onContinue }) => {
  const [exiting, setExiting] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    // Automatically crossfade into her cinematic image slideshow after the full bouquet reveal
    const autoTimer = window.setTimeout(() => {
      if (doneRef.current) return;
      doneRef.current = true;
      setExiting(true);
      window.setTimeout(() => {
        onContinue();
      }, 650);
    }, 9800);

    return () => {
      window.clearTimeout(autoTimer);
    };
  }, [onContinue]);

  return (
    <div
      id="bouquet-intro-overlay"
      className={`fixed inset-0 z-50 bg-black transition-opacity duration-700 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Glowing 3D Flower Bouquet for Stella"
    >
      <iframe
        id="stella-bouquet-frame"
        src="/bouquet/index.html"
        title="Glowing 3D Flower Bouquet for Stella"
        className="w-full h-full border-0 block bg-black"
        allow="fullscreen"
        allowFullScreen
      />
    </div>
  );
};
