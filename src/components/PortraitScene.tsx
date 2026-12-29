import React, { useEffect, useRef } from 'react';

export const PortraitScene: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasPlayedRef.current) {
          hasPlayedRef.current = true;
          frameRef.current?.contentWindow?.postMessage(
            { type: 'stella-portrait-replay' },
            '*'
          );
        }
      },
      { rootMargin: '60px 0px 60px 0px', threshold: 0.1 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="portrait-section"
      className="relative w-full h-[88svh] min-h-[560px] max-h-[860px] bg-black overflow-hidden z-10 select-none"
      aria-label="Interactive Dot-Matrix Portrait of Stella"
    >
      <iframe
        ref={frameRef}
        id="stella-portrait-frame"
        src="/portrait/index.html"
        title="Interactive Dot-Matrix Portrait of Stella"
        className="w-full h-full border-0 block bg-black"
        allow="fullscreen"
        allowFullScreen
        onLoad={() => {
          if (!sectionRef.current || hasPlayedRef.current) return;
          const r = sectionRef.current.getBoundingClientRect();
          if (r.bottom > -60 && r.top < window.innerHeight + 60) {
            hasPlayedRef.current = true;
            frameRef.current?.contentWindow?.postMessage(
              { type: 'stella-portrait-replay' },
              '*'
            );
          }
        }}
      />
    </section>
  );
};
