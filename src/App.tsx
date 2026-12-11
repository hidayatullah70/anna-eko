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
import { ResilientImage } from './components/ResilientImage';
import { weddingAudio } from './lib/audioEngine';
import { auth, HOST_ADMIN_EMAIL } from './lib/firebase';
import {
  buildGoogleCalendarUrl,
  COUPLE_DATA,
  STORY_CHAPTERS,
  WEDDING_EVENTS,
} from './lib/weddingData';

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

export default function App() {
  const [invitedGuestName, setInvitedGuestName] = useState<string>(() => getGuestNameFromUrl());
  const [isAdminMode, setIsAdminMode] = useState<boolean>(() => getIsAdminModeFromUrl());
  const [hostGateOpen, setHostGateOpen] = useState(false);
  const [isOpened, setIsOpened] = useState(false);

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

        {/* Top Bar Contract: 3 zones separated by gap-8 (Wordmark — 5 nav links — 1 primary CTA) */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E2DD]">
          <div className="max-w-6xl mx-auto h-full px-6 sm:px-10 flex items-center justify-between gap-8">
            <a
              href="#beranda"
              className="font-editorial text-xl sm:text-2xl font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0"
            >
              Anna &amp; Eko
            </a>

            <nav
              aria-label="Navigasi utama"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575652]"
            >
              <a
                href="#mempelai"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Mempelai
              </a>
              <a
                href="#acara"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Acara
              </a>
              <a
                href="#galeri"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Galeri
              </a>
              <a
                href="#rsvp"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                RSVP
              </a>
              <a
                href="#kado"
                className="hover:text-[#141413] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Kado
              </a>
            </nav>

            <div className="flex items-center shrink-0">
              <a
                href="#rsvp"
                className="inline-flex items-center justify-center px-4 py-2 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] transition-colors whitespace-nowrap shrink-0"
              >
                Konfirmasi RSVP
              </a>
            </div>
          </div>
        </header>

        <main>
          {/* Hero Section: Balanced 2-Column Editorial Split */}
          <section id="beranda" className="max-w-6xl mx-auto px-6 sm:px-10 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between py-2">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6B6A66]">
                    <span className="text-[#2D4739] font-medium">Undangan Pernikahan</span>
                    <span aria-hidden="true">·</span>
                    <span>Jakarta</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">31.12.2026 — 01.01.2027</span>
                  </div>

                  <h1 className="mt-6 font-editorial text-[clamp(2.75rem,5.2vw,4.75rem)] leading-[1.02] tracking-tight text-[#141413] text-balance">
                    Anna Susanna
                    <span className="block italic font-normal text-[#2D4739] text-[0.7em] my-1">
                      &amp;
                    </span>
                    Eko Susanto
                  </h1>

                  <p className="mt-6 text-sm sm:text-base text-[#575652] leading-relaxed max-w-lg">
                    {invitedGuestName ? (
                      <>
                        Kepada Yth.{' '}
                        <span className="font-semibold text-[#141413]">{invitedGuestName}</span>,
                        dengan memohon rahmat dan ridho Allah SWT, kami mengundang Anda untuk
                        merayakan awal perjalanan baru kami di penghujung 2026 dan awal 2027.
                      </>
                    ) : (
                      <>
                        Dengan memohon rahmat dan ridho Allah SWT, kami mengundang
                        Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari
                        pernikahan kami di Jakarta.
                      </>
                    )}
                  </p>
                </div>

                <div className="mt-10 pt-8 border-t border-[#E4E2DD]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#575652] mb-8">
                    <div>
                      <p className="text-[#6B6A66]">Akad Nikah</p>
                      <p className="mt-1 font-medium text-[#141413]">Kamis, 31 Desember 2026</p>
                      <p className="mt-0.5">Masjid At-Tien, TMII</p>
                    </div>
                    <div>
                      <p className="text-[#6B6A66]">Resepsi Pernikahan</p>
                      <p className="mt-1 font-medium text-[#141413]">Jumat, 1 Januari 2027</p>
                      <p className="mt-0.5">Balai Sarbini Jakarta</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <a
                      href="#rsvp"
                      className="inline-flex items-center justify-center px-6 py-3 bg-[#141413] text-white text-sm font-medium hover:bg-[#2D4739] transition-colors whitespace-nowrap shrink-0"
                    >
                      Konfirmasi Kehadiran
                    </a>
                    <a
                      href="#acara"
                      className="text-sm font-medium text-[#2D4739] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                    >
                      Lihat Jadwal &amp; Lokasi →
                    </a>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="w-full h-full min-h-[420px] lg:min-h-[600px] overflow-hidden bg-[#EFECE6]">
                  <ResilientImage
                    src={COUPLE_DATA.heroImage}
                    alt={COUPLE_DATA.heroImageAlt}
                    fallbackTitle="Anna Susanna & Eko Susanto"
                    fallbackSubtitle="31 Desember 2026 · 1 Januari 2027"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Full-Width Live Countdown Strip */}
          <CountdownStrip />

          {/* Subtle Editorial Marquee Divider */}
          <div
            aria-hidden="true"
            className="overflow-hidden border-b border-[#E4E2DD] bg-[#F2F1EE] py-3.5 text-xs tracking-[0.2em] text-[#575652]"
          >
            <div className="animate-editorial-marquee">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8 whitespace-nowrap">
                  <span>ANNA SUSANNA &amp; EKO SUSANTO</span>
                  <span>·</span>
                  <span>AKAD 31 DESEMBER 2026 · MASJID AT-TIEN TMII</span>
                  <span>·</span>
                  <span>RESEPSI 1 JANUARI 2027 · BALAI SARBINI JAKARTA</span>
                  <span>·</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sacred Quote & Bride/Groom Editorial Section */}
          <section id="mempelai" className="py-20 lg:py-28 px-6 sm:px-10 bg-[#FAF9F7]">
            <div className="max-w-6xl mx-auto">
              {/* Opening Prayer & Verse */}
              <div className="max-w-3xl mx-auto text-center pb-16 lg:pb-20 border-b border-[#E4E2DD]">
                <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-5">
                  Bismillahirrahmanirrahim
                </p>
                <p
                  dir="rtl"
                  lang="ar"
                  className="font-editorial text-2xl sm:text-3xl leading-relaxed text-[#141413]"
                >
                  {COUPLE_DATA.quote.arabic}
                </p>
                <p className="mt-6 font-editorial italic text-xl sm:text-2xl text-[#32312E] leading-relaxed text-balance">
                  &ldquo;{COUPLE_DATA.quote.translation}&rdquo;
                </p>
                <p className="mt-4 text-xs text-[#6B6A66]">{COUPLE_DATA.quote.source}</p>
              </div>

              {/* Couple Profiles */}
              <div className="mt-16 lg:mt-20 grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-16">
                {/* Bride: Anna Susanna */}
                <article className="flex flex-col">
                  <div className="aspect-[3/4] overflow-hidden bg-[#EFECE6]">
                    <ResilientImage
                      src={COUPLE_DATA.bride.portrait}
                      alt={COUPLE_DATA.bride.portraitAlt}
                      fallbackTitle={COUPLE_DATA.bride.fullName}
                      fallbackSubtitle={COUPLE_DATA.bride.parentLine}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-7">
                    <p className="text-xs tracking-[0.14em] text-[#2D4739] font-medium">
                      Mempelai Wanita
                    </p>
                    <h2 className="mt-2 font-editorial text-4xl sm:text-5xl text-[#141413] tracking-tight">
                      {COUPLE_DATA.bride.fullName}
                    </h2>
                    <p className="mt-2.5 text-sm font-medium text-[#32312E]">
                      {COUPLE_DATA.bride.parentLine}
                    </p>
                    <p className="mt-3 text-sm text-[#575652] leading-relaxed max-w-md">
                      {COUPLE_DATA.bride.bio}
                    </p>
                  </div>
                </article>

                {/* Groom: Eko Susanto */}
                <article className="flex flex-col md:mt-16">
                  <div className="aspect-[3/4] overflow-hidden bg-[#EFECE6]">
                    <ResilientImage
                      src={COUPLE_DATA.groom.portrait}
                      alt={COUPLE_DATA.groom.portraitAlt}
                      fallbackTitle={COUPLE_DATA.groom.fullName}
                      fallbackSubtitle={COUPLE_DATA.groom.parentLine}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-7">
                    <p className="text-xs tracking-[0.14em] text-[#2D4739] font-medium">
                      Mempelai Pria
                    </p>
                    <h2 className="mt-2 font-editorial text-4xl sm:text-5xl text-[#141413] tracking-tight">
                      {COUPLE_DATA.groom.fullName}
                    </h2>
                    <p className="mt-2.5 text-sm font-medium text-[#32312E]">
                      {COUPLE_DATA.groom.parentLine}
                    </p>
                    <p className="mt-3 text-sm text-[#575652] leading-relaxed max-w-md">
                      {COUPLE_DATA.groom.bio}
                    </p>
                  </div>
                </article>
              </div>

              {/* Editorial Love Story Timeline */}
              <div className="mt-20 lg:mt-28 pt-16 border-t border-[#E4E2DD]">
                <div className="max-w-xl mb-12">
                  <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
                    Cerita Kami
                  </p>
                  <h2 className="font-editorial text-4xl sm:text-5xl text-[#141413] leading-[1.08] text-balance">
                    Jejak Langkah Menuju Pelaminan
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                  {STORY_CHAPTERS.map((chapter) => (
                    <div key={chapter.year} className="pt-5 border-t border-[#D6D3CB]">
                      <p className="font-mono tabular-nums text-xs text-[#2D4739] font-medium">
                        {chapter.year}
                      </p>
                      <h3 className="mt-2 font-editorial text-2xl text-[#141413] leading-snug">
                        {chapter.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-[#575652] leading-relaxed">
                        {chapter.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Wedding Events & Venues Section */}
          <section
            id="acara"
            className="py-20 lg:py-28 px-6 sm:px-10 bg-[#F2F1EE] border-t border-[#E4E2DD]"
          >
            <div className="max-w-6xl mx-auto">
              <div className="max-w-2xl pb-12 border-b border-[#D6D3CB]">
                <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
                  Save the Date
                </p>
                <h2 className="font-editorial text-4xl sm:text-5xl text-[#141413] leading-[1.08] text-balance">
                  Rangkaian Acara &amp; Lokasi
                </h2>
                <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
                  Dua hari istimewa yang menyatukan akhir tahun 2026 dan awal tahun 2027 dalam
                  kebahagiaan keluarga besar kami.
                </p>
              </div>

              <div className="mt-12 space-y-12">
                {WEDDING_EVENTS.map((event) => (
                  <article
                    key={event.id}
                    className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E4E2DD] items-stretch"
                  >
                    <div className="lg:col-span-6 aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#E9E6DF]">
                      <ResilientImage
                        src={event.image}
                        alt={event.imageAlt}
                        fallbackTitle={event.venueName}
                        fallbackSubtitle={event.dateDisplay}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
                      <div>
                        <div className="flex items-center gap-2.5 text-xs text-[#6B6A66]">
                          <span className="font-mono tabular-nums text-[#2D4739] font-medium">
                            {event.indexLabel}.
                          </span>
                          <span>{event.subtitle}</span>
                        </div>

                        <h3 className="mt-2 font-editorial text-3xl sm:text-4xl text-[#141413]">
                          {event.title}
                        </h3>

                        <dl className="mt-7 space-y-4 text-sm border-t border-[#E4E2DD] pt-6">
                          <div className="grid grid-cols-3 gap-4">
                            <dt className="text-[#6B6A66]">Hari &amp; Tanggal</dt>
                            <dd className="col-span-2 font-medium text-[#141413]">
                              {event.dayName}, {event.dateDisplay}
                            </dd>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <dt className="text-[#6B6A66]">Waktu</dt>
                            <dd className="col-span-2 font-mono tabular-nums text-[#141413]">
                              {event.timeDisplay}
                            </dd>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <dt className="text-[#6B6A66]">Lokasi</dt>
                            <dd className="col-span-2 text-[#141413]">
                              <span className="font-medium block">{event.venueName}</span>
                              <span className="text-xs text-[#575652] leading-relaxed block mt-0.5">
                                {event.venueAddress}
                              </span>
                            </dd>
                          </div>
                          <div className="grid grid-cols-3 gap-4">
                            <dt className="text-[#6B6A66]">Busana</dt>
                            <dd className="col-span-2 text-[#575652]">{event.dressCode}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="pt-5 border-t border-[#E4E2DD] flex flex-wrap items-center gap-3">
                        <a
                          href={event.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Petunjuk Google Maps</span>
                        </a>
                        <a
                          href={buildGoogleCalendarUrl(event)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#E4E2DD] text-[#141413] text-xs font-medium hover:bg-[#FAF9F7] transition-colors whitespace-nowrap"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-[#2D4739]" />
                          <span>Simpan ke Kalender</span>
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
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

        {/* Quiet Editorial Footer */}
        <footer className="bg-[#141413] text-[#FAF9F7] py-16 lg:py-20 px-6 sm:px-10">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="max-w-xl">
              <p className="text-xs tracking-[0.18em] text-[#A8B5AD] mb-3">Terima Kasih</p>
              <h2 className="font-editorial text-4xl sm:text-5xl text-white leading-tight text-balance">
                Anna Susanna &amp; Eko Susanto
              </h2>
              <p className="mt-4 text-sm text-white/75 leading-relaxed">
                Merupakan suatu kehormatan dan kebahagiaan bagi kami sekeluarga apabila
                Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                <span>Keluarga Bapak Amir &amp; Ibu Wati</span>
                <span aria-hidden="true">·</span>
                <span>Keluarga Bapak Umar &amp; Ibu Wita</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <a
                href="#beranda"
                className="inline-flex items-center justify-center px-6 py-3 border border-white/25 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Kembali ke Atas ↑
              </a>
            </div>
          </div>

          <div className="max-w-6xl mx-auto mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-white/55">
            <span>
              31 Desember 2026 · Masjid At-Tien TMII · 1 Januari 2027 · Balai Sarbini Jakarta
            </span>
            <div className="flex items-center gap-4">
              <span>Undangan Pernikahan Eksklusif</span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <button
                type="button"
                onClick={handleOpenHostPanel}
                className="inline-flex items-center gap-1.5 text-white/40 hover:text-white/80 transition-colors cursor-pointer"
              >
                <Lock className="w-3 h-3" aria-hidden="true" />
                <span>Akses Tuan Rumah</span>
              </button>
            </div>
          </div>
        </footer>

        {/* Floating Music Controller */}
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
