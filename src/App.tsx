/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { CalendarPlus, Lock, MapPin } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OpeningCover } from './components/OpeningCover';
import { MusicPlayer } from './components/MusicPlayer';
import { CountdownStrip } from './components/CountdownStrip';
import { GallerySection } from './components/GallerySection';
import { RsvpWishesSection } from './components/RsvpWishesSection';
import { WeddingGiftSection } from './components/WeddingGiftSection';
import { HostLinkGenerator } from './components/HostLinkGenerator';
import { HostAccessModal } from './components/HostAccessModal';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ResilientImage } from './components/ResilientImage';
import { useLanguage } from './i18n/LanguageContext';
import { weddingAudio } from './lib/audioEngine';
import { auth, HOST_ADMIN_EMAIL } from './lib/firebase';
import { type StoryChapter } from './lib/weddingData';
import {
  buildLocalizedGoogleCalendarUrl,
  getLocalizedCoupleData,
  getLocalizedStoryChapters,
  getLocalizedWeddingEvents,
} from './lib/weddingDataTranslations';

function getGuestNameFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('to') || params.get('kepada') || params.get('nama') || '';
    return raw.trim().slice(0, 80);
  } catch {
    return '';
  }
}

function getIsAdminModeFromUrl(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    const adminParam = params.get('admin') ?? params.get('generator');
    if (adminParam !== null && adminParam !== '0' && adminParam !== 'false') {
      return true;
    }
    return window.location.hash.toLowerCase() === '#admin';
  } catch {
    return false;
  }
}

function getStoryFrameClasses(shape: StoryChapter['frameShape']): {
  outer: string;
  inner: string;
} {
  switch (shape) {
    case 'leaf':
      return {
        outer: 'rounded-tl-[4.5rem] rounded-br-[4.5rem] rounded-tr-[1.5rem] rounded-bl-[1.5rem]',
        inner: 'rounded-tl-[4rem] rounded-br-[4rem] rounded-tr-[1.1rem] rounded-bl-[1.1rem]',
      };
    case 'arch':
      return {
        outer: 'rounded-t-[999px] rounded-b-[2rem]',
        inner: 'rounded-t-[999px] rounded-b-[1.5rem]',
      };
    case 'capsule':
      return {
        outer: 'rounded-[3.5rem] sm:rounded-[4.5rem]',
        inner: 'rounded-[3rem] sm:rounded-[4rem]',
      };
    case 'dome':
    default:
      return {
        outer: 'rounded-tr-[4.5rem] rounded-bl-[4.5rem] rounded-tl-[1.5rem] rounded-br-[1.5rem]',
        inner: 'rounded-tr-[4rem] rounded-bl-[4rem] rounded-tl-[1.1rem] rounded-br-[1.1rem]',
      };
  }
}

