import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GALLERY_PHOTOS, type GalleryPhoto } from '../lib/weddingData';
import { ResilientImage } from './ResilientImage';

export function GallerySection() {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedIndex(null);
      if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % GALLERY_PHOTOS.length,
        );
      }
      if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length,
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex]);

  const activePhoto: GalleryPhoto | null =
    selectedIndex !== null ? GALLERY_PHOTOS[selectedIndex] : null;

  return (
    <section id="galeri" className="py-20 lg:py-28 px-6 sm:px-10 bg-white border-t border-[#E4E2DD]">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[#E4E2DD]">
          <div>
            <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
              Lookbook Editorial
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-[#141413] leading-[1.08] text-balance">
              Momen &amp; Potret Pernikahan
            </h2>
          </div>
          <p className="text-sm text-[#575652] max-w-sm leading-relaxed">
            Klik foto mana saja untuk melihat tampilan penuh dalam galeri editorial kami.
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-12 gap-5">
          {GALLERY_PHOTOS.map((photo, index) => {
            const spanClass =
              index === 0
                ? 'md:col-span-5 md:row-span-2 aspect-[3/4] md:aspect-auto md:min-h-[540px]'
                : index === 1
                  ? 'md:col-span-7 aspect-[4/3]'
                  : index === 2 || index === 3
                    ? 'md:col-span-3 md:last:col-span-4 aspect-[3/4]'
                    : 'md:col-span-6 aspect-[16/10]';

            // Fine-tune row 2 so index 2 & 3 fill the 7 columns beside index 0
            const exactGridClass =
              index === 0
                ? 'md:col-span-5 md:row-span-2 aspect-[3/4] md:aspect-auto'
                : index === 1
                  ? 'md:col-span-7 aspect-[16/10]'
                  : index === 2
                    ? 'md:col-span-3 aspect-[4/5]'
                    : index === 3
                      ? 'md:col-span-4 aspect-[4/5]'
                      : index === 4
                        ? 'md:col-span-6 aspect-[16/10]'
                        : 'md:col-span-6 aspect-[16/10]';

            return (
              <button
                key={photo.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                className={`group relative overflow-hidden bg-[#EFECE6] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D4739] cursor-pointer ${exactGridClass || spanClass}`}
              >
                <ResilientImage
                  src={photo.src}
                  alt={photo.alt}
                  fallbackTitle={photo.caption}
                  fallbackSubtitle={photo.location}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-85 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="font-editorial text-xl leading-snug">{photo.caption}</p>
                  <p className="text-xs text-white/80 mt-0.5">{photo.location}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fullscreen High-Contrast Lightbox */}
      {activePhoto && selectedIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.caption}
          className="fixed inset-0 z-50 bg-[#0D0D0C]/95 flex flex-col justify-between p-5 sm:p-8"
          onClick={() => setSelectedIndex(null)}
        >
          <div className="flex items-center justify-between text-white">
            <span className="font-mono tabular-nums text-xs text-white/75">
              {String(selectedIndex + 1).padStart(2, '0')} /{' '}
              {String(GALLERY_PHOTOS.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label="Tutup galeri"
              className="w-11 h-11 flex items-center justify-center text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="flex-1 min-h-0 flex items-center justify-center relative my-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() =>
                setSelectedIndex(
                  (selectedIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length,
                )
              }
              aria-label="Foto sebelumnya"
              className="hidden sm:flex w-11 h-11 items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors absolute left-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <ResilientImage
              src={activePhoto.src}
              alt={activePhoto.alt}
              className="max-h-[75vh] max-w-full object-contain"
            />

            <button
              type="button"
              onClick={() =>
                setSelectedIndex((selectedIndex + 1) % GALLERY_PHOTOS.length)
              }
              aria-label="Foto berikutnya"
              className="hidden sm:flex w-11 h-11 items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors absolute right-0 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-white border-t border-white/15 pt-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="font-editorial text-2xl">{activePhoto.caption}</p>
              <p className="text-xs text-white/70">{activePhoto.location}</p>
            </div>
            <div className="flex sm:hidden items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex(
                    (selectedIndex - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length,
                  )
                }
                className="px-4 py-2 bg-white/10 text-xs text-white cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedIndex((selectedIndex + 1) % GALLERY_PHOTOS.length)
                }
                className="px-4 py-2 bg-white/10 text-xs text-white cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
