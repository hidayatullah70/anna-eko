import { motion } from 'motion/react';
import { ArrowRight, Music2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedCoupleData } from '../lib/weddingDataTranslations';
import { ResilientImage } from './ResilientImage';

interface OpeningCoverProps {
  guestName: string;
  onOpen: () => void;
}

export function OpeningCover({ guestName, onOpen }: OpeningCoverProps) {
  const { lang, t } = useLanguage();
  const coupleData = getLocalizedCoupleData(lang);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#FAF9F7] text-[#141413] overflow-y-auto"
    >
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Editorial Typography Column */}
        <div className="relative z-10 lg:col-span-6 flex flex-col justify-between px-5 py-7 sm:px-12 lg:px-16 lg:py-14 order-2 lg:order-1 bg-[#FAF9F7] min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#6B6A66]">
            <span>{t.cover.badge}</span>
            <span>{t.cover.locationYear}</span>
          </div>

          <div className="my-7 sm:my-10 lg:my-0 max-w-xl">
            <p className="text-xs tracking-[0.18em] text-[#2D4739] font-medium mb-3 sm:mb-4">
              {t.cover.eyebrow}
            </p>
            <h1 className="font-editorial text-[clamp(2.35rem,10.5vw,5.25rem)] leading-[0.98] tracking-tight text-[#141413] text-balance">
              {coupleData.bride.fullName}
              <span className="block italic font-normal text-[#2D4739] my-1 text-[0.72em]">
                &amp;
              </span>
              {coupleData.groom.fullName}
            </h1>

            <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#E4E2DD] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#575652]">
              <span>{t.cover.akadLine}</span>
              <span aria-hidden="true">·</span>
              <span>{t.cover.resepsiLine}</span>
            </div>

            <div className="mt-6 sm:mt-8 p-5 sm:p-6 bg-[#F2F1EE] border border-[#E4E2DD] rounded-2xl">
              <p className="text-xs text-[#6B6A66] mb-1.5">{t.cover.toLabel}</p>
              <p className="font-editorial text-[clamp(1.35rem,6vw,1.875rem)] text-[#141413] leading-snug break-words">
                {guestName || t.cover.defaultGuest}
              </p>
              <p className="mt-2 text-xs text-[#6B6A66] leading-relaxed">
                {t.cover.inviteNote}
              </p>
            </div>

            <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={onOpen}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 min-h-[48px] px-7 py-3.5 bg-[#2D4739] text-white text-sm font-medium rounded-full hover:bg-[#1F352B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.cover.openBtn}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-2 text-xs text-[#6B6A66]">
                <Music2 className="w-3.5 h-3.5 text-[#2D4739] shrink-0" aria-hidden="true" />
                <span className="leading-snug">{t.cover.musicHint}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-12 sm:pb-8 text-[11px] sm:text-xs text-[#6B6A66]">
            <span>Masjid At-Tien TMII</span>
            <span aria-hidden="true">·</span>
            <span>Balai Sarbini Jakarta</span>
          </div>
        </div>

        {/* Sculpted Arch Editorial Portrait Column */}
        <div className="relative lg:col-span-6 order-1 lg:order-2 bg-[#F2F1EE] flex items-center justify-center px-6 pt-8 pb-5 sm:px-10 sm:py-10 lg:p-12">
          <div className="relative w-full max-w-[330px] sm:max-w-[420px] lg:max-w-[490px]">
            {/* Outer delicate architectural arch hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-2.5 sm:-inset-3.5 rounded-t-[999px] rounded-b-[2.25rem] border border-[#D4CFC4]"
            />
            <div className="relative p-2 sm:p-2.5 bg-white rounded-t-[999px] rounded-b-[2rem] shadow-sm border border-[#E4E2DD]">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-[1.5rem] bg-[#E9E6DF]">
                <ResilientImage
                  src={coupleData.heroImage}
                  alt={coupleData.heroImageAlt}
                  fallbackTitle={`${coupleData.bride.firstName} & ${coupleData.groom.firstName}`}
                  fallbackSubtitle={t.cover.fallbackSubtitle}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:hidden" />
                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-2 text-white lg:hidden">
                  <span className="font-editorial text-xl sm:text-2xl italic">
                    {coupleData.bride.firstName} &amp; {coupleData.groom.firstName}
                  </span>
                  <span className="text-[11px] sm:text-xs font-mono tabular-nums">31.12.26 — 01.01.27</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
