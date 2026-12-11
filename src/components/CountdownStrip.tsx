import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { COUPLE_DATA } from '../lib/weddingData';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  passed: boolean;
}

function calculateTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, passed: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    passed: false,
  };
}

export function CountdownStrip() {
  const { t } = useLanguage();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() =>
    calculateTimeLeft(COUPLE_DATA.targetDateIso),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(calculateTimeLeft(COUPLE_DATA.targetDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const blocks = [
    { label: t.countdown.days, value: String(timeLeft.days).padStart(2, '0') },
    { label: t.countdown.hours, value: String(timeLeft.hours).padStart(2, '0') },
    { label: t.countdown.minutes, value: String(timeLeft.minutes).padStart(2, '0') },
    { label: t.countdown.seconds, value: String(timeLeft.seconds).padStart(2, '0') },
  ];

  return (
    <section
      aria-label={t.countdown.ariaLabel}
      className="border-y border-[#E4E2DD] bg-white"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-10 py-7 lg:py-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
        <div>
          <p className="text-[11px] sm:text-xs tracking-[0.16em] text-[#2D4739] font-medium">
            {t.countdown.eyebrow}
          </p>
          <p className="mt-1 font-editorial text-[clamp(1.4rem,6.5vw,1.875rem)] text-[#141413] leading-snug">
            {timeLeft.passed ? t.countdown.passedTitle : t.countdown.targetDateTitle}
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-8">
          {blocks.map((item) => (
            <div key={item.label} className="text-center md:text-right">
              <div className="font-mono tabular-nums text-[clamp(1.4rem,6.8vw,2.25rem)] font-medium text-[#141413] tracking-tight leading-none">
                {item.value}
              </div>
              <div className="text-[11px] sm:text-xs text-[#6B6A66] mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
