import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  alpha: number;
  colorIdx: number;
  twinkleSpeed: number;
  twinklePhase: number;
}

const GOLD_RGB = [
  [251, 245, 183],
  [212, 175, 55],
  [245, 222, 76],
  [250, 239, 130],
  [255, 215, 0],
];

// Pre-bake soft radial glow sprites once so the animation loop never allocates gradients per frame
function buildGlowSprites(): HTMLCanvasElement[] {
  const spriteSize = 32;
  const half = spriteSize / 2;
  return GOLD_RGB.map(([r, g, b]) => {
    const off = document.createElement('canvas');
    off.width = spriteSize;
    off.height = spriteSize;
    const octx = off.getContext('2d');
    if (octx) {
      const grad = octx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.22, `rgba(${r}, ${g}, ${b}, 0.85)`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.3)`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      octx.fillStyle = grad;
      octx.fillRect(0, 0, spriteSize, spriteSize);
    }
    return off;
  });
}

export const ParticleBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const sprites = buildGlowSprites();
    let animationFrameId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let mouseX = width / 2;
    let mouseY = height / 2;
    let targetMouseX = mouseX;
    let targetMouseY = mouseY;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = e.clientX;
      targetMouseY = e.clientY;
    };

    let lastScrollY = window.scrollY;
    let scrollSpeed = 0;

    const handleScroll = () => {
      const delta = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      scrollSpeed = Math.max(-12, Math.min(12, delta * 0.2));
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    const particleCount = Math.min(Math.floor(window.innerWidth / 22), 55);
    const particles: Particle[] = Array.from({ length: particleCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2.4 + 0.9,
      speedY: -(Math.random() * 0.4 + 0.14),
      speedX: (Math.random() - 0.5) * 0.26,
      alpha: Math.random() * 0.65 + 0.22,
      colorIdx: Math.floor(Math.random() * GOLD_RGB.length),
      twinkleSpeed: Math.random() * 0.035 + 0.018,
      twinklePhase: Math.random() * Math.PI * 2,
    }));

    let lastFrameAt = 0;

    const render = (now: number) => {
      animationFrameId = requestAnimationFrame(render);
      if (document.hidden || now - lastFrameAt < 22) return;
      lastFrameAt = now;

      mouseX += (targetMouseX - mouseX) * 0.06;
      mouseY += (targetMouseY - mouseY) * 0.06;
      scrollSpeed *= 0.92;

      ctx.clearRect(0, 0, width, height);

      const parallaxXNorm = (mouseX - width / 2) / (width / 2 || 1);
      const parallaxYNorm = (mouseY - height / 2) / (height / 2 || 1);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.y += p.speedY - scrollSpeed * 0.3;
        p.x += p.speedX;
        p.twinklePhase += p.twinkleSpeed * (1 + Math.abs(scrollSpeed) * 0.12);

        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;

        const currentAlpha = Math.max(
          0.12,
          p.alpha * (0.6 + 0.4 * Math.sin(p.twinklePhase))
        );

        const drawSize = p.size * 6.5;
        const half = drawSize / 2;
        const drawX = p.x + parallaxXNorm * (p.size * 5) - half;
        const drawY = p.y + parallaxYNorm * (p.size * 5) - half;

        ctx.globalAlpha = currentAlpha;
        ctx.drawImage(sprites[p.colorIdx], drawX, drawY, drawSize, drawSize);
      }

      ctx.globalAlpha = 1;
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.9 }}
    />
  );
};
