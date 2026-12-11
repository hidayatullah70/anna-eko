import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { type GalleryCategory, type GalleryPhoto, type GallerySilhouette } from '../lib/weddingData';
import { getLocalizedGalleryPhotos } from '../lib/weddingDataTranslations';
import { ResilientImage } from './ResilientImage';

type FilterTab = 'semua' | GalleryCategory;

function getSilhouetteClasses(silhouette: GallerySilhouette): {
  outer: string;
  inner: string;
} {
  switch (silhouette) {
    case 'arch':
      return {
        outer: 'rounded-t-[999px] rounded-b-[2rem]',
        inner: 'rounded-t-[999px] rounded-b-[1.5rem]',
      };
    case 'oval':
      return {
        outer: 'rounded-[999px]',
        inner: 'rounded-[999px]',
      };
    case 'leaf-right':
      return {
        outer: 'rounded-tl-[1.5rem] rounded-br-[1.5rem] rounded-tr-[4.5rem] rounded-bl-[4.5rem]',
        inner: 'rounded-tl-[1.1rem] rounded-br-[1.1rem] rounded-tr-[4rem] rounded-bl-[4rem]',
      };
    case 'leaf-left':
      return {
        outer: 'rounded-tr-[1.5rem] rounded-bl-[1.5rem] rounded-tl-[4.5rem] rounded-br-[4.5rem]',
        inner: 'rounded-tr-[1.1rem] rounded-bl-[1.1rem] rounded-tl-[4rem] rounded-br-[4rem]',
      };
    case 'dome':
      return {
        outer: 'rounded-t-[5.5rem] rounded-b-[2rem]',
        inner: 'rounded-t-[5rem] rounded-b-[1.5rem]',
      };
    case 'soft':
    default:
      return {
        outer: 'rounded-[2.25rem]',
        inner: 'rounded-[1.75rem]',
      };
  }
}

function getGridSpanClass(index: number, total: number, aspect: GalleryPhoto['aspect']): string {
  if (total <= 2) {
    return 'md:col-span-6 aspect-[4/3]';
  }
  if (total <= 4) {
    if (aspect === 'portrait') return 'md:col-span-6 lg:col-span-3 aspect-[3/4]';
    return 'md:col-span-6 lg:col-span-6 aspect-[4/3]';
  }

  // Editorial curated 10-photo rhythm on 12-column desktop grid
  const pattern = [
    'md:col-span-5 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[540px]',
    'md:col-span-7 aspect-[16/10]',
    'md:col-span-3 aspect-[3/4]',
    'md:col-span-4 aspect-[3/4]',
    'md:col-span-7 aspect-[16/10]',
    'md:col-span-5 aspect-[4/3]',
    'md:col-span-4 aspect-[4/3]',
    'md:col-span-4 aspect-[4/3]',
    'md:col-span-4 aspect-[4/3]',
    'md:col-span-12 aspect-[16/9] md:aspect-[21/9]',
  ];
  return pattern[index % pattern.length];
}

