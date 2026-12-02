import React, { useState, useEffect, useRef } from 'react';
import './PlacementStoryCard.css';

function normalizeQuote(quote) {
  return String(quote || '').trim().replace(/^["“]+|["”]+$/g, '');
}

/**
 * Renders a placement photo inside an aspect-locked container using portrait-safe
 * cover framing (biased toward the upper subject) so headshots and landscape
 * photos fill the frame cleanly without cropped heads.
 */
export function PlacementStoryImage({
  src,
  alt,
  fallbackSrc,
  fallbackContent = null,
  aspectRatio = '4 / 3',
  height,
  borderRadius = '14px',
  border = '1px solid rgba(139, 92, 246, 0.35)',
  objectPosition = 'center 15%',
  style = {},
  children
}) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (!currentSrc || failed) return fallbackContent;

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        ...(height ? { height } : { aspectRatio }),
        borderRadius,
        overflow: 'hidden',
        border,
        background: 'linear-gradient(145deg, rgba(20, 14, 48, 0.95), rgba(8, 6, 24, 0.98))',
        ...style
      }}
    >
      <img
        src={currentSrc}
        alt={alt || 'Placed student'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition,
          display: 'block'
        }}
        onError={handleError}
      />
      {children}
    </div>
  );
}

/**
 * Certificate-Verification-style Student Placement Card (Image 2 design):
 * Header row with verified placement pill + package, split body with Student Name &
 * Placed Role on the left and compact cyan-framed portrait with badge on the right,
 * testimonial quote, and bottom divider footer.
 */
export default function PlacementStoryCard({ story, compact = false }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [story?.image]);

  if (!story) return null;

  const cleanQuote = normalizeQuote(story.quote);
  const hasImage = Boolean(story.image) && !imgFailed;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: compact ? '24px 22px' : '28px 26px',
        background: 'linear-gradient(160deg, rgba(30, 22, 68, 0.8), rgba(6, 6, 24, 0.9))',
        border: '1px solid #22d3ee',
        borderRadius: '22px',
        boxShadow: '0 0 28px rgba(34, 211, 238, 0.16)',
        display: 'flex',
        flexDirection: 'column',
        textAlign: 'left'
      }}
    >
      {/* Header Row: Status Badge & Package */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '18px', lineHeight: 1 }} aria-hidden="true">✅</span>
          <span
            style={{
              padding: '5px 13px',
              background: 'rgba(34, 211, 238, 0.15)',
              border: '1px solid #22d3ee',
              borderRadius: '999px',
              color: '#22d3ee',
              fontSize: '11.5px',
              fontWeight: '800',
              letterSpacing: '0.5px',
              textTransform: 'uppercase'
            }}
          >
            VERIFIED PLACEMENT
          </span>
        </div>

        {story.pkg && (
          <span style={{ fontSize: '13px', color: '#94a3b8' }}>
            Package: <strong style={{ color: '#fff', letterSpacing: '0.4px' }}>{story.pkg}</strong>
          </span>
        )}
      </div>

      {/* Main Split Body: Student Details Left + Portrait Right */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
          marginBottom: '20px'
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ marginBottom: '14px' }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.5)',
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                marginBottom: '4px'
              }}
            >
              STUDENT NAME
            </div>
            <h4
              style={{
                fontSize: 'clamp(19px, 3.8vw, 24px)',
                fontWeight: '800',
                color: '#fff',
                wordBreak: 'break-word',
                lineHeight: 1.2,
                margin: 0
              }}
            >
              {story.name}
            </h4>
          </div>

          {story.role && (
            <div>
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  color: 'rgba(255, 255, 255, 0.5)',
                  letterSpacing: '0.8px',
                  textTransform: 'uppercase',
                  marginBottom: '4px'
                }}
              >
                PLACED ROLE &amp; COMPANY
              </div>
              <div
                style={{
                  fontSize: 'clamp(13.5px, 2.5vw, 15.5px)',
                  fontWeight: '700',
                  color: '#e879f9',
                  lineHeight: 1.35,
                  wordBreak: 'break-word'
                }}
              >
                {story.role}
              </div>
            </div>
          )}
        </div>

        {/* Upper-Right Compact Student Portrait */}
        <div style={{ flexShrink: 0, textAlign: 'center' }}>
          {hasImage ? (
            <div style={{ position: 'relative', display: 'inline-block' }}>
              <img
                src={story.image}
                alt={story.name}
                className="gv-placement-cert-photo-box"
                style={{
                  borderRadius: '14px',
                  objectFit: 'cover',
                  objectPosition: 'center 15%',
                  border: '2px solid #38bdf8',
                  boxShadow: '0 8px 20px rgba(56, 189, 248, 0.3)',
                  display: 'block'
                }}
                onError={() => setImgFailed(true)}
              />
              <span
                style={{
                  position: 'absolute',
                  bottom: '-6px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #0ea5e9, #38bdf8)',
                  color: '#000',
                  fontSize: '8.5px',
                  fontWeight: '900',
                  letterSpacing: '0.5px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.5)'
                }}
              >
                PLACED
              </span>
            </div>
          ) : (
            <div
              className="gv-placement-cert-photo-box"
              style={{
                borderRadius: '14px',
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.25), rgba(56, 189, 248, 0.15))',
                border: '2px dashed rgba(56, 189, 248, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
              }}
            >
              <span style={{ fontSize: '28px' }}>🎓</span>
              <span style={{ fontSize: '9px', color: '#38bdf8', fontWeight: '800', letterSpacing: '0.5px' }}>
                PLACED ALUMNI
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Testimonial Quote */}
      {cleanQuote && (
        <div style={{ marginBottom: '20px', flex: 1 }}>
          <div
            style={{
              fontSize: '11px',
              color: 'rgba(255, 255, 255, 0.5)',
              marginBottom: '6px',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              fontWeight: '700'
            }}
          >
            STUDENT TESTIMONIAL
          </div>
          <p
            style={{
              fontSize: compact ? '13px' : '13.5px',
              color: '#cbd5e1',
              lineHeight: 1.6,
              fontStyle: 'italic',
              margin: 0
            }}
          >
            "{cleanQuote}"
          </p>
        </div>
      )}

      {/* Footer Divider */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: '14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          fontSize: '12px',
          color: '#94a3b8',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px'
        }}
      >
        <span>GV DesignTech Placement Cell</span>
        <span>Oddanchatram, Tamil Nadu</span>
      </div>
    </div>
  );
}

