'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

const STATUS_LABELS = {
    'PENDING': { label: 'Beklemede', color: '#FDCB6E', bg: 'rgba(253, 203, 110, 0.15)' },
    'CONFIRMED': { label: 'Onaylandı', color: '#00B894', bg: 'rgba(0, 184, 148, 0.15)' },
    'CANCELLED': { label: 'İptal Edildi', color: '#D63031', bg: 'rgba(214, 48, 49, 0.15)' },
    'COMPLETED': { label: 'Tamamlandı', color: '#0984E3', bg: 'rgba(9, 132, 227, 0.15)' },
    'NO_SHOW': { label: 'Gelmedi', color: '#636E72', bg: 'rgba(99, 110, 114, 0.15)' },
    'WAITING': { label: 'Sırada', color: '#FDCB6E', bg: 'rgba(253, 203, 110, 0.15)' },
    'IN_PROGRESS': { label: 'İşlemde', color: '#6C5CE7', bg: 'rgba(108, 92, 231, 0.15)' },
};

export default function IsletmePanel() {
    const [user, setUser] = useState(null);
    const [tenant, setTenant] = useState(null);
    const [stats, setStats] = useState(null);
    const [appointments, setAppointments] = useState([]);
    const [allAppointments, setAllAppointments] = useState([]);
    const [services, setServices] = useState([]);
    const [resources, setResources] = useState([]);
    const [queue, setQueue] = useState([]);
    const [formFields, setFormFields] = useState([]);
    const [workingHours, setWorkingHours] = useState([]);

    const [activeSection, setActiveSection] = useState('dashboard');
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);

    const [serviceForm, setServiceForm] = useState({ name: '', description: '', durationMinutes: 30, price: 0, sortOrder: 1 });
    const [editingService, setEditingService] = useState(null);
    const [resourceForm, setResourceForm] = useState({ name: '', type: '', description: '', capacity: 1 });
    const [fieldForm, setFieldForm] = useState({ fieldKey: '', label: '', type: 'TEXT', options: '', isRequired: false, sortOrder: 1 });
    const [selectedDate, setSelectedDate] = useState(null);
    const [tenantId, setTenantId] = useState(null);

    const router = useRouter();

    function showToast(message, type = 'success') {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    }

    useEffect(() => { checkAuth(); }, []);

    async function checkAuth() {
        try {
            const res = await fetch('/api/auth/me');
            if (!res.ok) { router.push('/login'); return; }
            const data = await res.json();
            if (data.user.role !== 'OWNER' && data.user.role !== 'SUPER_ADMIN') {
                router.push('/');
                return;
            }
            setUser(data.user);
            if (data.user.activeTenantId) {
                setTenantId(data.user.activeTenantId);
                loadDashboard(data.user.activeTenantId);
            }
        } catch {
            router.push('/login');
        }
    }

    const loadCalendar = useCallback(async (overrideTenantId, overrideDate) => {
        const tid = overrideTenantId || tenantId;
        if (!tid) return;
        const dateStr = overrideDate || selectedDate || new Date().toISOString().split('T')[0];
        const res = await fetch(`/api/appointments?tenantId=${tid}&action=calendar&date=${dateStr}`);
        const data = await res.json();
        setAppointments(data.appointments || []);
    }, [tenantId, selectedDate]);

    async function loadDashboard(tid) {
        try {
            const [tRes, sRes, svRes, fRes, whRes, allRes] = await Promise.all([
                fetch('/api/tenants'),
                fetch(`/api/tenants/${tid}?action=stats`),
                fetch(`/api/tenants/${tid}?action=services`),
                fetch(`/api/form-fields?tenantId=${tid}`),
                fetch(`/api/tenants/${tid}?action=working-hours`),
                fetch(`/api/appointments?tenantId=${tid}&action=all`),
            ]);

            const tData = await tRes.json();
            const t = tData.tenants?.find(x => x.id === tid);
            setTenant(t);

            const sData = await sRes.json();
            setStats(sData.stats);

            const svData = await svRes.json();
            setServices(svData.services || []);

            const fData = await fRes.json();
            setFormFields(fData.fields || []);

            const whData = await whRes.json();
            setWorkingHours(whData.workingHours || []);

            const allData = await allRes.json();
            setAllAppointments(allData.appointments || []);

            if (t?.sectorType === 'RESOURCE') {
                const rRes = await fetch(`/api/resources?tenantId=${tid}`);
                const rData = await rRes.json();
                setResources(rData.resources || []);
            }

            if (t?.sectorType === 'QUEUE') {
                const qRes = await fetch(`/api/queue?tenantId=${tid}`);
                const qData = await qRes.json();
                setQueue(qData.queue || []);
            }

            loadCalendar(tid, new Date().toISOString().split('T')[0]);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }

    async function updateAppointmentStatus(id, status) {
        try {
            const res = await fetch(`/api/appointments/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            if (res.ok) {
                setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
                setAllAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
                showToast(`Durum "${STATUS_LABELS[status]?.label}" olarak güncellendi.`);
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function updateQueueStatus(id, status) {
        try {
            const res = await fetch('/api/queue', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status }),
            });
            if (res.ok) {
                setQueue(prev => prev.map(q => q.id === id ? { ...q, status } : q));
                showToast(`Kuyruk durumu "${STATUS_LABELS[status]?.label}" olarak güncellendi.`);
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function saveService(e) {
        e.preventDefault();
        try {
            if (editingService) {
                const res = await fetch(`/api/tenants/${tenantId}?action=service`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ serviceId: editingService, ...serviceForm }),
                });
                if (res.ok) {
                    setServices(prev => prev.map(s => s.id === editingService ? { ...s, ...serviceForm } : s));
                    showToast('Hizmet güncellendi.');
                    setEditingService(null);
                }
            } else {
                const res = await fetch(`/api/tenants/${tenantId}?action=services`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(serviceForm),
                });
                if (res.ok) {
                    const data = await res.json();
                    setServices(prev => [...prev, data.service]);
                    showToast('Yeni hizmet eklendi.');
                }
            }
            setServiceForm({ name: '', description: '', durationMinutes: 30, price: 0, sortOrder: 1 });
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function saveResource(e) {
        e.preventDefault();
        try {
            const res = await fetch('/api/resources', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tenantId, ...resourceForm }),
            });
            if (res.ok) {
                const data = await res.json();
                setResources(prev => [...prev, data.resource]);
                setResourceForm({ name: '', type: '', description: '', capacity: 1 });
                showToast('Kaynak eklendi.');
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function saveFormField(e) {
        e.preventDefault();
        try {
            const payload = { ...fieldForm, tenantId, options: fieldForm.options ? fieldForm.options.split(',').map(o => o.trim()) : null };
            const res = await fetch('/api/form-fields', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                const data = await res.json();
                setFormFields(prev => [...prev, data.field]);
                setFieldForm({ fieldKey: '', label: '', type: 'TEXT', options: '', isRequired: false, sortOrder: 1 });
                showToast('Form alanı eklendi.');
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function deleteFormField(id) {
        try {
            const res = await fetch(`/api/form-fields?id=${id}`, { method: 'DELETE' });
            if (res.ok) {
                setFormFields(prev => prev.filter(f => f.id !== id));
                showToast('Form alanı silindi.');
            }
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    async function updateWorkingHour(dayOfWeek, field, value) {
        const current = workingHours.find(wh => wh.dayOfWeek === dayOfWeek) || {};
        const updated = { ...current, [field]: value };
        setWorkingHours(prev => {
            const exists = prev.find(wh => wh.dayOfWeek === dayOfWeek);
            if (exists) return prev.map(wh => wh.dayOfWeek === dayOfWeek ? { ...wh, [field]: value } : wh);
            return [...prev, { dayOfWeek, openTime: '09:00', closeTime: '18:00', isClosed: false, ...updated }];
        });
        try {
            await fetch(`/api/tenants/${tenantId}?action=working-hours`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dayOfWeek, ...updated }),
            });
            showToast(`${DAYS[dayOfWeek]} saatleri güncellendi.`);
        } catch { showToast('Hata oluştu.', 'error'); }
    }

    function handleLogout() {
        document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        router.push('/');
    }

    if (loading) return (
        <div className="page-container">
            <div className="loading-spinner"><div className="spinner"></div></div>
        </div>
    );

    const isQueue = tenant?.sectorType === 'QUEUE';
    const isResource = tenant?.sectorType === 'RESOURCE';
    const activeQueue = queue.filter(q => q.status === 'WAITING' || q.status === 'IN_PROGRESS');
    const completedQueue = queue.filter(q => q.status === 'COMPLETED');

    const menuItems = [
        { key: 'dashboard', label: 'Gösterge Paneli', icon: '📊' },
        ...(isQueue
            ? [{ key: 'queue', label: 'Kuyruk Yönetimi', icon: '🔢' }]
            : [{ key: 'appointments', label: 'Randevular', icon: '📅' }]),
        { key: 'services', label: 'Hizmetler', icon: '✂️' },
        ...(isResource ? [{ key: 'resources', label: 'Kaynaklar', icon: '📦' }] : []),
        { key: 'working-hours', label: 'Çalışma Saatleri', icon: '🕐' },
        { key: 'form-fields', label: 'Form Alanları', icon: '📝' },
    ];

    return (
        <div className="admin-layout">
            {/* Sidebar */}
            <div className="admin-sidebar">
                <div className="sidebar-brand">
                    <div className="logo-icon">R</div>
                    <span>RezervET</span>
                </div>
                <div className="sidebar-tenant">
                    <strong>{tenant?.name || 'İşletme'}</strong>
                    <small style={{ color: '#A29BFE' }}>{tenant?.category}</small>
                    {tenant?.approvalStatus === 'PENDING' && (
                        <span style={{ display: 'block', fontSize: '11px', color: '#FDCB6E', marginTop: '4px' }}>⏳ Onay Bekliyor</span>
                    )}
                </div>
                <nav className="sidebar-nav">
                    {menuItems.map(item => (
                        <button
                            key={item.key}
                            className={`sidebar-link ${activeSection === item.key ? 'active' : ''}`}
                            onClick={() => setActiveSection(item.key)}
                        >
                            <span style={{ marginRight: '8px' }}>{item.icon}</span>{item.label}
                        </button>
                    ))}
                </nav>
                <div className="sidebar-footer">
                    <a href="/" style={{ color: '#A29BFE' }}>← Ana Sayfa</a>
                    <button onClick={handleLogout} style={{ color: '#D63031' }}>Çıkış</button>
                </div>
            </div>

            {/* Main Content */}
            <div className="admin-main">
                {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}

                {/* ===== DASHBOARD ===== */}
                {activeSection === 'dashboard' && stats && (
                    <div>
                        <h2>Gösterge Paneli</h2>
                        <p style={{ color: '#636E72', marginBottom: '24px' }}>Hoş geldiniz, {user?.name}</p>
                        <div className="stats-grid">
                            <div className="stat-card"><div className="stat-number">{stats.todayCount}</div><div className="stat-label">Bugün</div></div>
                            <div className="stat-card"><div className="stat-number">{stats.weekCount}</div><div className="stat-label">Bu Hafta</div></div>
                            <div className="stat-card"><div className="stat-number">{stats.monthCount}</div><div className="stat-label">Bu Ay</div></div>
                            <div className="stat-card"><div className="stat-number">{stats.totalAppointments}</div><div className="stat-label">Toplam</div></div>
                        </div>
                        <div className="stats-grid" style={{ marginTop: '16px' }}>
                            <div className="stat-card"><div className="stat-number" style={{ color: '#FDCB6E' }}>{stats.pendingCount}</div><div className="stat-label">Beklemede</div></div>
                            <div className="stat-card"><div className="stat-number" style={{ color: '#00B894' }}>{stats.confirmedCount}</div><div className="stat-label">Onaylı</div></div>
                            <div className="stat-card"><div className="stat-number" style={{ color: '#0984E3' }}>{stats.completedCount}</div><div className="stat-label">Tamamlanan</div></div>
                            <div className="stat-card"><div className="stat-number" style={{ color: '#D63031' }}>{stats.cancelledCount}</div><div className="stat-label">İptal</div></div>
                        </div>
                        {isQueue && (
                            <div className="stats-grid" style={{ marginTop: '16px' }}>
                                <div className="stat-card"><div className="stat-number" style={{ color: '#FDCB6E' }}>{stats.queueWaiting}</div><div className="stat-label">Sırada Bekleyen</div></div>
                                <div className="stat-card"><div className="stat-number" style={{ color: '#6C5CE7' }}>{stats.queueInProgress}</div><div className="stat-label">İşlemde</div></div>
                            </div>
                        )}
                        <div className="stats-grid" style={{ marginTop: '16px' }}>
                            <div className="stat-card"><div className="stat-number">{stats.serviceCount}</div><div className="stat-label">Hizmet</div></div>
                            <div className="stat-card"><div className="stat-number">{stats.staffCount}</div><div className="stat-label">Personel</div></div>
                            {stats.avgRating > 0 && (
                                <div className="stat-card"><div className="stat-number">⭐ {stats.avgRating}</div><div className="stat-label">{stats.ratingCount} Değerlendirme</div></div>
                            )}
                            <div className="stat-card"><div className="stat-number">{stats.totalRevenue.toLocaleString('tr-TR')} ₺</div><div className="stat-label">Toplam Gelir</div></div>
                        </div>
                    </div>
                )}

                {/* ===== QUEUE MANAGEMENT ===== */}
                {activeSection === 'queue' && isQueue && (
                    <div>
                        <h2>Kuyruk Yönetimi</h2>
                        <h3 style={{ marginTop: '24px', marginBottom: '12px' }}>Bekleyen Araçlar ({activeQueue.length})</h3>
                        {activeQueue.length === 0 ? (
                            <div className="empty-state"><div className="empty-icon">✅</div><h3>Kuyrukta araç yok</h3></div>
                        ) : (
                            <div className="queue-list">
                                {activeQueue.map(q => {
                                    const st = STATUS_LABELS[q.status];
                                    return (
                                        <div key={q.id} className="queue-card">
                                            <div className="queue-position">{q.position}</div>
                                            <div className="queue-info">
                                                <div className="queue-plate">{q.formData?.plate || 'Plaka belirtilmedi'}</div>
                                                {q.formData?.brand_model && <div className="queue-detail">🚗 {q.formData.brand_model}</div>}
                                                {q.formData?.fault_desc && <div className="queue-detail">📝 {q.formData.fault_desc}</div>}
                                                <span className="status-badge" style={{ color: st.color, backgroundColor: st.bg, marginTop: '8px', display: 'inline-block' }}>{st.label}</span>
                                            </div>
                                            <div className="queue-actions">
                                                {q.status === 'WAITING' && (
                                                    <button className="btn btn-primary btn-sm" onClick={() => updateQueueStatus(q.id, 'IN_PROGRESS')}>İşleme Al</button>
                                                )}
                                                {q.status === 'IN_PROGRESS' && (
                                                    <button className="btn btn-success btn-sm" onClick={() => updateQueueStatus(q.id, 'COMPLETED')}>Tamamlandı</button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                        {completedQueue.length > 0 && (
                            <>
                                <h3 style={{ marginTop: '32px', marginBottom: '12px' }}>Tamamlananlar ({completedQueue.length})</h3>
                                <div className="queue-list">
                                    {completedQueue.slice(0, 10).map(q => (
                                        <div key={q.id} className="queue-card completed">
                                            <div className="queue-info">
                                                <div className="queue-plate">{q.formData?.plate || ''}</div>
                                                {q.formData?.brand_model && <span className="queue-detail">{q.formData.brand_model}</span>}
                                                <span className="status-badge" style={{ color: '#0984E3', backgroundColor: 'rgba(9,132,227,0.15)', display: 'inline-block', marginTop: '4px' }}>Tamamlandı</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* ===== APPOINTMENTS ===== */}
                {activeSection === 'appointments' && !isQueue && (
                    <div>
                        <h2>Randevular</h2>
                        {(() => {
                            const pendingApts = allAppointments.filter(a => a.status === 'PENDING');
                            if (pendingApts.length === 0) return null;
                            return (
                                <div style={{ marginBottom: '32px' }}>
                                    <h3 style={{ color: '#FDCB6E', marginBottom: '12px' }}>⏳ Bekleyen Randevular ({pendingApts.length})</h3>
                                    <div className="appointments-list">
                                        {pendingApts.map(a => {
                                            const st = STATUS_LABELS[a.status];
                                            return (
                                                <div key={a.id} className="appointment-card" style={{ borderLeft: '3px solid #FDCB6E' }}>
                                                    <div className="apt-header">
                                                        <h4>{a.serviceName} — {a.staffName || a.resourceName}</h4>
                                                        <span className="status-badge" style={{ color: st.color, backgroundColor: st.bg }}>{st.label}</span>
                                                    </div>
                                                    <div className="apt-details">
                                                        <div className="apt-detail">
                                                            {new Date(a.startTime).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} —{' '}
                                                            {new Date(a.startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} -{' '}
                                                            {new Date(a.endTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                                        </div>
                                                        {a.notes && <div className="apt-detail">📝 {a.notes}</div>}
                                                    </div>
                                                    <div className="apt-actions">
                                                        <button className="btn btn-success btn-sm" onClick={() => updateAppointmentStatus(a.id, 'CONFIRMED')}>Onayla</button>
                                                        <button className="btn btn-danger btn-sm" onClick={() => updateAppointmentStatus(a.id, 'CANCELLED')}>Reddet</button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}

                        <h3 style={{ marginBottom: '12px' }}>📅 Takvim Görünümü</h3>
                        <div className="form-group" style={{ maxWidth: '300px', marginBottom: '16px' }}>
                            <input
                                type="date"
                                className="form-input"
                                value={selectedDate || new Date().toISOString().split('T')[0]}
                                onChange={e => {
                                    setSelectedDate(e.target.value);
                                    loadCalendar(tenantId, e.target.value);
                                }}
                            />
                        </div>
                        <button className="btn btn-sm btn-secondary" style={{ marginBottom: '16px' }} onClick={() => loadCalendar()}>Yenile</button>
                        {appointments.length === 0 ? (
                            <div className="empty-state"><div className="empty-icon">—</div><h3>Bu tarihte randevu yok</h3></div>
                        ) : (
                            <div className="appointments-list">
                                {appointments.map(a => {
                                    const st = STATUS_LABELS[a.status] || { label: a.status, color: '#636E72', bg: 'rgba(99,110,114,0.15)' };
                                    return (
                                        <div key={a.id} className="appointment-card">
                                            <div className="apt-header">
                                                <h4>{a.serviceName} — {a.staffName || a.resourceName}</h4>
                                                <span className="status-badge" style={{ color: st.color, backgroundColor: st.bg }}>{st.label}</span>
                                            </div>
                                            <div className="apt-details">
                                                <div className="apt-detail">
                                                    {new Date(a.startTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} -{' '}
                                                    {new Date(a.endTime).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                                {a.notes && <div className="apt-detail">📝 {a.notes}</div>}
                                            </div>
                                            <div className="apt-actions">
                                                {a.status === 'PENDING' && (
                                                    <>
                                                        <button className="btn btn-success btn-sm" onClick={() => updateAppointmentStatus(a.id, 'CONFIRMED')}>Onayla</button>
                                                        <button className="btn btn-danger btn-sm" onClick={() => updateAppointmentStatus(a.id, 'CANCELLED')}>Reddet</button>
                                                    </>
                                                )}
                                                {a.status === 'CONFIRMED' && (
                                                    <button className="btn btn-primary btn-sm" onClick={() => updateAppointmentStatus(a.id, 'COMPLETED')}>Tamamlandı</button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* ===== SERVICES ===== */}
                {activeSection === 'services' && (
                    <div>
                        <h2>Hizmetler</h2>
                        <form onSubmit={saveService} className="admin-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Hizmet Adı</label>
                                    <input type="text" className="form-input" placeholder="Örn: Saç Kesimi"
                                        value={serviceForm.name} onChange={e => setServiceForm(p => ({ ...p, name: e.target.value }))} required />
                                </div>
                                <div className="form-group">
                                    <label>Süre (dk)</label>
                                    <input type="number" className="form-input" value={serviceForm.durationMinutes}
                                        onChange={e => setServiceForm(p => ({ ...p, durationMinutes: parseInt(e.target.value) || 0 }))} />
                                </div>
                                <div className="form-group">
                                    <label>Fiyat (₺)</label>
                                    <input type="number" className="form-input" value={serviceForm.price}
                                        onChange={e => setServiceForm(p => ({ ...p, price: parseInt(e.target.value) || 0 }))} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Açıklama</label>
                                <input type="text" className="form-input" placeholder="Hizmet açıklaması"
                                    value={serviceForm.description} onChange={e => setServiceForm(p => ({ ...p, description: e.target.value }))} />
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="submit" className="btn btn-primary">{editingService ? 'Güncelle' : 'Ekle'}</button>
                                {editingService && (
                                    <button type="button" className="btn btn-secondary" onClick={() => { setEditingService(null); setServiceForm({ name: '', description: '', durationMinutes: 30, price: 0, sortOrder: 1 }); }}>
                                        İptal
                                    </button>
                                )}
                            </div>
                        </form>
                        <div className="services-list" style={{ marginTop: '24px' }}>
                            {services.map(svc => (
                                <div key={svc.id} className="service-item">
                                    <div>
                                        <h4>{svc.name}</h4>
                                        <p>{svc.description}</p>
                                        {svc.durationMinutes > 0 && <span className="duration">⏱ {svc.durationMinutes} dk</span>}
                                    </div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                        {svc.price > 0 && <span className="service-price">{svc.price} ₺</span>}
                                        <button className="btn btn-sm btn-secondary" onClick={() => { setServiceForm({ name: svc.name, description: svc.description || '', durationMinutes: svc.durationMinutes, price: svc.price, sortOrder: svc.sortOrder || 1 }); setEditingService(svc.id); }}>✏️</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ===== RESOURCES ===== */}
                {activeSection === 'resources' && isResource && (
                    <div>
                        <h2>{tenant.category === 'hali-saha' ? '⚽ Saha Yönetimi' : '🖥️ Bilgisayar Yönetimi'}</h2>
                        <form onSubmit={saveResource} className="admin-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Ad</label>
                                    <input type="text" className="form-input" placeholder={tenant.category === 'hali-saha' ? 'Saha 1' : 'PC 1'}
                                        value={resourceForm.name} onChange={e => setResourceForm(p => ({ ...p, name: e.target.value }))} required />
                                </div>
                                <div className="form-group">
                                    <label>Tür</label>
                                    <input type="text" className="form-input" placeholder={tenant.category === 'hali-saha' ? 'saha' : 'bilgisayar'}
                                        value={resourceForm.type} onChange={e => setResourceForm(p => ({ ...p, type: e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>Kapasite</label>
                                    <input type="number" className="form-input" value={resourceForm.capacity}
                                        onChange={e => setResourceForm(p => ({ ...p, capacity: parseInt(e.target.value) || 1 }))} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Açıklama / Özellikler</label>
                                <input type="text" className="form-input" placeholder="Donanım, konum vb."
                                    value={resourceForm.description} onChange={e => setResourceForm(p => ({ ...p, description: e.target.value }))} />
                            </div>
                            <button type="submit" className="btn btn-primary">Ekle</button>
                        </form>
                        <div className="resources-grid" style={{ marginTop: '24px' }}>
                            {resources.map(r => (
                                <div key={r.id} className="resource-card">
                                    <h4>{r.name}</h4>
                                    <p>{r.description}</p>
                                    {r.capacity > 1 && <span className="capacity-tag">Kapasite: {r.capacity}</span>}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ===== WORKING HOURS ===== */}
                {activeSection === 'working-hours' && (
                    <div>
                        <h2>🕐 Çalışma Saatleri</h2>
                        <p style={{ color: '#636E72', marginBottom: '24px' }}>İşletmenizin haftalık çalışma saatlerini düzenleyin.</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {DAYS.map((dayName, dayIndex) => {
                                const wh = workingHours.find(h => h.dayOfWeek === dayIndex) || { dayOfWeek: dayIndex, openTime: '09:00', closeTime: '18:00', isClosed: false };
                                return (
                                    <div key={dayIndex} style={{
                                        display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap',
                                        padding: '16px 20px', background: 'rgba(255,255,255,0.04)', borderRadius: '12px',
                                        border: '1px solid rgba(255,255,255,0.08)', opacity: wh.isClosed ? 0.5 : 1,
                                    }}>
                                        <div style={{ width: '100px', fontWeight: '600', color: '#DFE6E9' }}>{dayName}</div>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', userSelect: 'none' }}>
                                            <input
                                                type="checkbox"
                                                checked={!wh.isClosed}
                                                onChange={e => updateWorkingHour(dayIndex, 'isClosed', !e.target.checked)}
                                            />
                                            <span style={{ fontSize: '13px', color: '#B2BEC3' }}>Açık</span>
                                        </label>
                                        {!wh.isClosed && (
                                            <>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <label style={{ fontSize: '13px', color: '#B2BEC3' }}>Açılış:</label>
                                                    <input
                                                        type="time"
                                                        className="form-input"
                                                        style={{ width: '130px', padding: '6px 10px' }}
                                                        value={wh.openTime || '09:00'}
                                                        onChange={e => updateWorkingHour(dayIndex, 'openTime', e.target.value)}
                                                    />
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <label style={{ fontSize: '13px', color: '#B2BEC3' }}>Kapanış:</label>
                                                    <input
                                                        type="time"
                                                        className="form-input"
                                                        style={{ width: '130px', padding: '6px 10px' }}
                                                        value={wh.closeTime || '18:00'}
                                                        onChange={e => updateWorkingHour(dayIndex, 'closeTime', e.target.value)}
                                                    />
                                                </div>
                                            </>
                                        )}
                                        {wh.isClosed && (
                                            <span style={{ fontSize: '13px', color: '#D63031' }}>Kapalı</span>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ===== FORM FIELDS ===== */}
                {activeSection === 'form-fields' && (
                    <div>
                        <h2>📝 Özel Form Alanları</h2>
                        <p style={{ color: '#636E72', marginBottom: '24px' }}>Müşterilerden rezervasyon sırasında alınacak ek bilgi alanlarını tanımlayın.</p>
                        <form onSubmit={saveFormField} className="admin-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Alan Anahtarı</label>
                                    <input type="text" className="form-input" placeholder="ornek_alan"
                                        value={fieldForm.fieldKey} onChange={e => setFieldForm(p => ({ ...p, fieldKey: e.target.value }))} required />
                                </div>
                                <div className="form-group">
                                    <label>Etiket</label>
                                    <input type="text" className="form-input" placeholder="Örnek Alan"
                                        value={fieldForm.label} onChange={e => setFieldForm(p => ({ ...p, label: e.target.value }))} required />
                                </div>
                                <div className="form-group">
                                    <label>Tür</label>
                                    <select className="form-input" value={fieldForm.type} onChange={e => setFieldForm(p => ({ ...p, type: e.target.value }))}>
                                        <option value="TEXT">Metin</option>
                                        <option value="TEXTAREA">Uzun Metin</option>
                                        <option value="SELECT">Seçenek</option>
                                    </select>
                                </div>
                            </div>
                            {fieldForm.type === 'SELECT' && (
                                <div className="form-group">
                                    <label>Seçenekler (virgülle ayırın)</label>
                                    <input type="text" className="form-input" placeholder="Seçenek 1, Seçenek 2, ..."
                                        value={fieldForm.options} onChange={e => setFieldForm(p => ({ ...p, options: e.target.value }))} />
                                </div>
                            )}
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                                <input type="checkbox" checked={fieldForm.isRequired}
                                    onChange={e => setFieldForm(p => ({ ...p, isRequired: e.target.checked }))} />
                                Zorunlu Alan
                            </label>
                            <button type="submit" className="btn btn-primary">Ekle</button>
                        </form>
                        <div className="form-fields-list" style={{ marginTop: '24px' }}>
                            {formFields.map(f => (
                                <div key={f.id} className="field-item">
                                    <div>
                                        <strong>{f.label}</strong>
                                        <small style={{ color: '#B2BEC3' }}> ({f.fieldKey}) — {f.type}</small>
                                        {f.isRequired && <span className="required-badge" style={{ marginLeft: '8px', fontSize: '11px', background: 'rgba(214,48,49,0.15)', color: '#D63031', padding: '2px 6px', borderRadius: '4px' }}>Zorunlu</span>}
                                    </div>
                                    <button className="btn btn-danger btn-sm" onClick={() => deleteFormField(f.id)}>Sil</button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
