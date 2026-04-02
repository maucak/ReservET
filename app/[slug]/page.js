'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

const DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

export default function BusinessProfilePage() {
    const { slug } = useParams();
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadBusiness(); }, [slug]);

    async function loadBusiness() {
        try {
            const res = await fetch(`/api/tenants?slug=${slug}`);
            if (!res.ok) { setLoading(false); return; }
            const d = await res.json();
            setData(d);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }

    if (loading) return <div className="page-container"><div className="loading-spinner"><div className="spinner"></div></div></div>;
    if (!data?.tenant) return <div className="page-container"><div className="container" style={{ paddingTop: '120px', textAlign: 'center' }}><h2>İşletme bulunamadı</h2><a href="/">← Ana Sayfaya Dön</a></div></div>;

    const { tenant, services, workingHours, staff, resources, rating } = data;
    const isQueue = tenant.sectorType === 'QUEUE';
    const isResource = tenant.sectorType === 'RESOURCE';

    return (
        <div className="page-container">
            <nav className="navbar">
                <div className="navbar-brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
                    <div className="logo-icon">R</div> RezervET
                </div>
                <div className="navbar-links">
                    <a href="/">← Ana Sayfa</a>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: '100px', paddingBottom: '100px' }}>
                {/* Business Header */}
                <div className="business-profile-header">
                    <div className="business-profile-info">
                        <h1>{tenant.name}</h1>
                        {rating && rating.count > 0 && (
                            <div className="rating-display" style={{ margin: '8px 0' }}>
                                {'⭐'.repeat(Math.round(rating.average))} {rating.average}/5 ({rating.count} değerlendirme)
                            </div>
                        )}
                        <p className="address-line">{tenant.address}</p>
                        <p className="phone-line">{tenant.phone}</p>
                        {isQueue && <div className="sector-badge queue-badge">Sıra Tabanlı İşletme</div>}
                        {isResource && <div className="sector-badge resource-badge">Kaynak Tabanlı Rezervasyon</div>}
                    </div>
                    <div className="business-profile-action">
                        <button className="btn btn-primary btn-lg" onClick={() => router.push(`/${slug}/book`)}>
                            {isQueue ? 'Sıraya Gir' : 'Randevu Al'}
                        </button>
                    </div>
                </div>

                {/* Services */}
                <div className="profile-section">
                    <h2>Hizmetler</h2>
                    <div className="services-list">
                        {services.map(svc => (
                            <div key={svc.id} className="service-item">
                                <div>
                                    <h4>{svc.name}</h4>
                                    <p>{svc.description}</p>
                                    {svc.durationMinutes > 0 && <span className="duration">⏱ {svc.durationMinutes} dk</span>}
                                </div>
                                {svc.price > 0 && <div className="service-price">{svc.price} ₺</div>}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Resources (Sahalar / Masalar) */}
                {isResource && resources && resources.length > 0 && (
                    <div className="profile-section">
                        <h2>{tenant.category === 'hali-saha' ? 'Sahalar' : 'Bilgisayarlar'}</h2>
                        <div className="resources-grid">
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

                {/* Staff (Berber/Terzi) */}
                {!isQueue && !isResource && staff && staff.length > 0 && (
                    <div className="profile-section">
                        <h2>Personel</h2>
                        <div className="staff-grid">
                            {staff.map(s => (
                                <div key={s.id} className="staff-card">
                                    <div className="staff-avatar">👤</div>
                                    <h4>{s.name}</h4>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Working Hours */}
                <div className="profile-section">
                    <h2>Çalışma Saatleri</h2>
                    <div className="hours-list">
                        {workingHours.map(wh => (
                            <div key={wh.id} className="hours-row">
                                <span className="day-name">{DAYS_TR[wh.dayOfWeek]}</span>
                                <span className={wh.isClosed ? 'closed' : ''}>
                                    {wh.isClosed ? 'Kapalı' : `${wh.openTime} - ${wh.closeTime}`}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