export default function App() {
  const { lang, t } = useLanguage();
  const [invitedGuestName, setInvitedGuestName] = useState<string>(() => getGuestNameFromUrl());
  const [isAdminMode, setIsAdminMode] = useState<boolean>(() => getIsAdminModeFromUrl());
  const [hostGateOpen, setHostGateOpen] = useState(false);
  const [isOpened, setIsOpened] = useState(false);

  const coupleData = getLocalizedCoupleData(lang);
  const weddingEvents = getLocalizedWeddingEvents(lang);
  const storyChapters = getLocalizedStoryChapters(lang);

  const handleOpenInvitation = () => {
    setIsOpened(true);
    void weddingAudio.play();
  };

  const handleOpenHostPanel = () => {
    const currentEmail = auth.currentUser?.email?.toLowerCase();
    if (currentEmail === HOST_ADMIN_EMAIL.toLowerCase()) {
      weddingAudio.pause();
      setIsAdminMode(true);
      return;
    }
    setHostGateOpen(true);
  };

  const handleHostVerified = () => {
    setHostGateOpen(false);
    weddingAudio.pause();
    setIsAdminMode(true);
  };

  const handlePreviewFromAdmin = (previewGuestName?: string) => {
    if (previewGuestName !== undefined) {
      setInvitedGuestName(previewGuestName);
    }
    setIsAdminMode(false);
    setIsOpened(false);
  };

  if (isAdminMode) {
    return (
      <ErrorBoundary>
        <HostLinkGenerator onPreviewInvitation={handlePreviewFromAdmin} />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#FAF9F7] text-[#141413]">
        {/* Interactive Opening Envelope Cover */}
        <AnimatePresence>
          {!isOpened && (
            <OpeningCover guestName={invitedGuestName} onOpen={handleOpenInvitation} />
          )}
        </AnimatePresence>

        {/* Top Bar Contract: 3 zones (Wordmark — nav links — 1 primary CTA) */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E2DD]">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-10 flex items-center justify-between gap-3 sm:gap-8">
            <a
              href="#beranda"
              className="font-editorial text-[clamp(1.2rem,5vw,1.5rem)] font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
            >
              {coupleData.bride.firstName} &amp; {coupleData.groom.firstName}
            </a>

            <nav
              aria-label={t.nav.ariaMainNav}
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575652]"
            >
              <a
                href="#mempelai"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.couples}
              </a>
              <a
                href="#cerita"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.story}
              </a>
              <a
                href="#acara"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.events}
              </a>
              <a
                href="#galeri"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.gallery}
              </a>
              <a
                href="#rsvp"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.rsvp}
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <a
                href="#rsvp"
                className="inline-flex items-center justify-center min-h-[40px] sm:min-h-[42px] px-4 sm:px-5 py-2 bg-[#2D4739] text-white text-xs font-medium rounded-full hover:bg-[#1F352B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] transition-colors whitespace-nowrap shrink-0"
              >
                {t.nav.rsvpCta}
              </a>
            </div>
          </div>
        </header>

        <main>
          {/* Hero Section: Balanced 2-Column Editorial Split with Sculpted Arch Portrait */}
          <section id="beranda" className="max-w-6xl mx-auto px-4 sm:px-10 py-8 sm:py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-6 flex flex-col justify-between py-1 sm:py-2 min-w-0">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-[#6B6A66]">
                    <span className="text-[#2D4739] font-medium">{t.hero.badge}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.hero.city}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">31.12.2026 — 01.01.2027</span>
                  </div>

                  <h1 className="mt-5 sm:mt-6 font-editorial text-[clamp(2.35rem,10vw,4.75rem)] leading-[1.03] tracking-tight text-[#141413] text-balance">
                    {coupleData.bride.fullName}
                    <span className="block italic font-normal text-[#2D4739] text-[0.7em] my-1">
                      &amp;
                    </span>
                    {coupleData.groom.fullName}
                  </h1>

                  <p className="mt-5 sm:mt-6 text-sm sm:text-base text-[#575652] leading-relaxed max-w-lg">
                    {invitedGuestName ? (
                      <>
                        {t.hero.guestGreetingPrefix}{' '}
                        <span className="font-semibold text-[#141413]">{invitedGuestName}</span>,{' '}
                        {t.hero.guestGreetingBody}
                      </>
                    ) : (
                      t.hero.defaultBody
                    )}
                  </p>
                </div>

                <div className="mt-10 pt-8 border-t border-[#E4E2DD]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#575652] mb-8">
                    <div>
                      <p className="text-[#6B6A66]">{t.hero.akadLabel}</p>
                      <p className="mt-1 font-medium text-[#141413]">{t.hero.akadDate}</p>
                      <p className="mt-0.5">{t.hero.akadVenue}</p>
                    </div>
                    <div>
                      <p className="text-[#6B6A66]">{t.hero.resepsiLabel}</p>
                      <p className="mt-1 font-medium text-[#141413]">{t.hero.resepsiDate}</p>
                      <p className="mt-0.5">{t.hero.resepsiVenue}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                    <a
                      href="#rsvp"
                      className="w-full sm:w-auto inline-flex items-center justify-center min-h-[46px] px-7 py-3 bg-[#141413] text-white text-sm font-medium rounded-full hover:bg-[#2D4739] transition-colors whitespace-nowrap shrink-0"
                    >
                      {t.hero.confirmCta}
                    </a>
                    <a
                      href="#acara"
                      className="inline-flex items-center min-h-[44px] text-sm font-medium text-[#2D4739] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      {t.hero.scheduleCta}
                    </a>
                  </div>
                </div>
              </div>

              {/* Sculpted Arch Couple Hero Frame */}
              <div className="lg:col-span-6 flex justify-center lg:justify-end">
                <div className="relative w-full max-w-[440px] lg:max-w-[500px] px-2 pt-2">
                  {/* Subtle Offset Architectural Arch Line */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-0 right-4 bottom-4 rounded-t-[999px] rounded-b-[2.5rem] border border-[#D4CFC4]"
                  />
                  <div className="relative p-2.5 sm:p-3 bg-white border border-[#E4E2DD] rounded-t-[999px] rounded-b-[2.5rem] shadow-sm">
                    <div className="aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-[#EFECE6]">
                      <ResilientImage
                        src={coupleData.heroImage}
                        alt={coupleData.heroImageAlt}
                        fallbackTitle={`${coupleData.bride.fullName} & ${coupleData.groom.fullName}`}
                        fallbackSubtitle={t.hero.fallbackSubtitle}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Full-Width Live Countdown Strip */}
          <CountdownStrip />

          {/* Mobile-Safe Editorial Summary Divider (Zero Text Clipping) + Edge-Masked Desktop Marquee */}
          <div className="md:hidden border-b border-[#E4E2DD] bg-[#F2F1EE] px-4 py-3.5 text-center">
            <p className="text-[11px] tracking-[0.14em] font-medium text-[#141413]">
              {coupleData.bride.fullName} &amp; {coupleData.groom.fullName}
            </p>
            <p className="mt-1 text-[11px] text-[#575652] leading-relaxed">
              {t.marquee.mobileSub}
            </p>
          </div>
          <div
            aria-hidden="true"
            className="hidden md:block overflow-hidden border-b border-[#E4E2DD] bg-[#F2F1EE] py-3.5 text-xs tracking-[0.2em] text-[#575652] marquee-mask"
          >
            <div className="animate-editorial-marquee">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8 whitespace-nowrap">
                  <span>{t.marquee.item1}</span>
                  <span>·</span>
                  <span>{t.marquee.item2}</span>
                  <span>·</span>
                  <span>{t.marquee.item3}</span>
                  <span>·</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sacred Quote, Oval Medallion Couple Profiles & Illustrated Love Story */}
          <section id="mempelai" className="py-14 sm:py-20 lg:py-28 px-4 sm:px-10 bg-[#FAF9F7]">
            <div className="max-w-6xl mx-auto">
              {/* Opening Prayer & Verse */}
              <div className="max-w-3xl mx-auto text-center pb-12 sm:pb-16 lg:pb-20 border-b border-[#E4E2DD] px-1 sm:px-0">
                <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-4 sm:mb-5">
                  {t.couple.bismillah}
                </p>
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-editorial text-[clamp(1.2rem,5.4vw,1.875rem)] leading-[2.05] text-[#141413]"
                >
                  {coupleData.quote.arabic}
                </p>
                <p className="mt-5 sm:mt-6 font-editorial italic text-[clamp(1.05rem,4.3vw,1.5rem)] text-[#32312E] leading-relaxed text-balance">
                  &ldquo;{coupleData.quote.translation}&rdquo;
                </p>
                <p className="mt-4 text-xs text-[#6B6A66]">{coupleData.quote.source}</p>
              </div>

              {/* Couple Profiles in Sculpted Oval Cameo Medallions */}
              <div className="mt-14 sm:mt-20">
                <div className="text-center max-w-xl mx-auto mb-10 sm:mb-14">
                  <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-2.5">
                    {t.couple.sectionEyebrow}
                  </p>
                  <h2 className="font-editorial text-[clamp(1.9rem,8vw,2.75rem)] text-[#141413] leading-tight text-balance">
                    {t.couple.sectionTitle}
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-10 sm:gap-12 lg:gap-10">
                  {/* Bride: Anna Susanna — Sculpted Oval Portrait */}
                  <article className="group flex flex-col items-center text-center">
                    <div className="relative w-full max-w-[270px] sm:max-w-[310px] lg:max-w-[340px]">
                      {/* Decorative Fine Oval Hairline Ring */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2.5 sm:-inset-3 rounded-[999px] border border-[#D6D1C6] rotate-[-2.5deg] transition-transform duration-500 group-hover:rotate-0"
                      />
                      {/* Primary Double-Mat Oval Cameo */}
                      <div className="relative p-2.5 sm:p-3 rounded-[999px] bg-white border border-[#E4E2DD] shadow-sm">
                        <div className="aspect-[4/5] w-full rounded-[999px] overflow-hidden bg-[#EFECE6]">
                          <ResilientImage
                            src={coupleData.bride.portrait}
                            alt={coupleData.bride.portraitAlt}
                            fallbackTitle={coupleData.bride.fullName}
                            fallbackSubtitle={coupleData.bride.parentLine}
                            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-7 sm:mt-8 max-w-sm">
                      <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium">
                        {t.couple.brideRole}
                      </p>
                      <h3 className="mt-2 font-editorial text-[clamp(2rem,8.5vw,2.85rem)] text-[#141413] tracking-tight leading-tight">
                        {coupleData.bride.fullName}
                      </h3>
                      <p className="mt-2.5 text-sm font-medium text-[#32312E]">
                        {coupleData.bride.parentLine}
                      </p>
                      <p className="mt-3 text-sm text-[#575652] leading-relaxed">
                        {coupleData.bride.bio}
                      </p>
                    </div>
                  </article>

                  {/* Poetic Editorial Ampersand Divider */}
                  <div
                    aria-hidden="true"
                    className="flex md:flex-col items-center justify-center gap-4 py-1 md:px-2"
                  >
                    <span className="h-px w-14 md:h-20 md:w-px bg-[#D6D3CB]" />
                    <span className="font-editorial italic text-4xl sm:text-5xl text-[#2D4739] leading-none select-none">
                      &amp;
                    </span>
                    <span className="h-px w-14 md:h-20 md:w-px bg-[#D6D3CB]" />
                  </div>

                  {/* Groom: Eko Susanto — Sculpted Oval Portrait */}
                  <article className="group flex flex-col items-center text-center">
                    <div className="relative w-full max-w-[270px] sm:max-w-[310px] lg:max-w-[340px]">
                      {/* Decorative Fine Oval Hairline Ring */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2.5 sm:-inset-3 rounded-[999px] border border-[#D6D1C6] rotate-[2.5deg] transition-transform duration-500 group-hover:rotate-0"
                      />
                      {/* Primary Double-Mat Oval Cameo */}
                      <div className="relative p-2.5 sm:p-3 rounded-[999px] bg-white border border-[#E4E2DD] shadow-sm">
                        <div className="aspect-[4/5] w-full rounded-[999px] overflow-hidden bg-[#EFECE6]">
                          <ResilientImage
                            src={coupleData.groom.portrait}
                            alt={coupleData.groom.portraitAlt}
                            fallbackTitle={coupleData.groom.fullName}
                            fallbackSubtitle={coupleData.groom.parentLine}
                            className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-7 sm:mt-8 max-w-sm">
                      <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium">
                        {t.couple.groomRole}
                      </p>
                      <h3 className="mt-2 font-editorial text-[clamp(2rem,8.5vw,2.85rem)] text-[#141413] tracking-tight leading-tight">
                        {coupleData.groom.fullName}
                      </h3>
                      <p className="mt-2.5 text-sm font-medium text-[#32312E]">
                        {coupleData.groom.parentLine}
                      </p>
                      <p className="mt-3 text-sm text-[#575652] leading-relaxed">
                        {coupleData.groom.bio}
                      </p>
                    </div>
                  </article>
                </div>
              </div>

              {/* Illustrated Editorial Love Story Timeline */}
              <div
                id="cerita"
                className="mt-16 sm:mt-24 lg:mt-28 pt-14 sm:pt-20 border-t border-[#E4E2DD]"
              >
                <div className="max-w-2xl mx-auto text-center mb-12 sm:mb-16">
                  <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
                    {t.story.eyebrow}
                  </p>
                  <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
                    {t.story.title}
                  </h2>
                  <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
                    {t.story.subtitle}
                  </p>
                </div>

                {/* Alternating Visual Timeline */}
                <div className="relative">
                  {/* Center Vertical Spine on Desktop */}
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute left-1/2 top-6 bottom-6 w-px -translate-x-1/2 bg-[#DCD8CE]"
                  />

                  <div className="space-y-12 sm:space-y-16 lg:space-y-20">
                    {storyChapters.map((chapter, index) => {
                      const isReversed = index % 2 === 1;
                      const frame = getStoryFrameClasses(chapter.frameShape);

                      return (
                        <article
                          key={chapter.year}
                          className="relative grid grid-cols-1 lg:grid-cols-12 items-center gap-6 sm:gap-8 lg:gap-14"
                        >
                          {/* Center Chapter Milestone Node on Desktop */}
                          <div
                            aria-hidden="true"
                            className="hidden lg:flex items-center justify-center absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#FAF9F7] border border-[#C9C4B8] font-mono tabular-nums text-[11px] font-medium text-[#2D4739] z-10"
                          >
                            {chapter.chapterNumber}
                          </div>

                          {/* Couple Story Photograph */}
                          <div
                            className={`lg:col-span-6 ${
                              isReversed ? 'lg:order-2 lg:pl-8' : 'lg:order-1 lg:pr-8'
                            }`}
                          >
                            <div
                              className={`group p-2 sm:p-2.5 bg-white border border-[#E4E2DD] shadow-sm ${frame.outer}`}
                            >
                              <div
                                className={`aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] ${frame.inner}`}
                              >
                                <ResilientImage
                                  src={chapter.image}
                                  alt={chapter.imageAlt}
                                  fallbackTitle={chapter.title}
                                  fallbackSubtitle={`${chapter.year} · ${chapter.location}`}
                                  className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Chapter Narrative */}
                          <div
                            className={`lg:col-span-6 ${
                              isReversed
                                ? 'lg:order-1 lg:pr-10 lg:text-right'
                                : 'lg:order-2 lg:pl-10 lg:text-left'
                            }`}
                          >
                            <div
                              className={`flex flex-wrap items-center gap-2 text-xs text-[#6B6A66] ${
                                isReversed ? 'lg:justify-end' : ''
                              }`}
                            >
                              <span className="font-mono tabular-nums text-[#2D4739] font-semibold">
                                {chapter.chapterNumber}. {chapter.year}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{chapter.location}</span>
                            </div>

                            <h3 className="mt-2.5 font-editorial text-[clamp(1.65rem,6.5vw,2.35rem)] text-[#141413] leading-snug text-balance">
                              {chapter.title}
                            </h3>

                            <p
                              className={`mt-3 text-sm sm:text-base text-[#575652] leading-relaxed max-w-lg ${
                                isReversed ? 'lg:ml-auto' : ''
                              }`}
                            >
                              {chapter.summary}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Wedding Events & Venues Section */}
          <section
            id="acara"
            className="py-14 sm:py-20 lg:py-28 px-4 sm:px-10 bg-[#F2F1EE] border-t border-[#E4E2DD]"
          >
            <div className="max-w-6xl mx-auto">
              <div className="max-w-2xl pb-10 sm:pb-12 border-b border-[#D6D3CB]">
                <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
                  {t.events.eyebrow}
                </p>
                <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
                  {t.events.title}
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
                  {t.events.subtitle}
                </p>
              </div>

              <div className="mt-10 sm:mt-12 space-y-8 sm:space-y-12">
                {weddingEvents.map((event, idx) => {
                  const venueFrameClass =
                    idx === 0
                      ? 'rounded-t-[6.5rem] sm:rounded-t-[8.5rem] rounded-b-[1.5rem]'
                      : 'rounded-tl-[4rem] rounded-br-[4rem] rounded-tr-[1.5rem] rounded-bl-[1.5rem]';

                  return (
                    <article
                      key={event.id}
                      className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E4E2DD] rounded-[2rem] overflow-hidden items-stretch shadow-xs"
                    >
                      <div className="lg:col-span-6 p-3 sm:p-5 flex items-center">
                        <div
                          className={`w-full h-full min-h-[240px] sm:min-h-[320px] aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#E9E6DF] ${venueFrameClass}`}
                        >
                          <ResilientImage
                            src={event.image}
                            alt={event.imageAlt}
                            fallbackTitle={event.venueName}
                            fallbackSubtitle={event.dateDisplay}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>

                      <div className="lg:col-span-6 p-5 sm:p-10 lg:p-12 flex flex-col justify-between gap-7 sm:gap-8 min-w-0">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B6A66]">
                            <span className="font-mono tabular-nums text-[#2D4739] font-medium">
                              {event.indexLabel}.
                            </span>
                            <span>{event.subtitle}</span>
                          </div>

                          <h3 className="mt-2 font-editorial text-[clamp(1.75rem,7.2vw,2.25rem)] text-[#141413] leading-tight">
                            {event.title}
                          </h3>

                          <dl className="mt-6 sm:mt-7 space-y-4 text-sm border-t border-[#E4E2DD] pt-5 sm:pt-6">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-4">
                              <dt className="text-xs sm:text-sm text-[#6B6A66]">{t.events.dayDateLabel}</dt>
                              <dd className="sm:col-span-2 font-medium text-[#141413]">
                                {event.dayName}, {event.dateDisplay}
                              </dd>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-4">
                              <dt className="text-xs sm:text-sm text-[#6B6A66]">{t.events.timeLabel}</dt>
                              <dd className="sm:col-span-2 font-mono tabular-nums text-[#141413]">
                                {event.timeDisplay}
                              </dd>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-4">
                              <dt className="text-xs sm:text-sm text-[#6B6A66]">{t.events.venueLabel}</dt>
                              <dd className="sm:col-span-2 text-[#141413]">
                                <span className="font-medium block">{event.venueName}</span>
                                <span className="text-xs text-[#575652] leading-relaxed block mt-0.5">
                                  {event.venueAddress}
                                </span>
                              </dd>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0.5 sm:gap-4">
                              <dt className="text-xs sm:text-sm text-[#6B6A66]">{t.events.dressCodeLabel}</dt>
                              <dd className="sm:col-span-2 text-[#575652]">{event.dressCode}</dd>
                            </div>
                          </dl>
                        </div>

                        <div className="pt-5 border-t border-[#E4E2DD] flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                          <a
                            href={event.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>{t.events.mapsCta}</span>
                          </a>
                          <a
                            href={buildLocalizedGoogleCalendarUrl(event, lang)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[#E4E2DD] text-[#141413] text-xs font-medium hover:bg-[#FAF9F7] transition-colors whitespace-nowrap"
                          >
                            <CalendarPlus className="w-3.5 h-3.5 text-[#2D4739] shrink-0" />
                            <span>{t.events.calendarCta}</span>
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Editorial Lookbook Gallery */}
          <GallerySection />

          {/* Live Firestore RSVP & Guestbook Wishes */}
          <RsvpWishesSection initialGuestName={invitedGuestName} />

          {/* Digital Wedding Gift (Bank Transfer + Scannable QRIS Barcode) */}
          <WeddingGiftSection />
        </main>

        {/* Quiet Editorial Footer with Mobile Safe Bottom Space for Floating Buttons */}
        <footer className="bg-[#141413] text-[#FAF9F7] pt-14 pb-24 sm:py-16 lg:py-20 px-4 sm:px-10">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-8 sm:gap-10">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.18em] text-[#A8B5AD] mb-3">{t.footer.thankYou}</p>
              <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-white leading-tight text-balance">
                {coupleData.bride.fullName} &amp; {coupleData.groom.fullName}
              </h2>
              <p className="mt-4 text-sm text-white/75 leading-relaxed">
                {t.footer.message}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                <span>{t.footer.family1}</span>
                <span aria-hidden="true">·</span>
                <span>{t.footer.family2}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <a
                href="#beranda"
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {t.footer.backToTop}
              </a>
            </div>
          </div>

          <div className="max-w-6xl mx-auto mt-10 sm:mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-white/55">
            <span className="leading-relaxed">
              {t.footer.summaryLine}
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span>{t.footer.exclusiveNote}</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <button
                type="button"
                onClick={handleOpenHostPanel}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-white/45 hover:text-white/85 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>{t.footer.hostAccess}</span>
              </button>
            </div>
          </div>
        </footer>

        {/* Floating Language Switcher (Bottom-Left) */}
        <LanguageSwitcher />

        {/* Floating Music Controller (Bottom-Right) */}
        {isOpened && <MusicPlayer />}

        {/* PIN / Admin Google Verification for Host Link Generator */}
        <HostAccessModal
          open={hostGateOpen}
          onClose={() => setHostGateOpen(false)}
          onVerified={handleHostVerified}
        />
      </div>
    </ErrorBoundary>
  );
}
