'use client';
import { useState, useEffect } from 'react';

const SECTOR_LABELS = {
    'berber': '💇 Berber',
    'oto-sanayi': '🔧 Oto Sanayi',
    'oto-yikama': '🚿 Oto Yıkama',
    'terzi': '🧵 Terzi',
    'hali-saha': '⚽ Halı Saha',
    'internet-kafe': '🖥️ İnternet Kafe',
};

const APPROVAL_LABELS = {
    'PENDING': { label: 'Beklemede', color: '#FDCB6E', bg: 'rgba(253,203,110,0.15)' },
    'APPROVED': { label: 'Onaylı', color: '#00B894', bg: 'rgba(0,184,148,0.15)' },
    'REJECTED': { label: 'Reddedildi', color: '#D63031', bg: 'rgba(214,48,49,0.15)' },
};

export default function AdminPanel() {
    const [loggedIn, setLoggedIn] = useState(false);
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [loginError, setLoginError] = useState('');
    const [loginLoading, setLoginLoading] = useState(false);

    const [activeSection, setActiveSection] = useState('dashboard');
    const [tenants, setTenants] = useState([]);
    const [stats, setStats] = useState(null);
    const [adminStats, setAdminStats] = useState(null);
    const [statusFilter, setStatusFilter] = useState('');
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);

    function showToast(message, type = 'success') {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    }

    useEffect(() => {
        const token = document.cookie.split(';').find(c => c.trim().startsWith('admin-token='));
        if (token) {
            setLoggedIn(true);
            loadData();
        }
    }, []);

    async function handleLogin(e) {
        e.preventDefault();
        setLoginError('');
        setLoginLoading(true);
        try {
            const res = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginForm),
            });
            const data = await res.json();
            if (!res.ok) { setLoginError(data.error || 'Giriş başarısız.'); return; }
            setLoggedIn(true);
            loadData();
        } catch {
            setLoginError('Bağlantı hatası.');
        } finally {
            setLoginLoading(false);
        }
    }

    async function loadData(filter = '') {
        setLoading(true);
        try {
            const url = `/api/admin${filter ? `?status=${filter}` : ''}`;
            const res = await fetch(url);
            if (res.status === 401) { setLoggedIn(false); return; }
            const data = await res.json();
            setTenants(data.tenants || []);
            setStats(data.stats);
            setAdminStats(data.adminStats);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function updateTenantStatus(tenantId, approvalStatus) {
        try {
            const res = await fetch('/api/admin', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tenantId, approvalStatus }),
            });
            if (res.ok) {
                setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, approvalStatus } : t));
                showToast(`İşletme durumu "${APPROVAL_LABELS[approvalStatus]?.label}" olarak güncellendi.`);
                if (stats) {
                    loadData(statusFilter);
                }
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function handleLogout() {
        await fetch('/api/admin', { method: 'DELETE' });
        document.cookie = 'admin-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        setLoggedIn(false);
        setTenants([]);
        setStats(null);
    }

    function handleFilterChange(filter) {
        setStatusFilter(filter);
        loadData(filter);
    }

    // ===== LOGIN SCREEN =====
    if (!loggedIn) {
        return (
            <div className="auth-page">
                <div className="auth-card">
                    <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                        <a href="/" className="auth-logo-link">
                            <div className="auth-logo-icon" style={{ background: 'linear-gradient(135deg, #E17055, #FAB1A0)' }}>A</div>
                        </a>
                        <h1 className="auth-title">Admin Girişi</h1>
                        <p className="subtitle">RezervET yönetim paneline erişin</p>
                    </div>
                    {loginError && <div className="form-error">{loginError}</div>}
                    <form onSubmit={handleLogin}>
                        <div className="form-group">
                            <label>Kullanıcı Adı</label>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="admin"
                                value={loginForm.username}
                                onChange={e => setLoginForm(p => ({ ...p, username: e.target.value }))}
                                required
                                autoFocus
                            />
                        </div>
                        <div className="form-group">
                            <label>Şifre</label>
                            <input
                                type="password"
                                className="form-input"
                                placeholder="••••••••"
                                value={loginForm.password}
                                onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}
                                required
                            />
                        </div>
                        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loginLoading} style={{ marginTop: '4px' }}>
                            {loginLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                        </button>
                    </form>
                    <div className="auth-link" style={{ marginTop: '20px' }}>
                        <a href="/" style={{ color: '#A29BFE' }}>← Ana sayfaya dön</a>
                    </div>
                </div>
            </div>
        );
    }

    // ===== ADMIN PANEL =====
    const menuItems = [
        { key: 'dashboard', label: 'Genel Bakış', icon: '📊' },
        { key: 'pending', label: 'Onay Bekleyenler', icon: '⏳', badge: stats?.pending },
        { key: 'tenants', label: 'Tüm İşletmeler', icon: '🏢' },
    ];

    const displayTenants = activeSection === 'pending'
        ? tenants.filter(t => t.approvalStatus === 'PENDING')
        : activeSection === 'tenants'
            ? (statusFilter ? tenants.filter(t => t.approvalStatus === statusFilter) : tenants)
            : tenants;

    return (
        <div className="admin-layout">
            {/* Sidebar */}
            <div className="admin-sidebar">
                <div className="sidebar-brand">
                    <div className="logo-icon" style={{ background: 'linear-gradient(135deg, #E17055, #FAB1A0)' }}>A</div>
                    <span>Admin Panel</span>
                </div>
                <div className="sidebar-tenant">
                    <strong>Süper Yönetici</strong>
                    <small style={{ color: '#A29BFE' }}>Platform Yönetimi</small>
                </div>
                <nav className="sidebar-nav">
                    {menuItems.map(item => (
                        <button
                            key={item.key}
                            className={`sidebar-link ${activeSection === item.key ? 'active' : ''}`}
                            onClick={() => { setActiveSection(item.key); if (item.key === 'tenants') loadData(''); }}
                        >
                            <span style={{ marginRight: '8px' }}>{item.icon}</span>
                            {item.label}
                            {item.badge > 0 && (
                                <span style={{ marginLeft: 'auto', background: '#D63031', color: 'white', borderRadius: '10px', padding: '2px 7px', fontSize: '11px', fontWeight: '700' }}>
                                    {item.badge}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
                <div className="sidebar-footer">
                    <a href="/" style={{ color: '#A29BFE' }}>← Ana Sayfa</a>
                    <button onClick={handleLogout} style={{ color: '#D63031' }}>Çıkış</button>
                </div>
            </div>

            {/* Main */}
            <div className="admin-main">
                {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}

                {/* ===== DASHBOARD ===== */}
                {activeSection === 'dashboard' && (
                    <div>
                        <h2>Genel Bakış</h2>
                        <p style={{ color: '#636E72', marginBottom: '24px' }}>RezervET platform istatistikleri</p>

                        {/* İşletme İstatistikleri */}
                        <h3 style={{ marginBottom: '12px', color: '#DFE6E9' }}>İşletmeler</h3>
                        <div className="stats-grid">
                            <div className="stat-card">
                                <div className="stat-number">{stats?.total || 0}</div>
                                <div className="stat-label">Toplam İşletme</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-number" style={{ color: '#00B894' }}>{stats?.approved || 0}</div>
                                <div className="stat-label">Onaylı</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-number" style={{ color: '#FDCB6E' }}>{stats?.pending || 0}</div>
                                <div className="stat-label">Beklemede</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-number" style={{ color: '#D63031' }}>{stats?.rejected || 0}</div>
                                <div className="stat-label">Reddedildi</div>
                            </div>
                        </div>

                        {/* Kullanıcı İstatistikleri */}
                        {adminStats && (
                            <>
                                <h3 style={{ marginTop: '28px', marginBottom: '12px', color: '#DFE6E9' }}>Kullanıcılar</h3>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <div className="stat-number">{adminStats.userStats?.total || 0}</div>
                                        <div className="stat-label">Toplam Kullanıcı</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#0984E3' }}>{adminStats.userStats?.customers || 0}</div>
                                        <div className="stat-label">Müşteri</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#6C5CE7' }}>{adminStats.userStats?.owners || 0}</div>
                                        <div className="stat-label">İşletme Sahibi</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#00CEC9' }}>{adminStats.userStats?.staff || 0}</div>
                                        <div className="stat-label">Personel</div>
                                    </div>
                                </div>

                                <h3 style={{ marginTop: '28px', marginBottom: '12px', color: '#DFE6E9' }}>Randevular</h3>
                                <div className="stats-grid">
                                    <div className="stat-card">
                                        <div className="stat-number">{adminStats.appointmentStats?.total || 0}</div>
                                        <div className="stat-label">Toplam Randevu</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#FDCB6E' }}>{adminStats.appointmentStats?.pending || 0}</div>
                                        <div className="stat-label">Beklemede</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#0984E3' }}>{adminStats.appointmentStats?.completed || 0}</div>
                                        <div className="stat-label">Tamamlanan</div>
                                    </div>
                                    <div className="stat-card">
                                        <div className="stat-number" style={{ color: '#6C5CE7' }}>{adminStats.queueStats?.total || 0}</div>
                                        <div className="stat-label">Toplam Sıra</div>
                                    </div>
                                </div>

                                {/* Sektöre Göre Dağılım */}
                                {adminStats.tenantStats?.bySector && (
                                    <>
                                        <h3 style={{ marginTop: '28px', marginBottom: '12px', color: '#DFE6E9' }}>Sektöre Göre İşletmeler</h3>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px' }}>
                                            {Object.entries(adminStats.tenantStats.bySector).map(([key, val]) => (
                                                <div key={key} className="stat-card" style={{ textAlign: 'left' }}>
                                                    <div style={{ fontSize: '24px', marginBottom: '6px' }}>{val.icon}</div>
                                                    <div style={{ fontWeight: '600', color: '#DFE6E9', fontSize: '14px' }}>{val.name}</div>
                                                    <div style={{ color: '#B2BEC3', fontSize: '13px', marginTop: '4px' }}>
                                                        {val.count} işletme ({val.approved} onaylı)
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}
                            </>
                        )}

                        {stats?.pending > 0 && (
                            <div style={{
                                marginTop: '32px', padding: '16px 20px', background: 'rgba(253,203,110,0.1)',
                                border: '1px solid rgba(253,203,110,0.3)', borderRadius: '12px',
                            }}>
                                <strong style={{ color: '#FDCB6E' }}>⚠️ {stats.pending} işletme onay bekliyor</strong>
                                <p style={{ color: '#B2BEC3', margin: '6px 0 12px' }}>Bu işletmeler sisteme erişemez durumda, lütfen gözden geçirin.</p>
                                <button className="btn btn-primary btn-sm" onClick={() => setActiveSection('pending')}>
                                    Bekleyenleri Gör
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* ===== PENDING TENANTS ===== */}
                {activeSection === 'pending' && (
                    <div>
                        <h2>⏳ Onay Bekleyen İşletmeler</h2>
                        <p style={{ color: '#636E72', marginBottom: '24px' }}>
                            Yeni kayıt olan işletmeleri inceleyin ve onaylayın veya reddedin.
                        </p>
                        {loading ? (
                            <div className="loading-spinner"><div className="spinner"></div></div>
                        ) : displayTenants.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">✅</div>
                                <h3>Bekleyen işletme yok</h3>
                                <p>Tüm başvurular incelendi.</p>
                            </div>
                        ) : (
                            <div className="appointments-list">
                                {displayTenants.map(t => (
                                    <TenantCard key={t.id} tenant={t} onUpdate={updateTenantStatus} showActions />
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ===== ALL TENANTS ===== */}
                {activeSection === 'tenants' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                            <h2 style={{ margin: 0 }}>🏢 Tüm İşletmeler</h2>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {['', 'PENDING', 'APPROVED', 'REJECTED'].map(f => (
                                    <button
                                        key={f}
                                        className={`btn btn-sm ${statusFilter === f ? 'btn-primary' : 'btn-secondary'}`}
                                        onClick={() => handleFilterChange(f)}
                                    >
                                        {f === '' ? 'Tümü' : APPROVAL_LABELS[f]?.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {loading ? (
                            <div className="loading-spinner"><div className="spinner"></div></div>
                        ) : displayTenants.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">—</div>
                                <h3>İşletme bulunamadı</h3>
                            </div>
                        ) : (
                            <div className="appointments-list">
                                {displayTenants.map(t => (
                                    <TenantCard key={t.id} tenant={t} onUpdate={updateTenantStatus} showActions />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function TenantCard({ tenant, onUpdate, showActions }) {
    const approval = APPROVAL_LABELS[tenant.approvalStatus] || APPROVAL_LABELS['PENDING'];
    return (
        <div className="appointment-card" style={{ borderLeft: `3px solid ${approval.color}` }}>
            <div className="apt-header">
                <div>
                    <h4 style={{ marginBottom: '4px' }}>{SECTOR_LABELS[tenant.category] || tenant.category} — {tenant.name}</h4>
                    <div style={{ color: '#B2BEC3', fontSize: '13px' }}>
                        📍 {tenant.address} &nbsp;|&nbsp; 📞 {tenant.phone}
                    </div>
                    {tenant.taxNumber && (
                        <div style={{ color: '#B2BEC3', fontSize: '13px' }}>Vergi No: {tenant.taxNumber}</div>
                    )}
                    <div style={{ color: '#B2BEC3', fontSize: '12px', marginTop: '4px' }}>
                        Kayıt: {new Date(tenant.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                </div>
                <span className="status-badge" style={{ color: approval.color, backgroundColor: approval.bg, whiteSpace: 'nowrap' }}>
                    {approval.label}
                </span>
            </div>
            {showActions && (
                <div className="apt-actions" style={{ marginTop: '12px' }}>
                    {tenant.approvalStatus !== 'APPROVED' && (
                        <button className="btn btn-success btn-sm" onClick={() => onUpdate(tenant.id, 'APPROVED')}>
                            ✓ Onayla
                        </button>
                    )}
                    {tenant.approvalStatus !== 'REJECTED' && (
                        <button className="btn btn-danger btn-sm" onClick={() => onUpdate(tenant.id, 'REJECTED')}>
                            ✗ Reddet
                        </button>
                    )}
                    {tenant.approvalStatus !== 'PENDING' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => onUpdate(tenant.id, 'PENDING')}>
                            Beklemeye Al
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