/**
 * Displays Certificate-style placement cards.
 * - `variant="responsive"` (Placement page): 2-column grid on desktop, scroll carousel on mobile.
 * - `variant="carousel"` (Home page): Recent-Activities 3D coverflow scroll carousel on desktop
 *   and horizontal scroll carousel on mobile.
 */
export function PlacementStoriesShowcase({ stories = [], compact = false, variant = 'responsive' }) {
  const list = Array.isArray(stories) ? stories.filter(Boolean) : [];
  const total = list.length;

  // Desktop 3D carousel state
  const [activeSlide, setActiveSlide] = useState(0);
  const [desktopPaused, setDesktopPaused] = useState(false);

  // Mobile seamless continuous loop when total > 1: [lastClone, ...list, firstClone]
  const [trackIndex, setTrackIndex] = useState(total > 1 ? 1 : 0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [mobilePaused, setMobilePaused] = useState(false);
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const snapSilently = (targetIndex) => {
    setTransitionEnabled(false);
    setTrackIndex(targetIndex);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransitionEnabled(true));
    });
  };

  useEffect(() => {
    setActiveSlide((prev) => (total > 0 ? prev % total : 0));
    setTransitionEnabled(false);
    setTrackIndex(total > 1 ? 1 : 0);
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransitionEnabled(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [total]);

  // Auto-scroll for desktop 3D coverflow carousel (Home page)
  useEffect(() => {
    if (variant !== 'carousel' || total <= 1 || desktopPaused) return undefined;
    const timer = setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % total);
    }, 4300);
    return () => clearTimeout(timer);
  }, [variant, total, desktopPaused, activeSlide]);

  // Auto-scroll for mobile carousel
  useEffect(() => {
    if (total <= 1 || mobilePaused) return undefined;
    const timer = setTimeout(() => {
      setTransitionEnabled(true);
      setTrackIndex((prev) => (prev >= total + 1 ? total + 1 : prev + 1));
    }, 4300);
    return () => clearTimeout(timer);
  }, [total, mobilePaused, trackIndex]);

  useEffect(() => {
    if (total <= 1) return undefined;
    if (trackIndex >= total + 1) {
      const t = setTimeout(() => snapSilently(1), 580);
      return () => clearTimeout(t);
    }
    if (trackIndex <= 0) {
      const t = setTimeout(() => snapSilently(total), 580);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [trackIndex, total]);

  if (total === 0) return null;

  const slides = total > 1 ? [list[total - 1], ...list, list[0]] : list;
  const activeDot = total > 1 ? (trackIndex - 1 + total) % total : 0;
  const tallestStory = list.reduce(
    (best, cur) => {
      const scoreCur = (cur.quote?.length || 0) + (cur.role?.length || 0) * 1.5;
      const scoreBest = (best.quote?.length || 0) + (best.role?.length || 0) * 1.5;
      return scoreCur > scoreBest ? cur : best;
    },
    list[0]
  );

  const getDesktopSlideClass = (index) => {
    if (total === 2) {
      if (index === activeSlide) return 'gv-placement-3d-active';
      return activeSlide === 0 ? 'gv-placement-3d-next' : 'gv-placement-3d-prev';
    }
    let diff = ((index - activeSlide) % total + total) % total;
    if (diff > total / 2) diff -= total;
    if (diff === 0) return 'gv-placement-3d-active';
    if (diff === -1) return 'gv-placement-3d-prev';
    if (diff === 1) return 'gv-placement-3d-next';
    if (diff === -2) return 'gv-placement-3d-prev2';
    if (diff === 2) return 'gv-placement-3d-next2';
    return diff < 0 ? 'gv-placement-3d-hidden-l' : 'gv-placement-3d-hidden-r';
  };

  const prevDesktopSlide = () => {
    if (total <= 1) return;
    setActiveSlide((prev) => (prev - 1 + total) % total);
  };

  const nextDesktopSlide = () => {
    if (total <= 1) return;
    setActiveSlide((prev) => (prev + 1) % total);
  };

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget || total <= 1) return;
    if (trackIndex >= total + 1) {
      snapSilently(1);
    } else if (trackIndex <= 0) {
      snapSilently(total);
    }
  };

  const goPrev = () => {
    if (total <= 1 || trackIndex <= 0) return;
    setTransitionEnabled(true);
    setTrackIndex((prev) => prev - 1);
  };

  const goNext = () => {
    if (total <= 1 || trackIndex >= total + 1) return;
    setTransitionEnabled(true);
    setTrackIndex((prev) => prev + 1);
  };

  const goToSlide = (idx) => {
    if (total <= 1) return;
    setTransitionEnabled(true);
    setTrackIndex(idx + 1);
  };

  const handleTouchStart = (e) => {
    setMobilePaused(true);
    if (e.touches && e.touches[0]) {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current !== null && e.changedTouches && e.changedTouches[0]) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      const dy = e.changedTouches[0].clientY - (touchStartY.current ?? e.changedTouches[0].clientY);
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goNext();
        else goPrev();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
    setMobilePaused(false);
  };

  return (
    <>
      {variant === 'carousel' ? (
        /* Desktop 3D Coverflow Scroll Carousel (Home page system view) */
        <div
          className="gv-placement-desktop-3d"
          onMouseEnter={() => setDesktopPaused(true)}
          onMouseLeave={() => setDesktopPaused(false)}
        >
          <div className="gv-placement-3d-stage">
            <div className="gv-placement-3d-track">
              {/* Hidden sizer ensures track matches tallest card height without clipping */}
              <div className="gv-placement-3d-sizer" aria-hidden="true">
                <PlacementStoryCard story={tallestStory} compact={compact} />
              </div>

              {list.map((story, idx) => (
                <div
                  key={story.id || idx}
                  className={`gv-placement-3d-slide ${getDesktopSlideClass(idx)}`}
                  onClick={() => setActiveSlide(idx)}
                >
                  <PlacementStoryCard story={story} compact={compact} />
                </div>
              ))}
            </div>

            <button
              type="button"
              className="gv-placement-3d-nav gv-placement-3d-nav-prev"
              onClick={prevDesktopSlide}
              aria-label="Previous Placement Highlight"
            >
              ‹
            </button>
            <button
              type="button"
              className="gv-placement-3d-nav gv-placement-3d-nav-next"
              onClick={nextDesktopSlide}
              aria-label="Next Placement Highlight"
            >
              ›
            </button>
          </div>

          <div className="gv-placement-dots">
            {list.map((story, idx) => (
              <button
                key={story.id || idx}
                type="button"
                className={`gv-placement-dot ${idx === activeSlide ? 'gv-placement-dot-active' : ''}`}
                onClick={() => setActiveSlide(idx)}
                aria-label={`View placement highlight ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      ) : (
        /* Desktop Grid (Placement page system view) */
        <div className={`gv-placement-desktop-grid ${compact ? 'gv-placement-compact' : ''}`}>
          {list.map((story, idx) => (
            <PlacementStoryCard key={story.id || idx} story={story} compact={compact} />
          ))}
        </div>
      )}

      {/* Mobile Scroll Carousel (Recent Activities Scroll Design) */}
      <div className="gv-placement-mobile-carousel">
        <div
          className="gv-placement-stage"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => setMobilePaused(false)}
        >
          <div
            className={`gv-placement-track ${transitionEnabled ? 'gv-placement-track-animated' : ''}`}
            style={{ transform: `translate3d(-${trackIndex * 100}%, 0, 0)` }}
            onTransitionEnd={handleTransitionEnd}
          >
            {slides.map((story, idx) => {
              const isActive = idx === trackIndex;
              return (
                <div
                  key={`${story.id || 'story'}-${idx}`}
                  className={`gv-placement-slide ${isActive ? 'gv-placement-slide-active' : 'gv-placement-slide-inactive'}`}
                >
                  <PlacementStoryCard story={story} compact={compact} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Scroll Navigation Controls + Glowing Pagination Pill Dots */}
        <div className="gv-placement-controls">
          <button
            type="button"
            className="gv-placement-nav gv-placement-nav-prev"
            onClick={goPrev}
            aria-label="Previous Placed Student"
          >
            ‹
          </button>

          <div className="gv-placement-dots">
            {list.map((story, idx) => (
              <button
                key={story.id || idx}
                type="button"
                className={`gv-placement-dot ${idx === activeDot ? 'gv-placement-dot-active' : ''}`}
                onClick={() => goToSlide(idx)}
                aria-label={`View placed student ${idx + 1}`}
              />
            ))}
          </div>

          <button
            type="button"
            className="gv-placement-nav gv-placement-nav-next"
            onClick={goNext}
            aria-label="Next Placed Student"
          >
            ›
          </button>
        </div>
      </div>
    </>
  );
}
