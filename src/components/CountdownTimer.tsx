import React, { useState, useEffect } from 'react';

interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
  isLastFiveMinutes: boolean;
}

interface CountdownTimerProps {
  compact?: boolean;
  className?: string;
  previewLastFiveMinutes?: boolean;
  onLastFiveMinutesChange?: (active: boolean) => void;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000;

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  compact = false,
  className = '',
  previewLastFiveMinutes = false,
  onLastFiveMinutesChange,
}) => {
  const [simulatedSeconds, setSimulatedSeconds] = useState<number>(299);
  const [timeLeft, setTimeLeft] = useState<CountdownTime>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isToday: false,
    isLastFiveMinutes: false,
  });

  useEffect(() => {
    if (!previewLastFiveMinutes) return;

    setSimulatedSeconds(299);
    const timer = window.setInterval(() => {
      setSimulatedSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [previewLastFiveMinutes]);

  useEffect(() => {
    if (previewLastFiveMinutes) {
      const clamped = Math.max(0, simulatedSeconds);
      const mins = Math.floor(clamped / 60);
      const remSecs = clamped % 60;
      setTimeLeft({
        days: 0,
        hours: 0,
        minutes: mins,
        seconds: remSecs,
        isToday: clamped === 0,
        isLastFiveMinutes: true,
      });
      onLastFiveMinutesChange?.(true);
      return;
    }

    const calculateCountdown = () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      let targetDate = new Date(currentYear, 11, 30, 0, 0, 0);

      if (now.getMonth() === 11 && now.getDate() === 30) {
        setTimeLeft({
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          isToday: true,
          isLastFiveMinutes: true,
        });
        onLastFiveMinutesChange?.(true);
        return;
      }

      if (now.getTime() > targetDate.getTime()) {
        targetDate = new Date(currentYear + 1, 11, 30, 0, 0, 0);
      }

      const diff = targetDate.getTime() - now.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      const inLastFive = diff > 0 && diff <= FIVE_MINUTES_MS;

      setTimeLeft({
        days,
        hours,
        minutes,
        seconds,
        isToday: false,
        isLastFiveMinutes: inLastFive,
      });
      onLastFiveMinutesChange?.(inLastFive);
    };

    calculateCountdown();
    const timer = window.setInterval(calculateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [previewLastFiveMinutes, simulatedSeconds, onLastFiveMinutesChange]);

  return (
    <div
      className={`relative rounded-3xl w-full mx-auto backdrop-blur-2xl bg-gradient-to-b from-white/[0.09] via-gold-500/[0.04] to-black/65 border border-gold-300/35 shadow-[0_24px_65px_rgba(0,0,0,0.75),inset_0_1px_1px_rgba(255,255,255,0.28)] overflow-hidden ${
        compact ? 'p-4 sm:p-6' : 'p-5 sm:p-8'
      } ${className}`}
    >
      {/* Subtle top specular glass reflection */}
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-200/80 to-transparent" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-32 bg-gold-300/10 rounded-full blur-2xl" />

      {timeLeft.isToday ? (
        <div className="py-3 relative z-10 text-center">
          <h3 className="text-2xl sm:text-3xl md:text-4xl font-serif text-gold-300 animate-pulse font-bold">
            🎉 TODAY IS THE SPECIAL DAY! 🎉
          </h3>
        </div>
      ) : (
        <div className="relative z-10 text-center">
          <div className="grid grid-cols-4 gap-2 sm:gap-4 text-center">
            {[
              { label: 'Days', value: timeLeft.days, highlight: false },
              { label: 'Hours', value: timeLeft.hours, highlight: false },
              { label: 'Minutes', value: timeLeft.minutes, highlight: false },
              { label: 'Seconds', value: timeLeft.seconds, highlight: true },
            ].map((unit) => (
              <div
                key={unit.label}
                className={`relative flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-white/[0.11] via-black/35 to-black/65 backdrop-blur-md border border-white/15 ring-1 ring-inset ring-gold-300/20 shadow-[0_10px_25px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] overflow-hidden ${
                  compact ? 'py-2.5 px-2 sm:py-3.5 sm:px-3' : 'py-3 px-2 sm:py-4 sm:px-3'
                }`}
              >
                {/* Split-flap glass crease */}
                <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-black/45 border-b border-white/10" />
                <span
                  className={`relative font-serif font-bold tabular-nums tracking-tight drop-shadow-[0_2px_12px_rgba(245,222,76,0.35)] ${
                    compact
                      ? 'text-xl sm:text-3xl md:text-4xl'
                      : 'text-2xl sm:text-4xl md:text-5xl'
                  } ${unit.highlight ? 'text-gold-200' : 'gold-gradient-text'}`}
                >
                  {String(unit.value).padStart(2, '0')}
                </span>
                <span className="mt-1.5 sm:mt-2 px-2 py-0.5 rounded-full bg-gold-500/10 border border-gold-400/25 text-[9px] sm:text-[11px] font-sans font-medium tracking-[0.2em] text-gold-200/85 uppercase">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
