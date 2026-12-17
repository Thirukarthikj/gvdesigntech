import React, { useState, useEffect } from 'react';

/**
 * Renders only the admin-provided course image without substituting hardcoded
 * default stock photos when `src` is missing or fails to load.
 */
export default function CourseCardImage({
  src,
  alt,
  className = '',
  style = {},
  icon = '🎓',
  fallbackLabel = '',
  accent = 'rgba(139, 92, 246, 0.2)'
}) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : '';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [normalizedSrc]);

  if (normalizedSrc && !imgFailed) {
    return (
      <img
        className={className || undefined}
        src={normalizedSrc}
        alt={alt || 'Course'}
        style={style}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        textAlign: 'center',
        background: `linear-gradient(135deg, ${accent}, rgba(10, 8, 26, 0.92))`,
        color: '#c084fc'
      }}
    >
      <span style={{ fontSize: '34px', lineHeight: 1 }}>{icon}</span>
      {(fallbackLabel || alt) && (
        <span
          style={{
            fontSize: '12.5px',
            fontWeight: '700',
            marginTop: '8px',
            color: '#e2e8f0',
            lineHeight: 1.35,
            maxWidth: '90%'
          }}
        >
          {fallbackLabel || alt}
        </span>
      )}
    </div>
  );
}
