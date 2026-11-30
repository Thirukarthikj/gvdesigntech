import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getStoredLeads, getStoredInternships } from '../../data/adminInitialData.js';
import {
  getStoredCourses,
  getStoredMous,
  subscribeToContentUpdates
} from '../../data/contentPersistence.js';

export default function AdminDashboard() {
  const [leads, setLeads] = useState(() => getStoredLeads());
  const [courses, setCourses] = useState(() => getStoredCourses());
  const [internships, setInternships] = useState(() => getStoredInternships());
  const [mous, setMous] = useState(() => getStoredMous());

  useEffect(() => {
    // 1. Initial loads from persistent storage
    setLeads(getStoredLeads());
    setCourses(getStoredCourses());
    setInternships(getStoredInternships());
    setMous(getStoredMous());

    // 2. Fetch fresh data from MongoDB endpoints
    fetch('/api/mous')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (Array.isArray(data)) {
          setMous(data);
          localStorage.setItem('gv_admin_mous', JSON.stringify(data));
        }
      })
      .catch(() => {});

    fetch('/api/courses')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (Array.isArray(data)) {
          setCourses(data);
          localStorage.setItem('gv_admin_courses', JSON.stringify(data));
        }
      })
      .catch(() => {});

    fetch('/api/leads')
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (Array.isArray(data)) {
          setLeads(data);
          localStorage.setItem('gv_admin_leads', JSON.stringify(data));
        }
      })
      .catch(() => {});

    // 3. Realtime event listener across tabs and state updates
    const unsub = subscribeToContentUpdates(() => {
      setLeads(getStoredLeads());
      setCourses(getStoredCourses());
      setInternships(getStoredInternships());
      setMous(getStoredMous());
    });

    return () => unsub();
  }, []);

  const safeLeads = Array.isArray(leads) ? leads : [];
  const totalLeads = safeLeads.length;
  const enrolledCount = safeLeads.filter(l => l?.status === 'Enrolled').length;
  const newLeadsCount = safeLeads.filter(l => l?.status === 'New').length;
  const totalCourses = Array.isArray(courses) ? courses.length : 0;
  const totalPartners = Array.isArray(mous) ? mous.length : 0;

  const DEPARTMENT_MATCHERS = [
    ['Mechanical & Auto', ['mech', 'automobile']],
    ['Civil & BIM', ['civil', 'bim']],
    ['CNC Machining', ['cnc']],
    ['Computer Science', ['computer', 'data', 'full stack', 'software']],
    ['EEE & Automation', ['eee', 'electrical']],
    ['ECE & IoT', ['ece', 'embedded', 'iot']],
    ['Piping Engineering', ['pip']]
  ];

  const matchLeadDepartment = (lead, keywords) => {
    const text = `${lead?.program || ''} ${lead?.courseName || ''} ${lead?.department || ''}`.toLowerCase();
    return keywords.some(kw => text.includes(kw));
  };

  const departmentCounts = Object.fromEntries(
    DEPARTMENT_MATCHERS.map(([dept, keywords]) => [
      dept,
      safeLeads.filter(l => matchLeadDepartment(l, keywords)).length
    ])
  );

  const maxCount = Math.max(...Object.values(departmentCounts), 1);

  return (
    <div>
      {/* KPI Cards Grid */}
      <div className="admin-kpi-grid">
        <Link to="/admin/enrollments" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ height: '100%', cursor: 'pointer' }}>
            <div className="admin-kpi-top">
              <span className="admin-kpi-label">Total Student Inquiries</span>
              <div className="admin-kpi-icon" style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee' }}>📝</div>
            </div>
            <div className="admin-kpi-val">{totalLeads}</div>
            <div className="admin-kpi-sub">
              <span className="admin-trend-up">+{newLeadsCount} New</span>
              <span>inquiries awaiting follow-up</span>
            </div>
          </div>
        </Link>

        <Link to="/admin/enrollments" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ height: '100%', cursor: 'pointer' }}>
            <div className="admin-kpi-top">
              <span className="admin-kpi-label">Confirmed Admissions</span>
              <div className="admin-kpi-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399' }}>🎓</div>
            </div>
            <div className="admin-kpi-val">{enrolledCount}</div>
            <div className="admin-kpi-sub">
              <span className="admin-trend-up">{(enrolledCount / (totalLeads || 1) * 100).toFixed(1)}%</span>
              <span>conversion rate</span>
            </div>
          </div>
        </Link>

        <Link to="/admin/courses" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ height: '100%', cursor: 'pointer' }}>
            <div className="admin-kpi-top">
              <span className="admin-kpi-label">Active Courses in Catalog</span>
              <div className="admin-kpi-icon" style={{ background: 'rgba(217, 70, 239, 0.15)', color: '#f472b6' }}>🎓</div>
            </div>
            <div className="admin-kpi-val">{totalCourses}</div>
            <div className="admin-kpi-sub">
              <span>Across 8 engineering disciplines</span>
            </div>
          </div>
        </Link>

        <Link to="/admin/content-mou" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ height: '100%', cursor: 'pointer' }}>
            <div className="admin-kpi-top">
              <span className="admin-kpi-label">Academic MOU Partners</span>
              <div className="admin-kpi-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}>🏛️</div>
            </div>
            <div className="admin-kpi-val">{totalPartners}</div>
            <div className="admin-kpi-sub">
              <span>Engineering colleges in Tamil Nadu</span>
            </div>
          </div>
        </Link>
      </div>

      {/* Two Column Grid: Department Demand & Quick Action shortcuts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '28px' }}>

        {/* Department Distribution Progress */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">
              <span>📊</span>
              <span>Inquiry Demand by Department</span>
            </h3>
            <span style={{ fontSize: '12px', color: '#94a3b8' }}>Real-time telemetry</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(departmentCounts).map(([dept, count]) => {
              const pct = Math.round((count / maxCount) * 100);
              return (
                <div key={dept}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
                    <span style={{ color: '#e2e8f0', fontWeight: '600' }}>{dept}</span>
                    <span style={{ color: '#c084fc', fontWeight: '700' }}>{count} {count === 1 ? 'Inquiry' : 'Inquiries'}</span>
                  </div>
                  <div style={{ height: '8px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '999px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #8b5cf6, #d946ef)', borderRadius: '999px', transition: 'width 0.5s ease' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Operations Center */}
        <div className="admin-card" style={{ marginBottom: 0 }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">
              <span>🚀</span>
              <span>Quick Actions &amp; Navigation</span>
            </h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '10px' }}>
            <Link to="/admin/enrollments" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>📋</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Leads &amp; Inquiries</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Review leads</div>
              </div>
            </Link>

            <Link to="/admin/courses" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>🎓</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Courses &amp; Disciplines</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Curated menu &amp; tracks</div>
              </div>
            </Link>

            <Link to="/admin/home-customizer" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>✨</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Home &amp; Showcase</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Video, stats, slides</div>
              </div>
            </Link>

            <Link to="/admin/content-mou" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>🏛️</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Manage MOUs</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Institutional ties</div>
              </div>
            </Link>

            <Link to="/admin/content-gallery" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>📸</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Edit Gallery</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Campus photos</div>
              </div>
            </Link>

            <Link to="/admin/content-placement" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>🎯</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Placements</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Stats &amp; Stories</div>
              </div>
            </Link>

            <Link to="/admin/content-blog" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>📰</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Publish Blogs</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Tech articles</div>
              </div>
            </Link>

            <Link to="/admin/content-leaders" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>👑</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Leadership Team</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Edit photos &amp; names</div>
              </div>
            </Link>

            <Link to="/admin/content-certificates" style={{ textDecoration: 'none' }}>
              <div style={{ padding: '14px 10px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(139, 92, 246, 0.2)', borderRadius: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: '22px', marginBottom: '6px' }}>📜</div>
                <div style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>Certificates</div>
                <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>Issue &amp; verify</div>
              </div>
            </Link>
          </div>

          <div style={{ marginTop: '22px', padding: '16px', background: 'rgba(217, 70, 239, 0.08)', border: '1px solid rgba(217, 70, 239, 0.25)', borderRadius: '14px' }}>
            <div style={{ fontSize: '13px', fontWeight: '700', color: '#f472b6', marginBottom: '4px' }}>💡 Pro-Tip for Center Admins:</div>
            <div style={{ fontSize: '12.5px', color: '#cbd5e1', lineHeight: 1.5 }}>
              Forms submitted by students via the public website modal or contact page are automatically stored in this dashboard for immediate follow-up.
            </div>
          </div>
        </div>

      </div>

      {/* Recent Inquiries Preview Table */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3 className="admin-card-title">
            <span>⏱️</span>
            <span>Recent Student Inquiries</span>
          </h3>
          <Link to="/admin/enrollments" className="admin-btn-secondary" style={{ textDecoration: 'none', fontSize: '13px', padding: '8px 16px' }}>
            View All Inquiries →
          </Link>
        </div>

        {/* Desktop Table View */}
        <div className="admin-table-desktop">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Program</th>
                  <th>College / Institution</th>
                  <th>Phone</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {safeLeads.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '28px', color: '#94a3b8' }}>
                      No student inquiries recorded yet.
                    </td>
                  </tr>
                ) : (
                  safeLeads.slice(0, 5).map((l) => {
                    const status = l.status || 'New';
                    return (
                      <tr key={l.id}>
                        <td style={{ fontWeight: '600', color: '#fff' }}>{l.name}</td>
                        <td>
                          <span style={{ color: '#c084fc', fontWeight: '600' }}>{l.courseName || l.program}</span>
                        </td>
                        <td style={{ color: '#94a3b8' }}>{l.college || 'Direct Inquiry'}</td>
                        <td>{l.phone}</td>
                        <td style={{ color: '#94a3b8', fontSize: '13px' }}>{l.date}</td>
                        <td>
                          <span className={`admin-badge admin-badge-${status.toLowerCase()}`}>
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Vertical Cards (Top to Bottom Scroll) */}
        <div className="admin-cards-mobile">
          {safeLeads.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px', color: '#94a3b8', background: 'rgba(5, 5, 18, 0.6)', borderRadius: '12px' }}>
              No student inquiries recorded yet.
            </div>
          ) : (
            safeLeads.slice(0, 5).map((l) => {
              const status = l.status || 'New';
              return (
                <div key={l.id} className="admin-mobile-data-card">
                  <div className="admin-mobile-card-header">
                    <div>
                      <h4 className="admin-mobile-card-title">{l.name}</h4>
                      <div className="admin-mobile-card-subtitle">{l.college || 'Direct Inquiry'}</div>
                    </div>
                    <span className={`admin-badge admin-badge-${status.toLowerCase()}`}>
                      {status}
                    </span>
                  </div>
                  <div className="admin-mobile-card-body">
                    <div className="admin-mobile-card-item">
                      <span>🎓</span>
                      <span style={{ color: '#c084fc', fontWeight: '600' }}>{l.courseName || l.program}</span>
                    </div>
                    <div className="admin-mobile-card-item">
                      <span>📞</span>
                      <a href={`tel:${l.phone}`} style={{ color: '#38bdf8', textDecoration: 'none', fontFamily: 'monospace' }}>
                        {l.phone}
                      </a>
                    </div>
                    <div className="admin-mobile-card-item" style={{ fontSize: '12px', color: '#94a3b8' }}>
                      <span>📅</span>
                      <span>Received: {l.date}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
