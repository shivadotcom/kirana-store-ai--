import React, { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import {
  getImmediateRealPhotos,
  fetchRealProductPhotos,
} from "../utils/productImages";

export default function ProductPhotoSlider({ item, onOpenLightbox }) {
  const [photos, setPhotos] = useState(() => getImmediateRealPhotos(item));
  const [index, setIndex] = useState(0);
  const [imgErrorMap, setImgErrorMap] = useState({});
  const touchStartX = useRef(null);

  useEffect(() => {
    let active = true;
    const immediate = getImmediateRealPhotos(item);
    if (immediate.length > 0) {
      setPhotos(immediate);
      return;
    }
    fetchRealProductPhotos(item).then((fetched) => {
      if (active && Array.isArray(fetched) && fetched.length > 0) {
        setPhotos(fetched);
      }
    });
    return () => {
      active = false;
    };
  }, [item.id, item.barcode, item.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const validPhotos = photos.filter((p) => p?.src && !imgErrorMap[p.src]);
  const hasMultiple = validPhotos.length > 1;
  const safeIndex = validPhotos.length > 0 ? index % validPhotos.length : 0;
  const activePhoto = validPhotos[safeIndex];

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    if (!hasMultiple) return;
    setIndex((prev) => (prev + 1) % validPhotos.length);
  };

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    if (!hasMultiple) return;
    setIndex((prev) => (prev + validPhotos.length - 1) % validPhotos.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || !hasMultiple) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    touchStartX.current = null;
    if (Math.abs(diff) > 25) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
  };

  return (
    <div
      className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-slate-200 bg-white shrink-0 overflow-hidden select-none flex items-center justify-center group"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={() => {
        if (validPhotos.length > 0 && onOpenLightbox) {
          onOpenLightbox({ item, photos: validPhotos, index: safeIndex });
        }
      }}
    >
      {activePhoto ? (
        <>
          <img
            src={activePhoto.src}
            alt={`${item.name} - ${activePhoto.label}`}
            loading="lazy"
            onError={() =>
              setImgErrorMap((prev) => ({ ...prev, [activePhoto.src]: true }))
            }
            className="w-full h-full object-contain p-1 bg-white cursor-pointer"
          />

          {/* Slide Arrows & Dots when 2nd photo (Back Details) exists */}
          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous photo"
                className="absolute left-0.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/90 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:bg-white cursor-pointer"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next photo"
                className="absolute right-0.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white/90 border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:bg-white cursor-pointer"
              >
                <ChevronRight className="w-3 h-3" />
              </button>

              {/* Indicator Dots */}
              <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-slate-900/55">
                {validPhotos.map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-all ${
                      i === safeIndex ? "bg-white scale-110" : "bg-white/45"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 text-slate-300">
          <Package className="w-7 h-7" />
          <span className="text-[9px] font-medium text-slate-400">No photo</span>
        </div>
      )}
    </div>
  );
}
