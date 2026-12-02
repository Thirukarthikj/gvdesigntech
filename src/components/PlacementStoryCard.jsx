import React, { useState, useEffect } from 'react';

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

  return (
    <div
      style={{
        width: '100%',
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
        "{story.quote}"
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
