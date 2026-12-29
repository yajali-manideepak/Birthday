import React, { useEffect, useRef } from 'react';

export const BirthdayRevealScene: React.FC = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const win = frameRef.current?.contentWindow;
        win?.postMessage({ type: 'stella-reveal-visibility', visible: entry.isIntersecting }, '*');
        if (entry.isIntersecting && !hasPlayedRef.current) {
          hasPlayedRef.current = true;
          win?.postMessage({ type: 'stella-reveal-replay' }, '*');
        }
      },
      { rootMargin: '80px 0px 80px 0px', threshold: 0.1 }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="birthday-reveal-section"
      className="relative w-full h-[90svh] min-h-[600px] max-h-[860px] bg-[#060510] overflow-hidden z-10 select-none"
      aria-label="Happy Birthday Stella — Animated Silhouette Reveal"
    >
      <iframe
        ref={frameRef}
        id="stella-reveal-frame"
        src="/reveal/index.html"
        title="Happy Birthday Stella — Animated Silhouette Reveal"
        className="w-full h-full border-0 block bg-[#060510]"
        onLoad={() => {
          if (!sectionRef.current || hasPlayedRef.current) return;
          const r = sectionRef.current.getBoundingClientRect();
          const inView = r.bottom > -80 && r.top < window.innerHeight + 80;
          frameRef.current?.contentWindow?.postMessage(
            { type: 'stella-reveal-visibility', visible: inView },
            '*'
          );
          if (inView) {
            hasPlayedRef.current = true;
            frameRef.current?.contentWindow?.postMessage(
              { type: 'stella-reveal-replay' },
              '*'
            );
          }
        }}
      />
    </section>
  );
};
