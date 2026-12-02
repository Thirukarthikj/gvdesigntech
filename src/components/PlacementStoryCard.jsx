import React, { useState, useEffect, useRef } from 'react';
import './PlacementStoryCard.css';

/**
 * Renders a placement photo inside an aspect-locked container with a blurred
 * ambient backdrop and uncropped foreground framing so portraits and wide
 * photos both display cleanly without slicing faces.
 */
export function PlacementStoryImage({
  src,
  alt,
  fallbackSrc,
  aspectRatio = '4 / 3',
  height,
  borderRadius = '14px',
  border = '1px solid rgba(139, 92, 246, 0.35)',
  style = {},
  children
}) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setFailed(false);
  }, [src]);

  if (!currentSrc || failed) return null;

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
        alt=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          filter: 'blur(20px) brightness(0.55) saturate(1.15)',
          transform: 'scale(1.2)',
          pointerEvents: 'none'
        }}
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      <img
        src={currentSrc}
        alt={alt || 'Placed student'}
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          objectPosition: 'center',
          display: 'block'
        }}
        onError={handleError}
      />
      {children}
    </div>
  );
}

/**
 * Public-facing student placement story card with bounded layout and
 * uncropped portrait support.
 */
export default function PlacementStoryCard({ story, compact = false }) {
  if (!story) return null;

  const cleanQuote = String(story.quote || '').trim().replace(/^["“]+|["”]+$/g, '');

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        padding: compact ? '20px' : '24px',
        background: 'linear-gradient(160deg, rgba(30, 22, 68, 0.75), rgba(6, 6, 24, 0.85))',
        border: '1px solid rgba(217, 70, 239, 0.35)',
        borderRadius: compact ? '16px' : '20px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.35)'
      }}
    >
      {story.image && (
        <PlacementStoryImage
          src={story.image}
          alt={story.name}
          aspectRatio="4 / 3"
          borderRadius={compact ? '12px' : '14px'}
          style={{ marginBottom: compact ? '14px' : '18px' }}
        />
      )}

      <p
        style={{
          fontSize: compact ? '13.5px' : '14.5px',
          color: '#cbd5e1',
          lineHeight: 1.6,
          fontStyle: 'italic',
          margin: '0 0 18px',
          flex: 1
        }}
      >
        "{cleanQuote}"
      </p>

      <div style={{ marginTop: 'auto' }}>
        <h4
          style={{
            fontSize: compact ? '16px' : '18px',
            fontWeight: '700',
            color: '#fff',
            margin: '0 0 4px'
          }}
        >
          {story.name}
        </h4>
        {story.role && (
          <div
            style={{
              fontSize: compact ? '12.5px' : '13.5px',
              color: '#22d3ee',
              marginBottom: story.pkg ? '10px' : '0'
            }}
          >
            {story.role}
          </div>
        )}
        {story.pkg && (
          <span
            style={{
              display: 'inline-block',
              fontSize: compact ? '11.5px' : '12px',
              fontWeight: '700',
              color: '#e879f9',
              padding: compact ? '3px 10px' : '4px 12px',
              background: 'rgba(217, 70, 239, 0.15)',
              borderRadius: '999px',
              border: '1px solid rgba(217, 70, 239, 0.35)'
            }}
          >
            Package: {story.pkg}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Displays placement stories as a responsive centered grid on desktop and as an
 * auto-scrolling horizontal carousel (matching Recent Activities) on mobile.
 */
export function PlacementStoriesShowcase({ stories = [], compact = false }) {
  const list = Array.isArray(stories) ? stories.filter(Boolean) : [];
  const total = list.length;

  // For seamless continuous loop when total > 1: [lastClone, ...list, firstClone]
  const [trackIndex, setTrackIndex] = useState(total > 1 ? 1 : 0);
  const [transitionEnabled, setTransitionEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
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
    setTransitionEnabled(false);
    setTrackIndex(total > 1 ? 1 : 0);
    const raf = requestAnimationFrame(() => {
      requestAnimationFrame(() => setTransitionEnabled(true));
    });
    return () => cancelAnimationFrame(raf);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isPaused) return undefined;
    const timer = setTimeout(() => {
      setTransitionEnabled(true);
      setTrackIndex((prev) => (prev >= total + 1 ? total + 1 : prev + 1));
    }, 4300);
    return () => clearTimeout(timer);
  }, [total, isPaused, trackIndex]);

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
  const activeStory = list[activeDot] || list[0];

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
    setIsPaused(true);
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
    setIsPaused(false);
  };

  return (
    <>
      {/* Desktop Grid */}
      <div className={`gv-placement-desktop-grid ${compact ? 'gv-placement-compact' : ''}`}>
        {list.map((story, idx) => (
          <PlacementStoryCard key={story.id || idx} story={story} compact={compact} />
        ))}
      </div>

      {/* Mobile Scroll-Animated Carousel (matches Recent Activities) */}
      <div className="gv-placement-mobile-carousel">
        <div
          className="gv-placement-stage"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={() => setIsPaused(false)}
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

          {total > 1 && (
            <>
              <button
                type="button"
                className={`gv-placement-nav gv-placement-nav-prev ${!activeStory?.image ? 'gv-placement-nav-centered' : ''}`}
                onClick={goPrev}
                aria-label="Previous Placed Student"
              >
                ‹
              </button>
              <button
                type="button"
                className={`gv-placement-nav gv-placement-nav-next ${!activeStory?.image ? 'gv-placement-nav-centered' : ''}`}
                onClick={goNext}
                aria-label="Next Placed Student"
              >
                ›
              </button>
            </>
          )}
        </div>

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
      </div>
    </>
  );
}
