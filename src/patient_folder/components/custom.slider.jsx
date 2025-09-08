import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

/**
 * CustomSlider
 * - Children-based slider, autoplay, arrows, dots
 * - No external deps, Tailwind-friendly classes
 */
const CustomSlider = ({
  children,
  autoPlay = true,
  interval = 3500,
  showArrows = true,
  showDots = true,
  className = '',
  slideHeightClass = 'h-40 sm:h-48 md:h-56', // keep images not too big
  // Responsive slides to show; tailwind-like breakpoints
  slidesToShowConfig = { base: 2, sm: 2, md: 3, lg: 4 },
}) => {
  const slides = useMemo(() => React.Children.toArray(children).filter(Boolean), [children]);
  const [index, setIndex] = useState(0); // tile-based index
  const timerRef = useRef(null);

  const [slidesToShow, setSlidesToShow] = useState(1);
  useEffect(() => {
    const computeSlidesToShow = () => {
      const w = typeof window !== 'undefined' ? window.innerWidth : 1024;
      if (w >= 1024) return slidesToShowConfig.lg ?? slidesToShowConfig.md ?? slidesToShowConfig.sm ?? slidesToShowConfig.base ?? 1;
      if (w >= 768) return slidesToShowConfig.md ?? slidesToShowConfig.sm ?? slidesToShowConfig.base ?? 1;
      if (w >= 640) return slidesToShowConfig.sm ?? slidesToShowConfig.base ?? 1;
      return slidesToShowConfig.base ?? 1;
    };
    const apply = () => setSlidesToShow(Math.max(1, Math.min(slides.length || 1, computeSlidesToShow())));
    apply();
    window.addEventListener('resize', apply);
    return () => window.removeEventListener('resize', apply);
  }, [slides.length, slidesToShowConfig.base, slidesToShowConfig.sm, slidesToShowConfig.md, slidesToShowConfig.lg]);

  const maxIndex = Math.max(0, (slides.length || 0) - slidesToShow);
  const goTo = (i) => setIndex(Math.max(0, Math.min(maxIndex, i)));
  const next = () => {
    if (index >= maxIndex) {
      setIndex(0);
    } else {
      setIndex(index + 1);
    }
  };
  const prev = () => {
    if (index <= 0) {
      setIndex(maxIndex);
    } else {
      setIndex(index - 1);
    }
  };

  useEffect(() => {
    if (!autoPlay || slides.length <= slidesToShow) return;
    timerRef.current = setInterval(next, interval);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoPlay, interval, slides.length, slidesToShow, index]);

  // Pause on hover
  const onMouseEnter = () => timerRef.current && clearInterval(timerRef.current);
  const onMouseLeave = () => {
    if (autoPlay && slides.length > 1) timerRef.current = setInterval(next, interval);
  };

  // Keyboard navigation
  const containerRef = useRef(null);
  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'ArrowRight') next();
  };

  // Touch swipe
  const touchStartX = useRef(null);
  const onTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchEnd = (e) => {
    if (touchStartX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (dx > 40) prev();
    if (dx < -40) next();
    touchStartX.current = null;
  };

  const widthPercent = 100 / Math.max(1, slidesToShow);
  const translatePercent = index * widthPercent;

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${className}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      role="region"
      aria-roledescription="carousel"
      aria-label="Galerie"
    >
      <div className={`overflow-hidden rounded-xl bg-gray-50`}>
        <div
          className="flex flex-nowrap transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${translatePercent}%)`, willChange: 'transform' }}
        >
          {slides.map((child, i) => (
            <div key={i} className="flex-none" style={{ width: `${widthPercent}%` }}>
              <div className={`flex items-center justify-center ${slideHeightClass} bg-transparent p-1 sm:p-1.5 select-none`}>
                {/* Force contained images without stretching */}
                {React.isValidElement(child)
                  ? React.cloneElement(child, {
                      className: `${child.props.className || ''} object-contain w-full h-full rounded-md shadow-sm`.trim(),
                      draggable: false,
                      onDragStart: (e) => { try { e.preventDefault(); } catch (_) {} },
                      style: { ...(child.props.style || {}), userSelect: 'none' },
                    })
                  : child}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showArrows && slides.length > slidesToShow && (
        <>
          {/* gradient edges for readability */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white/90 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white/90 to-transparent" />

          <button
            type="button"
            onClick={prev}
            className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 bg-white/95 hover:bg-white text-gray-700 rounded-full p-2.5 shadow ring-1 ring-gray-200"
            aria-label="Précédent"
          >
            <FaChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={next}
            className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 bg-white/95 hover:bg-white text-gray-700 rounded-full p-2.5 shadow ring-1 ring-gray-200"
            aria-label="Suivant"
          >
            <FaChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {showDots && slides.length > slidesToShow && (
        <div className="flex justify-center gap-2 mt-3">
          {Array.from({ length: Math.ceil(slides.length / slidesToShow) }, (_, page) => (
            <button
              key={page}
              type="button"
              onClick={() => goTo(page * slidesToShow)}
              className={`w-2 h-2 rounded-full ${index >= page * slidesToShow && index < (page + 1) * slidesToShow ? 'bg-blue-600' : 'bg-gray-300'}`}
              aria-label={`Aller à la page ${page + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CustomSlider;
