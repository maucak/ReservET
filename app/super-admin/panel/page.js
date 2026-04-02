'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const SECTOR_ICONS = {
    'berber': '💇', 'oto-sanayi': '🔧', 'oto-yikama': '🚿',
    'terzi': '🧵', 'hali-saha': '⚽', 'internet-kafe': '🖥️',
};

const SECTOR_LABELS = {
    'berber': 'Berber', 'oto-sanayi': 'Oto Sanayi', 'oto-yikama': 'Oto Yıkama',
    'terzi': 'Terzi', 'hali-saha': 'Halı Saha', 'internet-kafe': 'İnternet Kafe',
};

const STATUS_CONFIG = {
    'PENDING': { label: 'Beklemede', color: '#FDCB6E', bg: 'rgba(253,203,110,0.15)', icon: '⏳' },
    'APPROVED': { label: 'Onaylandı', color: '#00B894', bg: 'rgba(0,184,148,0.15)', icon: '✅' },
    'REJECTED': { label: 'Reddedildi', color: '#D63031', bg: 'rgba(214,48,49,0.15)', icon: '❌' },
};

export default function AdminPanel() {
    const [tenants, setTenants] = useState([]);
    const [stats, setStats] = useState(null);
    const [adminStats, setAdminStats] = useState(null);
    const [activeTab, setActiveTab] = useState('dashboard');
    const [tenantFilter, setTenantFilter] = useState('PENDING');
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);
    const router = useRouter();

    function showToast(message, type = 'success') {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    }

    useEffect(() => { loadData(); }, []);

    async function loadData() {
        try {
            const res = await fetch('/api/super-admin');
            if (res.status === 401) {
                router.push('/login');
                return;
            }
            const data = await res.json();
            setTenants(data.tenants || []);
            setStats(data.stats || null);
            setAdminStats(data.adminStats || null);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function handleApproval(tenantId, approvalStatus) {
        setActionLoading(tenantId);
        try {
            const res = await fetch('/api/super-admin', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tenantId, approvalStatus }),
            });
            if (res.ok) {
                setTenants(prev => prev.map(t =>
                    t.id === tenantId ? { ...t, approvalStatus } : t
                ));
                setStats(prev => {
                    if (!prev) return prev;
                    const newStats = { ...prev };
                    const oldTenant = tenants.find(t => t.id === tenantId);
                    if (oldTenant) {
                        const oldStatus = oldTenant.approvalStatus?.toLowerCase() || 'pending';
                        newStats[oldStatus] = Math.max(0, (newStats[oldStatus] || 0) - 1);
                    }
                    newStats[approvalStatus.toLowerCase()] = (newStats[approvalStatus.toLowerCase()] || 0) + 1;
                    return newStats;
                });
                const label = approvalStatus === 'APPROVED' ? 'onaylandı' : 'reddedildi';
                showToast(`İşletme başarıyla ${label}.`);
            }
        } catch (e) {
            showToast('İşlem sırasında hata oluştu.', 'error');
        } finally {
            setActionLoading(null);
        }
    }

    function handleLogout() {
        document.cookie = 'super-admin-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        router.push('/login');
    }

    if (loading) {
        return (
            <div className="sa-panel-loading">
                <div className="sa-spinner-lg"></div>
                <p>Yükleniyor...</p>
            </div>
        );
    }

    const filteredTenants = tenants
        .filter(t => t.approvalStatus === tenantFilter)
        .filter(t => {
            if (!searchQuery) return true;
            const q = searchQuery.toLowerCase();
            return (
                t.name?.toLowerCase().includes(q) ||
                t.taxNumber?.toLowerCase().includes(q) ||
                t.phone?.toLowerCase().includes(q) ||
                t.address?.toLowerCase().includes(q)
            );
        });

    const as = adminStats; // shorthand

    return (
        <div className="sa-panel">
            {toast && (
                <div className={`sa-toast ${toast.type}`}>
                    <span>{toast.type === 'success' ? '✅' : '❌'}</span>
                    {toast.message}
                </div>
            )}

            {/* Sidebar */}
            <aside className="sa-sidebar">
                <div className="sa-sidebar-brand">
                    <div className="sa-brand-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                        </svg>
                    </div>
                    <div>
                        <strong>RezervET</strong>
                        <small>Admin Paneli</small>
                    </div>
                </div>

                <nav className="sa-sidebar-nav">
                    <div className="sa-nav-label">MENÜ</div>
                    <button
                        className={`sa-nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                        onClick={() => setActiveTab('dashboard')}
                    >
                        <span className="sa-nav-icon">📊</span>
                        <span className="sa-nav-text">İstatistikler</span>
                    </button>
                    <button
                        className={`sa-nav-item ${activeTab === 'tenants' ? 'active' : ''}`}
                        onClick={() => setActiveTab('tenants')}
                    >
                        <span className="sa-nav-icon">🏢</span>
                        <span className="sa-nav-text">İşletmeler</span>
                        {stats?.pending > 0 && (
                            <span className="sa-nav-count" style={{ backgroundColor: 'rgba(253,203,110,0.15)', color: '#FDCB6E' }}>
                                {stats.pending}
                            </span>
                        )}
                    </button>
                </nav>

                <div className="sa-sidebar-footer">
                    <a href="/" className="sa-footer-link">← Ana Sayfa</a>
                    <button onClick={handleLogout} className="sa-logout-btn">Çıkış Yap</button>
                </div>
            </aside>

            {/* Main */}
            <main className="sa-main">
                {/* ===== DASHBOARD / İSTATİSTİKLER ===== */}
                {activeTab === 'dashboard' && as && (
                    <div>
                        <header className="sa-header">
                            <h1>📊 Platform İstatistikleri</h1>
                            <p>RezervET platformunun genel durumu</p>
                        </header>

                        {/* Ana Metrikler */}
                        <div className="sa-stats-grid">
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}>🏢</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.tenantStats.total}</div>
                                    <div className="sa-stat-label">Toplam İşletme</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #0984E3, #74B9FF)' }}>👥</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.userStats.total}</div>
                                    <div className="sa-stat-label">Toplam Kullanıcı</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #00B894, #55EFC4)' }}>📅</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.appointmentStats.total}</div>
                                    <div className="sa-stat-label">Toplam Randevu</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FDCB6E, #F39C12)' }}>💰</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.totalRevenue.toLocaleString('tr-TR')} ₺</div>
                                    <div className="sa-stat-label">Toplam Gelir</div>
                                </div>
                            </div>
                        </div>

                        {/* İşletme Onay Durumu */}
                        <div className="sa-section">
                            <h2 className="sa-section-title">🏢 İşletme Onay Durumu</h2>
                            <div className="sa-stats-grid sa-stats-grid-3">
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FDCB6E, #F39C12)' }}>⏳</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.tenantStats.pending}</div>
                                        <div className="sa-stat-label">Beklemede</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #00B894, #55EFC4)' }}>✅</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.tenantStats.approved}</div>
                                        <div className="sa-stat-label">Onaylı</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #D63031, #E17055)' }}>❌</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.tenantStats.rejected}</div>
                                        <div className="sa-stat-label">Reddedilen</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sektör Dağılımı */}
                        <div className="sa-section">
                            <h2 className="sa-section-title">📂 Sektör Dağılımı</h2>
                            <div className="sa-sector-grid">
                                {Object.entries(as.tenantStats.bySector).map(([key, sector]) => (
                                    <div key={key} className="sa-sector-card">
                                        <div className="sa-sector-icon">{sector.icon}</div>
                                        <div className="sa-sector-info">
                                            <div className="sa-sector-name">{sector.name}</div>
                                            <div className="sa-sector-count">{sector.count} İşletme</div>
                                            <div className="sa-sector-approved">{sector.approved} Onaylı</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Kullanıcı İstatistikleri */}
                        <div className="sa-section">
                            <h2 className="sa-section-title">👥 Kullanıcı Dağılımı</h2>
                            <div className="sa-stats-grid">
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.userStats.customers}</div>
                                        <div className="sa-stat-label">Müşteri</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.userStats.owners}</div>
                                        <div className="sa-stat-label">İşletme Sahibi</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.userStats.staff}</div>
                                        <div className="sa-stat-label">Personel</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.userStats.admins}</div>
                                        <div className="sa-stat-label">Admin</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Randevu İstatistikleri */}
                        <div className="sa-section">
                            <h2 className="sa-section-title">📅 Randevu İstatistikleri</h2>
                            <div className="sa-stats-grid">
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}>📆</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.appointmentStats.today}</div>
                                        <div className="sa-stat-label">Bugün</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #0984E3, #74B9FF)' }}>📋</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.appointmentStats.thisWeek}</div>
                                        <div className="sa-stat-label">Bu Hafta</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #00CEC9, #81ECEC)' }}>📊</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.appointmentStats.thisMonth}</div>
                                        <div className="sa-stat-label">Bu Ay</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card">
                                    <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FD79A8, #E17055)' }}>📈</div>
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number">{as.appointmentStats.total}</div>
                                        <div className="sa-stat-label">Toplam</div>
                                    </div>
                                </div>
                            </div>

                            <div className="sa-stats-grid sa-stats-grid-sub">
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number" style={{ color: '#FDCB6E' }}>{as.appointmentStats.pending}</div>
                                        <div className="sa-stat-label">Beklemede</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number" style={{ color: '#00B894' }}>{as.appointmentStats.confirmed}</div>
                                        <div className="sa-stat-label">Onaylı</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number" style={{ color: '#0984E3' }}>{as.appointmentStats.completed}</div>
                                        <div className="sa-stat-label">Tamamlanan</div>
                                    </div>
                                </div>
                                <div className="sa-stat-card sa-stat-mini">
                                    <div className="sa-stat-info">
                                        <div className="sa-stat-number" style={{ color: '#D63031' }}>{as.appointmentStats.cancelled}</div>
                                        <div className="sa-stat-label">İptal</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Kuyruk İstatistikleri */}
                        {as.queueStats.total > 0 && (
                            <div className="sa-section">
                                <h2 className="sa-section-title">🔄 Kuyruk İstatistikleri</h2>
                                <div className="sa-stats-grid sa-stats-grid-3">
                                    <div className="sa-stat-card sa-stat-mini">
                                        <div className="sa-stat-info">
                                            <div className="sa-stat-number" style={{ color: '#FDCB6E' }}>{as.queueStats.waiting}</div>
                                            <div className="sa-stat-label">Bekleyen</div>
                                        </div>
                                    </div>
                                    <div className="sa-stat-card sa-stat-mini">
                                        <div className="sa-stat-info">
                                            <div className="sa-stat-number" style={{ color: '#6C5CE7' }}>{as.queueStats.inProgress}</div>
                                            <div className="sa-stat-label">İşlemde</div>
                                        </div>
                                    </div>
                                    <div className="sa-stat-card sa-stat-mini">
                                        <div className="sa-stat-info">
                                            <div className="sa-stat-number" style={{ color: '#00B894' }}>{as.queueStats.completed}</div>
                                            <div className="sa-stat-label">Tamamlanan</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Sektör Bazlı Gelir */}
                        <div className="sa-section">
                            <h2 className="sa-section-title">💰 Sektör Bazlı Gelir</h2>
                            <div className="sa-revenue-list">
                                {Object.entries(as.revenueBySector).map(([key, sector]) => (
                                    <div key={key} className="sa-revenue-row">
                                        <span className="sa-revenue-icon">{sector.icon}</span>
                                        <span className="sa-revenue-name">{sector.name}</span>
                                        <div className="sa-revenue-bar-container">
                                            <div
                                                className="sa-revenue-bar"
                                                style={{
                                                    width: as.totalRevenue > 0 ? `${Math.max(2, (sector.revenue / as.totalRevenue) * 100)}%` : '2%',
                                                }}
                                            ></div>
                                        </div>
                                        <span className="sa-revenue-amount">{sector.revenue.toLocaleString('tr-TR')} ₺</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Hizmet & Değerlendirme */}
                        <div className="sa-stats-grid" style={{ marginTop: '0' }}>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FD79A8, #FDCB6E)' }}>🛠️</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.serviceStats.total}</div>
                                    <div className="sa-stat-label">Aktif Hizmet</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #E17055, #FAB1A0)' }}>💲</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.serviceStats.avgPrice} ₺</div>
                                    <div className="sa-stat-label">Ort. Hizmet Fiyatı</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FDCB6E, #F39C12)' }}>⭐</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.ratingStats.average || '—'}</div>
                                    <div className="sa-stat-label">{as.ratingStats.total} Değerlendirme</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #00CEC9, #81ECEC)' }}>🔄</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{as.queueStats.total}</div>
                                    <div className="sa-stat-label">Kuyruk İşlemi</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ===== İŞLETME YÖNETİMİ ===== */}
                {activeTab === 'tenants' && (
                    <div>
                        <header className="sa-header">
                            <h1>🏢 İşletme Yönetimi</h1>
                            <p>Kayıtlı işletmeleri yönetin ve onaylayın</p>
                        </header>

                        {/* Quick Stats */}
                        <div className="sa-stats-grid">
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' }}>📊</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{stats?.total || 0}</div>
                                    <div className="sa-stat-label">Toplam</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #FDCB6E, #F39C12)' }}>⏳</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{stats?.pending || 0}</div>
                                    <div className="sa-stat-label">Beklemede</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #00B894, #55EFC4)' }}>✅</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{stats?.approved || 0}</div>
                                    <div className="sa-stat-label">Onaylanan</div>
                                </div>
                            </div>
                            <div className="sa-stat-card">
                                <div className="sa-stat-icon" style={{ background: 'linear-gradient(135deg, #D63031, #E17055)' }}>❌</div>
                                <div className="sa-stat-info">
                                    <div className="sa-stat-number">{stats?.rejected || 0}</div>
                                    <div className="sa-stat-label">Reddedilen</div>
                                </div>
                            </div>
                        </div>

                        {/* Search & Filter */}
                        <div className="sa-toolbar">
                            <div className="sa-search-box">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <circle cx="11" cy="11" r="8"/>
                                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Vergi numarası, işletme adı veya telefon ile ara..."
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <div className="sa-tab-pills">
                                {['PENDING', 'APPROVED', 'REJECTED'].map(status => {
                                    const cfg = STATUS_CONFIG[status];
                                    return (
                                        <button
                                            key={status}
                                            className={`sa-pill ${tenantFilter === status ? 'active' : ''}`}
                                            style={tenantFilter === status ? { backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.color } : {}}
                                            onClick={() => setTenantFilter(status)}
                                        >
                                            {cfg.icon} {cfg.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Tenant Cards */}
                        <div className="sa-tenant-list">
                            {filteredTenants.length === 0 ? (
                                <div className="sa-empty">
                                    <div className="sa-empty-icon">
                                        {tenantFilter === 'PENDING' ? '📋' : tenantFilter === 'APPROVED' ? '🎉' : '📭'}
                                    </div>
                                    <h3>
                                        {tenantFilter === 'PENDING' && 'Bekleyen işletme yok'}
                                        {tenantFilter === 'APPROVED' && 'Onaylanmış işletme yok'}
                                        {tenantFilter === 'REJECTED' && 'Reddedilmiş işletme yok'}
                                    </h3>
                                    <p>
                                        {tenantFilter === 'PENDING' && 'Yeni işletme başvuruları burada görünecek.'}
                                        {tenantFilter === 'APPROVED' && 'Onaylanan işletmeler burada listelenir.'}
                                        {tenantFilter === 'REJECTED' && 'Reddedilen başvurular burada görünür.'}
                                    </p>
                                </div>
                            ) : (
                                filteredTenants.map(tenant => {
                                    const statusCfg = STATUS_CONFIG[tenant.approvalStatus] || STATUS_CONFIG['PENDING'];
                                    return (
                                        <div key={tenant.id} className="sa-tenant-card">
                                            <div className="sa-tenant-header">
                                                <div className="sa-tenant-icon">
                                                    {SECTOR_ICONS[tenant.category] || '🏢'}
                                                </div>
                                                <div className="sa-tenant-title">
                                                    <h3>{tenant.name}</h3>
                                                    <span className="sa-sector-badge">
                                                        {SECTOR_LABELS[tenant.category] || tenant.category}
                                                    </span>
                                                </div>
                                                <span
                                                    className="sa-status-badge"
                                                    style={{ color: statusCfg.color, backgroundColor: statusCfg.bg }}
                                                >
                                                    {statusCfg.icon} {statusCfg.label}
                                                </span>
                                            </div>

                                            <div className="sa-tenant-details">
                                                <div className="sa-detail-row">
                                                    <div className="sa-detail-item">
                                                        <span className="sa-detail-label">Vergi No</span>
                                                        <span className="sa-detail-value sa-tax-number">
                                                            {tenant.taxNumber || '—'}
                                                        </span>
                                                    </div>
                                                    <div className="sa-detail-item">
                                                        <span className="sa-detail-label">Telefon</span>
                                                        <span className="sa-detail-value">{tenant.phone || '—'}</span>
                                                    </div>
                                                    <div className="sa-detail-item">
                                                        <span className="sa-detail-label">Sektör Tipi</span>
                                                        <span className="sa-detail-value">{tenant.sectorType}</span>
                                                    </div>
                                                </div>
                                                <div className="sa-detail-row">
                                                    <div className="sa-detail-item sa-detail-full">
                                                        <span className="sa-detail-label">Adres</span>
                                                        <span className="sa-detail-value">{tenant.address || '—'}</span>
                                                    </div>
                                                </div>
                                                <div className="sa-detail-row">
                                                    <div className="sa-detail-item">
                                                        <span className="sa-detail-label">Kayıt Tarihi</span>
                                                        <span className="sa-detail-value">
                                                            {tenant.createdAt ? new Date(tenant.createdAt).toLocaleDateString('tr-TR', {
                                                                day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
                                                            }) : '—'}
                                                        </span>
                                                    </div>
                                                    <div className="sa-detail-item">
                                                        <span className="sa-detail-label">Slug</span>
                                                        <span className="sa-detail-value">{tenant.slug}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="sa-tenant-actions">
                                                {tenant.approvalStatus === 'PENDING' && (
                                                    <>
                                                        <button
                                                            className="sa-action-btn sa-approve-btn"
                                                            onClick={() => handleApproval(tenant.id, 'APPROVED')}
                                                            disabled={actionLoading === tenant.id}
                                                        >
                                                            {actionLoading === tenant.id ? <span className="sa-spinner-sm"></span> : <>✅ Onayla</>}
                                                        </button>
                                                        <button
                                                            className="sa-action-btn sa-reject-btn"
                                                            onClick={() => handleApproval(tenant.id, 'REJECTED')}
                                                            disabled={actionLoading === tenant.id}
                                                        >
                                                            {actionLoading === tenant.id ? <span className="sa-spinner-sm"></span> : <>❌ Reddet</>}
                                                        </button>
                                                    </>
                                                )}
                                                {tenant.approvalStatus === 'APPROVED' && (
                                                    <button
                                                        className="sa-action-btn sa-reject-btn"
                                                        onClick={() => handleApproval(tenant.id, 'REJECTED')}
                                                        disabled={actionLoading === tenant.id}
                                                    >
                                                        Onayı Kaldır
                                                    </button>
                                                )}
                                                {tenant.approvalStatus === 'REJECTED' && (
                                                    <button
                                                        className="sa-action-btn sa-approve-btn"
                                                        onClick={() => handleApproval(tenant.id, 'APPROVED')}
                                                        disabled={actionLoading === tenant.id}
                                                    >
                                                        Tekrar Onayla
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
