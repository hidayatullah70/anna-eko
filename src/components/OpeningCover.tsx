import { motion } from 'motion/react';
import { ArrowRight, Music2 } from 'lucide-react';
import { COUPLE_DATA } from '../lib/weddingData';
import { ResilientImage } from './ResilientImage';

interface OpeningCoverProps {
  guestName: string;
  onOpen: () => void;
}

export function OpeningCover({ guestName, onOpen }: OpeningCoverProps) {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, y: -24 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#FAF9F7] text-[#141413] overflow-y-auto"
    >
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Desktop Editorial Typography Column */}
        <div className="relative z-10 lg:col-span-6 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-16 lg:py-14 order-2 lg:order-1 bg-[#FAF9F7]">
          <div className="flex items-center justify-between text-xs text-[#6B6A66]">
            <span>Undangan Pernikahan</span>
            <span>Jakarta · 2026 / 2027</span>
          </div>

          <div className="my-10 lg:my-0 max-w-xl">
            <p className="text-xs tracking-[0.18em] text-[#2D4739] font-medium mb-4">
              The Wedding of
            </p>
            <h1 className="font-editorial text-[clamp(3rem,6vw,5.25rem)] leading-[0.98] tracking-tight text-[#141413] text-balance">
              Anna Susanna
              <span className="block italic font-normal text-[#2D4739] my-1 text-[0.72em]">
                &amp;
              </span>
              Eko Susanto
            </h1>

            <div className="mt-8 pt-6 border-t border-[#E4E2DD] flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#575652]">
              <span>Akad 31 Desember 2026</span>
              <span aria-hidden="true">·</span>
              <span>Resepsi 1 Januari 2027</span>
            </div>

            <div className="mt-8 p-6 bg-[#F2F1EE] border border-[#E4E2DD]">
              <p className="text-xs text-[#6B6A66] mb-1.5">Kepada Yth. Bapak/Ibu/Saudara/i</p>
              <p className="font-editorial text-2xl sm:text-3xl text-[#141413] leading-snug">
                {guestName || 'Tamu Undangan Terhormat'}
              </p>
              <p className="mt-2 text-xs text-[#6B6A66] leading-relaxed">
                Tanpa mengurangi rasa hormat, kami mengundang Anda untuk menghadiri hari bahagia kami.
              </p>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={onOpen}
                className="inline-flex items-center justify-center gap-3 px-7 py-3.5 bg-[#2D4739] text-white text-sm font-medium hover:bg-[#1F352B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Buka Undangan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="inline-flex items-center gap-2 text-xs text-[#6B6A66]">
                <Music2 className="w-3.5 h-3.5 text-[#2D4739] shrink-0" aria-hidden="true" />
                <span>Memutar latar musik Westlife — Beautiful In White</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6B6A66]">
            <span>Masjid At-Tien TMII</span>
            <span aria-hidden="true">·</span>
            <span>Balai Sarbini Jakarta</span>
          </div>
        </div>

        {/* Full-Height Editorial Couple Portrait */}
        <div className="relative lg:col-span-6 min-h-[44vh] lg:min-h-screen order-1 lg:order-2 overflow-hidden bg-[#E9E6DF]">
          <ResilientImage
            src={COUPLE_DATA.heroImage}
            alt={COUPLE_DATA.heroImageAlt}
            fallbackTitle="Anna & Eko"
            fallbackSubtitle="31 Desember 2026 · 1 Januari 2027"
            className="w-full h-full object-cover object-top lg:object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10 lg:hidden" />
          <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-white lg:hidden">
            <span className="font-editorial text-2xl italic">Anna &amp; Eko</span>
            <span className="text-xs font-mono tabular-nums">31.12.26 — 01.01.27</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