export function GallerySection() {
  const { lang, t } = useLanguage();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('semua');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const filterTabs: { id: FilterTab; label: string }[] = useMemo(
    () => [
      { id: 'semua', label: t.gallery.tabAll },
      { id: 'mempelai', label: t.gallery.tabMempelai },
      { id: 'cerita', label: t.gallery.tabCerita },
      { id: 'lokasi', label: t.gallery.tabLokasi },
    ],
    [t],
  );

  const photos = useMemo(() => getLocalizedGalleryPhotos(lang), [lang]);

  const visiblePhotos = useMemo(() => {
    if (activeFilter === 'semua') return photos;
    return photos.filter((photo) => photo.category === activeFilter);
  }, [activeFilter, photos]);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % visiblePhotos.length,
        );
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + visiblePhotos.length) % visiblePhotos.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, visiblePhotos.length]);

  const activePhoto: GalleryPhoto | null =
    selectedIndex !== null && visiblePhotos[selectedIndex]
      ? visiblePhotos[selectedIndex]
      : null;

  const handleSelectFilter = (tab: FilterTab) => {
    setActiveFilter(tab);
    setSelectedIndex(null);
  };

  return (
    <section
      id="galeri"
      className="py-14 sm:py-20 lg:py-28 px-4 sm:px-10 bg-white border-t border-[#E4E2DD]"
    >
      <div className="max-w-6xl mx-auto">
        {/* Header + Interactive Category Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-[#E4E2DD]">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
              {t.gallery.eyebrow}
            </p>
            <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
              {t.gallery.title}
            </h2>
            <p className="mt-3 text-sm text-[#575652] leading-relaxed">
              {t.gallery.subtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={t.gallery.filterAria}
            className="flex items-center gap-1.5 p-1.5 bg-[#F2F1EE] rounded-full overflow-x-auto max-w-full"
          >
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectFilter(tab.id)}
                  className={`min-h-[40px] px-4 py-2 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#2D4739] text-white shadow-sm'
                      : 'text-[#575652] hover:text-[#141413]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Modern Sculpted Editorial Lookbook Grid */}
        <motion.div
          layout
          className="mt-9 sm:mt-12 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 lg:gap-7"
        >
          <AnimatePresence mode="popLayout">
            {visiblePhotos.map((photo, index) => {
              const shape = getSilhouetteClasses(photo.silhouette);
              const gridClass = getGridSpanClass(index, visiblePhotos.length, photo.aspect);
              const isOval = photo.silhouette === 'oval';

              return (
                <motion.button
                  key={photo.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  className={`group relative text-left p-2 bg-[#FAF9F7] border border-[#E4E2DD] hover:border-[#2D4739]/40 hover:-translate-y-1 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] cursor-pointer ${shape.outer} ${gridClass}`}
                >
                  <div
                    className={`relative w-full h-full overflow-hidden bg-[#EFECE6] ${shape.inner}`}
                  >
                    <ResilientImage
                      src={photo.src}
                      alt={photo.alt}
                      fallbackTitle={photo.caption}
                      fallbackSubtitle={photo.location}
                      className="w-full h-full object-cover object-top sm:object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                    />

                    {/* Measured Contrast Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-80 group-hover:opacity-95 transition-opacity duration-300" />

                    {/* Subtle Expand Affordance */}
                    <span
                      aria-hidden="true"
                      className={`absolute top-4 ${
                        isOval ? 'right-1/2 translate-x-1/2 top-5' : 'right-4'
                      } w-9 h-9 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300`}
                    >
                      <Expand className="w-4 h-4" />
                    </span>

                    {/* Caption Layer */}
                    <div
                      className={`absolute bottom-5 left-5 right-5 text-white ${
                        isOval ? 'text-center px-3 bottom-7' : ''
                      }`}
                    >
                      <p className="font-editorial text-[clamp(1.1rem,3.6vw,1.35rem)] leading-snug">
                        {photo.caption}
                      </p>
                      <p className="text-[11px] sm:text-xs text-white/80 mt-1">
                        {photo.location}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Fullscreen Modern Lightbox with Filmstrip Navigation */}
      <AnimatePresence>
        {activePhoto && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.caption}
            className="fixed inset-0 z-50 bg-[#0D0D0C]/95 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-8"
            onClick={() => setSelectedIndex(null)}
          >
            {/* Top Counter & Close */}
            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3 text-xs text-white/75">
                <span className="font-mono tabular-nums">
                  {String(selectedIndex + 1).padStart(2, '0')} /{' '}
                  {String(visiblePhotos.length).padStart(2, '0')}
                </span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="truncate max-w-[200px] sm:max-w-none">
                  {activePhoto.location}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label={t.gallery.closeAria}
                className="w-11 h-11 rounded-full flex items-center justify-center text-white bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Photo Viewport */}
            <div
              className="flex-1 min-h-0 flex items-center justify-center relative my-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex(
                    (selectedIndex - 1 + visiblePhotos.length) % visiblePhotos.length,
                  )
                }
                aria-label={t.gallery.prevAria}
                className="hidden sm:flex w-12 h-12 rounded-full items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors absolute left-0 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <motion.div
                key={activePhoto.id}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="max-h-[66vh] sm:max-h-[68vh] max-w-full flex items-center justify-center"
              >
                <ResilientImage
                  src={activePhoto.src}
                  alt={activePhoto.alt}
                  className="max-h-[66vh] sm:max-h-[68vh] max-w-full object-contain rounded-2xl sm:rounded-3xl shadow-2xl"
                />
              </motion.div>

              <button
                type="button"
                onClick={() =>
                  setSelectedIndex((selectedIndex + 1) % visiblePhotos.length)
                }
                aria-label={t.gallery.nextAria}
                className="hidden sm:flex w-12 h-12 rounded-full items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors absolute right-0 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Caption + Interactive Thumbnail Filmstrip */}
            <div
              className="border-t border-white/15 pt-4 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white">
                <div>
                  <p className="font-editorial text-xl sm:text-2xl leading-snug">
                    {activePhoto.caption}
                  </p>
                  <p className="text-xs text-white/70">{activePhoto.location}</p>
                </div>

                <div className="flex sm:hidden items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex(
                        (selectedIndex - 1 + visiblePhotos.length) % visiblePhotos.length,
                      )
                    }
                    className="min-h-[40px] px-4 py-2 rounded-full bg-white/10 text-xs text-white cursor-pointer"
                  >
                    {t.gallery.prevBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIndex((selectedIndex + 1) % visiblePhotos.length)
                    }
                    className="min-h-[40px] px-4 py-2 rounded-full bg-white/10 text-xs text-white cursor-pointer"
                  >
                    {t.gallery.nextBtn}
                  </button>
                </div>
              </div>

              {/* Thumbnail Filmstrip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {visiblePhotos.map((thumb, idx) => {
                  const isCurrent = idx === selectedIndex;
                  return (
                    <button
                      key={thumb.id}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      aria-label={`${t.gallery.viewPhotoPrefix} ${thumb.caption}`}
                      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 transition-all cursor-pointer ${
                        isCurrent
                          ? 'ring-2 ring-white opacity-100 scale-100'
                          : 'opacity-45 hover:opacity-80 scale-95'
                      }`}
                    >
                      <ResilientImage
                        src={thumb.src}
                        alt={thumb.alt}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
