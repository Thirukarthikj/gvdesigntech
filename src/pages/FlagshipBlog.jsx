import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { blogStyles as gC } from '../data/styles.js';
import { getStoredBlogs, refreshBlogsFromServer, subscribeToContentUpdates } from '../data/contentPersistence.js';

function slugifyArticle(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getArticleParagraphs(article) {
  const rawBody = String(article?.content || '').trim();
  const rawExcerpt = String(article?.excerpt || '').trim();
  const bodyText = rawBody || rawExcerpt;
  if (!bodyText) return [];
  return bodyText
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export default function FlagshipBlog() {
  const { articleId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [blogList, setBlogList] = useState(() => getStoredBlogs());
  const [loadingBlogs, setLoadingBlogs] = useState(() => getStoredBlogs().length === 0);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState(null);

  const requestedKey = articleId || searchParams.get('article') || searchParams.get('id') || '';

  useEffect(() => {
    let mounted = true;
    const syncLocal = () => {
      if (!mounted) return;
      setBlogList(getStoredBlogs());
    };

    const unsubscribe = subscribeToContentUpdates(syncLocal);
    refreshBlogsFromServer().then((posts) => {
      if (!mounted) return;
      if (Array.isArray(posts)) setBlogList(posts);
      setLoadingBlogs(false);
    }).catch(() => {
      if (mounted) setLoadingBlogs(false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Open requested article directly when navigating from Home card, Admin preview, or shared URL
  useEffect(() => {
    if (!requestedKey) {
      setActiveArticle(null);
      return;
    }
    const decodedKey = decodeURIComponent(requestedKey);
    const normalizedSlug = slugifyArticle(decodedKey);
    const found = blogList.find((post, idx) => {
      if (!post) return false;
      return (
        String(post.id || '') === decodedKey ||
        String(post.slug || '') === decodedKey ||
        String(post.title || '') === decodedKey ||
        (normalizedSlug && slugifyArticle(post.title) === normalizedSlug) ||
        String(idx) === decodedKey
      );
    });
    if (found) {
      setActiveArticle(found);
    }
  }, [requestedKey, blogList]);

  const openArticle = useCallback((post) => {
    if (!post) return;
    setActiveArticle(post);
    const key = post.id || slugifyArticle(post.title) || post.title || '';
    if (key) {
      if (articleId) {
        navigate(`/flagship/Blog-page?article=${encodeURIComponent(key)}`, { replace: false });
      } else {
        setSearchParams({ article: String(key) });
      }
    }
  }, [articleId, navigate, setSearchParams]);

  const closeArticle = useCallback(() => {
    setActiveArticle(null);
    if (articleId) {
      navigate('/flagship/Blog-page', { replace: true });
    } else if (searchParams.has('article') || searchParams.has('id')) {
      const next = new URLSearchParams(searchParams);
      next.delete('article');
      next.delete('id');
      setSearchParams(next, { replace: true });
    }
  }, [articleId, navigate, searchParams, setSearchParams]);

  useEffect(() => {
    if (!activeArticle) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeArticle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeArticle, closeArticle]);

  const availableCategories = ['All', ...new Set(blogList.map((b) => b?.category).filter(Boolean))];

  const filtered = blogList.filter((b) => {
    if (!b) return false;
    const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (b.title || '').toLowerCase().includes(q) ||
      (b.category || '').toLowerCase().includes(q) ||
      (b.excerpt || '').toLowerCase().includes(q) ||
      (b.content || '').toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const featured = blogList[0];
  const activeParagraphs = activeArticle ? getArticleParagraphs(activeArticle) : [];
  const activeExcerpt = String(activeArticle?.excerpt || '').trim();
  const activeContentRaw = String(activeArticle?.content || '').trim();
  const showSeparateLeadExcerpt = Boolean(activeExcerpt && activeContentRaw && activeExcerpt !== activeContentRaw);

  return (
    <div className={gC['blog-page']} style={{ minHeight: '100vh', background: '#04020a', color: '#fff', padding: '140px 24px 80px' }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{ display: 'inline-block', padding: '6px 18px', background: 'rgba(139, 92, 246, 0.15)', border: '1px solid rgba(139, 92, 246, 0.4)', borderRadius: '999px', color: '#c084fc', fontSize: '13px', fontWeight: '700', letterSpacing: '1px', marginBottom: '16px' }}>
            KNOWLEDGE HUB
          </div>
          <h1 style={{ fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: '800', lineHeight: 1.15, margin: '0 0 16px', background: 'linear-gradient(135deg, #ffffff 40%, #c084fc 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Recent Articles &amp; Technical Insights
          </h1>
          <p style={{ maxWidth: '680px', margin: '0 auto 32px', fontSize: '16.5px', color: '#94a3b8', lineHeight: 1.6 }}>
            Stay ahead with expert tutorials and industry trends on Mechanical CAD, Civil BIM, CNC Machining, and Modern Software Stacks — curated by GV DesignTech Experts.
          </p>

          {/* Search bar */}
          <div style={{ maxWidth: '480px', margin: '0 auto 28px', position: 'relative' }}>
            <input
              type="text"
              placeholder="Search tutorials, software, engineering tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 20px',
                borderRadius: '12px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(139, 92, 246, 0.35)',
                color: '#fff',
                fontSize: '15px',
                outline: 'none'
              }}
            />
          </div>

          {/* Category Tabs */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
            {availableCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '999px',
                  border: '1px solid',
                  borderColor: selectedCategory === cat ? '#d946ef' : 'rgba(255,255,255,0.15)',
                  background: selectedCategory === cat ? 'linear-gradient(135deg, #8b5cf6, #d946ef)' : 'rgba(255,255,255,0.04)',
                  color: '#fff',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Post (when not filtering/searching) */}
        {!searchQuery && selectedCategory === 'All' && featured && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => openArticle(featured)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openArticle(featured);
              }
            }}
            style={{
              padding: 'clamp(20px, 3vw, 28px)',
              borderRadius: '24px',
              background: 'linear-gradient(160deg, rgba(30, 22, 68, 0.72), rgba(6, 6, 24, 0.85))',
              border: '1px solid rgba(217, 70, 239, 0.42)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
              gap: '28px',
              marginBottom: '48px',
              cursor: 'pointer',
              position: 'relative',
              zIndex: 2
            }}
          >
            <div style={{ height: '280px', borderRadius: '16px', overflow: 'hidden', position: 'relative' }}>
              <img
                src={featured.image || '/assets/recent-activity/ai-workshop-2.jpg'}
                alt={featured.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => { e.currentTarget.src = '/assets/recent-activity/ai-workshop-2.jpg'; }}
              />
              <span style={{ position: 'absolute', top: '12px', left: '12px', padding: '4px 12px', background: '#d946ef', borderRadius: '999px', fontSize: '12px', fontWeight: '700', color: '#fff' }}>
                Featured
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <span style={{ color: '#22d3ee', fontSize: '13px', fontWeight: '700', textTransform: 'uppercase', marginBottom: '8px' }}>
                {featured.category}
              </span>
              <h2 style={{ fontSize: 'clamp(21px, 3vw, 26px)', fontWeight: '800', lineHeight: 1.3, marginBottom: '12px', color: '#fff' }}>
                {featured.title}
              </h2>
              {(featured.excerpt || featured.content) && (
                <p style={{ color: '#cbd5e1', fontSize: '14.5px', lineHeight: 1.65, marginBottom: '18px', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {featured.excerpt || featured.content}
                </p>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px 20px', fontSize: '13px', color: '#94a3b8', marginBottom: '20px' }}>
                <span>✍️ {featured.author || 'GV Tech Editorial'}</span>
                <span>📅 {featured.date}</span>
                <span>⏱️ {featured.readTime || '5 min read'}</span>
                {featured.views && <span>👁️ {featured.views}</span>}
              </div>
              <div>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 18px', borderRadius: '999px', background: 'linear-gradient(135deg, #7c3aed, #d946ef)', color: '#fff', fontSize: '13.5px', fontWeight: '700', boxShadow: '0 4px 18px rgba(139, 92, 246, 0.35)' }}>
                  <span>Read Full Article</span>
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Blog Cards Grid */}
        {loadingBlogs ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#cbd5e1', fontSize: '15px' }}>
            Loading published articles...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '20px', border: '1px dashed rgba(139, 92, 246, 0.3)', margin: '20px auto 60px', maxWidth: '600px' }}>
            <div style={{ fontSize: '42px', marginBottom: '14px' }}>📰</div>
            <h3 style={{ fontSize: '20px', fontWeight: '700', color: '#fff', margin: '0 0 8px' }}>
              {blogList.length > 0 ? 'No Matching Articles Found' : 'No Articles Published Yet'}
            </h3>
            <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0, lineHeight: 1.5 }}>
              {blogList.length > 0
                ? 'Try clearing your search filter or switching categories above.'
                : 'Expert tutorials, industry trends, and technical articles will appear here as they are published by the administration.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(320px, 100%), 1fr))', gap: '24px', position: 'relative', zIndex: 2 }}>
            {filtered.map((b, idx) => (
              <article
                key={b.id || idx}
                role="button"
                tabIndex={0}
                onClick={() => openArticle(b)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openArticle(b);
                  }
                }}
                style={{
                  borderRadius: '16px',
                  overflow: 'hidden',
                  background: 'linear-gradient(160deg, rgba(26, 18, 66, 0.65), rgba(4, 5, 22, 0.78))',
                  border: '1px solid rgba(139, 92, 246, 0.3)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.2s ease, border-color 0.2s ease'
                }}
              >
                <div style={{ height: '185px', overflow: 'hidden', position: 'relative' }}>
                  <img
                    src={b.image || '/assets/recent-activity/ai-workshop-2.jpg'}
                    alt={b.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(e) => { e.currentTarget.src = '/assets/recent-activity/ai-workshop-2.jpg'; }}
                  />
                  {b.category && (
                    <span style={{ position: 'absolute', top: '10px', left: '10px', padding: '4px 11px', background: 'rgba(2, 4, 18, 0.84)', border: '1px solid rgba(139,92,246,0.45)', borderRadius: '999px', fontSize: '11px', fontWeight: '700', color: '#c084fc' }}>
                      {b.category}
                    </span>
                  )}
                </div>
                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '17px', fontWeight: '700', lineHeight: 1.4, color: '#fff', marginBottom: '10px' }}>
                    {b.title}
                  </h3>
                  {(b.excerpt || b.content) && (
                    <p style={{ fontSize: '13.5px', lineHeight: 1.55, color: '#cbd5e1', marginBottom: '14px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {b.excerpt || b.content}
                    </p>
                  )}
                  <div style={{ marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>
                    <span>{b.date} · {b.readTime || '5 min read'}</span>
                    <span style={{ color: '#22d3ee', fontWeight: '700' }}>Read Article →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Article Reading Modal */}
        {activeArticle && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeArticle.title}
            onClick={closeArticle}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99999,
              background: 'rgba(2, 4, 18, 0.86)',
              backdropFilter: 'blur(10px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 'clamp(12px, 3vw, 24px)'
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '780px',
                width: '100%',
                maxHeight: '88vh',
                overflowY: 'auto',
                background: 'linear-gradient(160deg, rgba(26, 18, 66, 0.98), rgba(4, 5, 22, 0.99))',
                border: '1px solid rgba(139, 92, 246, 0.55)',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
                borderRadius: '24px',
                padding: 'clamp(20px, 4vw, 34px)',
                color: '#fff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
                <span style={{ padding: '5px 14px', background: 'rgba(217, 70, 239, 0.2)', border: '1px solid #d946ef', borderRadius: '999px', fontSize: '12px', fontWeight: '700', color: '#f472b6' }}>
                  {activeArticle.category || 'Technical Insight'}
                </span>
                <button
                  type="button"
                  onClick={closeArticle}
                  aria-label="Close article"
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.18)',
                    borderRadius: '50%',
                    width: '36px',
                    height: '36px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#fff',
                    fontSize: '18px',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  ✕
                </button>
              </div>

              <h2 style={{ fontSize: 'clamp(22px, 3.5vw, 28px)', fontWeight: '800', lineHeight: 1.3, marginBottom: '14px', color: '#fff' }}>
                {activeArticle.title}
              </h2>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 18px', fontSize: '13px', color: '#cbd5e1', marginBottom: '22px' }}>
                <span>✍️ {activeArticle.author || 'GV Tech Editorial'}</span>
                <span>📅 {activeArticle.date}</span>
                <span>⏱️ {activeArticle.readTime || '5 min read'}</span>
                {activeArticle.views && <span>👁️ {activeArticle.views} views</span>}
              </div>

              <div style={{ width: '100%', height: 'clamp(190px, 32vw, 270px)', borderRadius: '16px', overflow: 'hidden', marginBottom: '24px', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                <img
                  src={activeArticle.image || '/assets/recent-activity/ai-workshop-2.jpg'}
                  alt={activeArticle.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  onError={(e) => { e.currentTarget.src = '/assets/recent-activity/ai-workshop-2.jpg'; }}
                />
              </div>

              {showSeparateLeadExcerpt && (
                <div
                  style={{
                    padding: '16px 18px',
                    borderRadius: '14px',
                    background: 'rgba(34, 211, 238, 0.08)',
                    borderLeft: '3px solid #22d3ee',
                    color: '#e0f2fe',
                    fontSize: '15px',
                    lineHeight: 1.65,
                    fontWeight: '500',
                    marginBottom: '20px'
                  }}
                >
                  {activeExcerpt}
                </div>
              )}

              <div style={{ fontSize: '15.5px', lineHeight: 1.78, color: '#e2e8f0', whiteSpace: 'pre-line' }}>
                {activeParagraphs.length > 0 ? (
                  activeParagraphs.map((paragraph, pIdx) => (
                    <p
                      key={pIdx}
                      style={{
                        margin: 0,
                        marginBottom: pIdx < activeParagraphs.length - 1 ? '16px' : 0,
                        color: '#e2e8f0'
                      }}
                    >
                      {paragraph}
                    </p>
                  ))
                ) : (
                  <p style={{ margin: 0, color: '#94a3b8' }}>
                    Full article details will be updated soon by the GV DesignTech editorial team.
                  </p>
                )}
              </div>

              <div style={{ marginTop: '28px', paddingTop: '18px', borderTop: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={closeArticle}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '12px',
                    background: 'rgba(139, 92, 246, 0.18)',
                    border: '1px solid rgba(139, 92, 246, 0.45)',
                    color: '#e9d5ff',
                    fontSize: '13.5px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  ← Back to All Articles
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
