'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const STATUS_LABELS = {
    'PENDING': { label: 'Beklemede', color: '#FDCB6E', bg: 'rgba(253, 203, 110, 0.15)' },
    'CONFIRMED': { label: 'Onaylandı', color: '#00B894', bg: 'rgba(0, 184, 148, 0.15)' },
    'CANCELLED': { label: 'İptal Edildi', color: '#D63031', bg: 'rgba(214, 48, 49, 0.15)' },
    'COMPLETED': { label: 'Tamamlandı', color: '#0984E3', bg: 'rgba(9, 132, 227, 0.15)' },
    'NO_SHOW': { label: 'Gelmedi', color: '#636E72', bg: 'rgba(99, 110, 114, 0.15)' },
    'WAITING': { label: 'Sırada', color: '#FDCB6E', bg: 'rgba(253, 203, 110, 0.15)' },
    'IN_PROGRESS': { label: 'İşlemde', color: '#6C5CE7', bg: 'rgba(108, 92, 231, 0.15)' },
};

export default function CustomerDashboard() {
    const [user, setUser] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [queueEntries, setQueueEntries] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('active');
    const [showNotifs, setShowNotifs] = useState(false);
    const [ratingModal, setRatingModal] = useState(null);
    const [ratingScore, setRatingScore] = useState(5);
    const [ratingComment, setRatingComment] = useState('');
    const router = useRouter();

    useEffect(() => { checkAuth(); }, []);

    async function checkAuth() {
        try {
            const res = await fetch('/api/auth/me');
            if (!res.ok) { router.push('/login'); return; }
            const data = await res.json();
            setUser(data.user);
            loadAppointments(data.user);
            loadNotifications();
        } catch (e) { router.push('/login'); }
    }

    async function loadAppointments(u) {
        try {
            // Tüm tenant'lardan kullanıcının randevularını getireceğiz
            // Basit çözüm: tüm tenant'ları al, sonra her biri için randevuları filtrele
            const tRes = await fetch('/api/tenants');
            const tData = await tRes.json();
            let allApts = [];
            let allQueue = [];

            for (const tenant of (tData.tenants || [])) {
                const aRes = await fetch(`/api/appointments?tenantId=${tenant.id}`);
                const aData = await aRes.json();
                const userApts = (aData.appointments || []).filter(a => a.customerId === u.id);
                allApts.push(...userApts.map(a => ({ ...a, tenantName: tenant.name, tenantSlug: tenant.slug, sectorType: tenant.sectorType })));
            }

            // Queue entries
            const qRes = await fetch(`/api/queue?customerId=${u.id}`);
            const qData = await qRes.json();
            allQueue = (qData.queue || []).map(q => {
                const tenant = tData.tenants?.find(t => t.id === q.tenantId);
                return { ...q, tenantName: tenant?.name || '', tenantSlug: tenant?.slug || '', sectorType: 'QUEUE' };
            });

            setAppointments(allApts);
            setQueueEntries(allQueue);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }

    async function loadNotifications() {
        try {
            const res = await fetch('/api/notifications');
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifications || []);
            }
        } catch (e) { }
    }

    async function cancelAppointment(id) {
        if (!confirm('Randevunuzu iptal etmek istediğinize emin misiniz?')) return;
        try {
            const res = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
            if (res.ok) {
                setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CANCELLED' } : a));
            }
        } catch (e) { }
    }

    async function submitRating(apt) {
        try {
            const res = await fetch('/api/ratings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tenantId: apt.tenantId,
                    appointmentId: apt.id,
                    score: ratingScore,
                    comment: ratingComment,
                }),
            });
            if (res.ok) {
                setRatingModal(null);
                setRatingScore(5);
                setRatingComment('');
                alert('Puanınız kaydedildi! Teşekkürler.');
            }
        } catch (e) { }
    }

    async function markAllRead() {
        try {
            await fetch('/api/notifications', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: 'all' }),
            });
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        } catch (e) { }
    }

    function handleLogout() {
        document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        router.push('/');
    }

    if (loading) return <div className="page-container"><div className="loading-spinner"><div className="spinner"></div></div></div>;

    const now = new Date();
    const activeItems = [
        ...appointments.filter(a => ['PENDING', 'CONFIRMED'].includes(a.status) && new Date(a.startTime) >= now),
        ...queueEntries.filter(q => ['WAITING', 'IN_PROGRESS'].includes(q.status)),
    ];
    const pastItems = [
        ...appointments.filter(a => ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(a.status) || new Date(a.startTime) < now),
        ...queueEntries.filter(q => ['COMPLETED', 'CANCELLED'].includes(q.status)),
    ];

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className="page-container">
            <nav className="navbar">
                <div className="navbar-brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
                    <div className="logo-icon">R</div> RezervET
                </div>
                <div className="navbar-links">
                    <button className="notif-toggle" onClick={() => setShowNotifs(!showNotifs)}>
                        🔔 {unreadCount > 0 && <span className="notif-count">{unreadCount}</span>}
                    </button>
                    <span className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>{user?.name}</span>
                    <button onClick={handleLogout}>Çıkış</button>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: '100px', paddingBottom: '100px' }}>
                <h1>Randevularım</h1>

                {/* Notifications Panel */}
                {showNotifs && (
                    <div className="notifications-panel">
                        <div className="notif-header">
                            <h3>Bildirimler</h3>
                            {unreadCount > 0 && <button className="btn btn-sm" onClick={markAllRead}>Tümünü Okundu Yap</button>}
                        </div>
                        {notifications.length === 0 ? <p className="no-data">Bildirim yok.</p> : (
                            <div className="notif-list">
                                {notifications.slice(0, 10).map(n => (
                                    <div key={n.id} className={`notif-item ${!n.isRead ? 'unread' : ''}`}>
                                        <strong>{n.title}</strong>
                                        <p>{n.message}</p>
                                        <small>{new Date(n.createdAt).toLocaleString('tr-TR')}</small>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Tabs */}
                <div className="dashboard-tabs">
                    <button className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`} onClick={() => setActiveTab('active')}>
                        Aktif ({activeItems.length})
                    </button>
                    <button className={`tab-btn ${activeTab === 'past' ? 'active' : ''}`} onClick={() => setActiveTab('past')}>
                        Geçmiş ({pastItems.length})
                    </button>
                </div>

                {/* Items */}
                {(activeTab === 'active' ? activeItems : pastItems).length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">{activeTab === 'active' ? '📅' : '📜'}</div>
                        <h3>{activeTab === 'active' ? 'Aktif randevunuz yok' : 'Geçmiş randevunuz yok'}</h3>
                        <p>{activeTab === 'active' ? 'Hemen bir randevu oluşturun!' : ''}</p>
                        {activeTab === 'active' && <a href="/" className="btn btn-primary">İşletme Ara</a>}
                    </div>
                ) : (
                    <div className="appointments-list">
                        {(activeTab === 'active' ? activeItems : pastItems).map(item => {
                            const isQueueItem = item.position !== undefined;
                            const status = STATUS_LABELS[item.status] || { label: item.status, color: '#636E72', bg: 'rgba(99,110,114,0.15)' };
                            return (
                                <div key={item.id} className="appointment-card">
                                    <div className="apt-header">
                                        <h4>{item.tenantName}</h4>
                                        <span className="status-badge" style={{ color: status.color, backgroundColor: status.bg }}>
                                            {status.label}
                                        </span>
                                    </div>
                                    <div className="apt-details">
                                        {!isQueueItem && item.startTime && (
                                            <div className="apt-detail">📅 {new Date(item.startTime).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} — {new Date(item.startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</div>
                                        )}
                                        {isQueueItem && (
                                            <>
                                                <div className="apt-detail">🔢 Sıra No: {item.position}</div>
                                                {item.formData?.plate && <div className="apt-detail">🚗 Plaka: {item.formData.plate}</div>}
                                                {item.formData?.brand_model && <div className="apt-detail">📋 {item.formData.brand_model}</div>}
                                            </>
                                        )}
                                    </div>
                                    <div className="apt-actions">
                                        {activeTab === 'active' && !isQueueItem && ['PENDING', 'CONFIRMED'].includes(item.status) && (
                                            <button className="btn btn-danger btn-sm" onClick={() => cancelAppointment(item.id)}>İptal Et</button>
                                        )}
                                        {activeTab === 'past' && item.status === 'COMPLETED' && (
                                            <button className="btn btn-secondary btn-sm" onClick={() => setRatingModal(item)}>⭐ Puan Ver</button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Rating Modal */}
                {ratingModal && (
                    <div className="modal-overlay" onClick={() => setRatingModal(null)}>
                        <div className="modal-content" onClick={e => e.stopPropagation()}>
                            <h3>⭐ Puan Verin</h3>
                            <p>{ratingModal.tenantName}</p>
                            <div className="star-selector">
                                {[1, 2, 3, 4, 5].map(s => (
                                    <button key={s} className={`star-btn ${ratingScore >= s ? 'active' : ''}`} onClick={() => setRatingScore(s)}>
                                        ⭐
                                    </button>
                                ))}
                            </div>
                            <div className="form-group">
                                <label>Yorumunuz (opsiyonel)</label>
                                <textarea className="form-input" rows={2} value={ratingComment} onChange={e => setRatingComment(e.target.value)} placeholder="Deneyiminizi paylaşın..." />
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-primary" onClick={() => submitRating(ratingModal)}>Gönder</button>
                                <button className="btn btn-secondary" onClick={() => setRatingModal(null)}>İptal</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Mobile Nav */}
            <div className="mobile-nav">
                <a href="/" className="mobile-nav-item"><span className="nav-icon">🏠</span>Ana Sayfa</a>
                <a href="/dashboard" className="mobile-nav-item active"><span className="nav-icon">📋</span>Randevular</a>
                <a href="/dashboard" className="mobile-nav-item"><span className="nav-icon">👤</span>Profil</a>
            </div>
        </div>
    );
}
