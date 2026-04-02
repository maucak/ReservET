'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export default function BookingPage() {
    const { slug } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [tenant, setTenant] = useState(null);
    const [services, setServices] = useState([]);
    const [staff, setStaff] = useState([]);
    const [resources, setResources] = useState([]);
    const [formFields, setFormFields] = useState([]);

    // Booking state
    const [step, setStep] = useState(1);
    const [selectedService, setSelectedService] = useState(null);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [selectedResource, setSelectedResource] = useState(null);
    const [selectedDate, setSelectedDate] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [formData, setFormData] = useState({});
    const [notes, setNotes] = useState('');

    const [slots, setSlots] = useState([]);
    const [staffForService, setStaffForService] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => { loadTenantData(); }, [slug]);

    async function loadTenantData() {
        try {
            const res = await fetch(`/api/tenants?slug=${slug}`);
            const d = await res.json();
            setTenant(d.tenant);
            setServices(d.services || []);
            setStaff(d.staff || []);
            setResources(d.resources || []);
            // Form fields
            const fRes = await fetch(`/api/form-fields?tenantId=${d.tenant.id}`);
            const fData = await fRes.json();
            setFormFields(fData.fields || []);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    }

    async function loadStaffForService(serviceId) {
        const res = await fetch(`/api/appointments?tenantId=${tenant.id}&action=service-staff&serviceId=${serviceId}`);
        const data = await res.json();
        setStaffForService(data.staff || []);
        // Eğer sadece 1 personel varsa otomatik seç
        if (data.staff?.length === 1) {
            setSelectedStaff(data.staff[0]);
        }
    }

    async function loadSlots(staffId, resourceId, date) {
        let url = `/api/appointments?tenantId=${tenant.id}&action=slots&serviceId=${selectedService.id}&date=${date}`;
        if (staffId) url += `&staffId=${staffId}`;
        if (resourceId) url += `&resourceId=${resourceId}`;
        const res = await fetch(url);
        const data = await res.json();
        setSlots(data.slots || []);
    }

    function selectService(svc) {
        setSelectedService(svc);
        setSelectedStaff(null);
        setSelectedResource(null);
        setSelectedDate(null);
        setSelectedSlot(null);
        setSlots([]);
        setStaffForService([]);

        if (tenant.sectorType === 'TIME_STAFF') {
            loadStaffForService(svc.id);
            setStep(2);
        } else if (tenant.sectorType === 'RESOURCE') {
            setStep(2);
        } else {
            // QUEUE — skip to form
            setStep(3);
        }
    }

    function selectStaff(s) {
        setSelectedStaff(s);
        setSelectedDate(null);
        setSelectedSlot(null);
        setSlots([]);
        setStep(3);
    }

    function selectResource(r) {
        setSelectedResource(r);
        setSelectedDate(null);
        setSelectedSlot(null);
        setSlots([]);
        setStep(3);
    }

    function selectDate(date) {
        setSelectedDate(date);
        setSelectedSlot(null);
        const dateStr = date.toISOString().split('T')[0];
        loadSlots(selectedStaff?.id, selectedResource?.id, dateStr);
    }

    function selectSlot(slot) {
        setSelectedSlot(slot);
        setStep(4);
    }

    // Generate next 14 days
    function getDateRange() {
        const dates = [];
        const today = new Date();
        const maxDays = tenant?.settings?.maxAdvanceDays || 14;
        for (let i = 0; i < maxDays; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + i);
            dates.push(d);
        }
        return dates;
    }

    async function handleBooking(e) {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        try {
            // QUEUE sektörleri için kuyruk API kullan
            if (tenant.sectorType === 'QUEUE') {
                const res = await fetch('/api/queue', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        tenantId: tenant.id,
                        serviceId: selectedService.id,
                        formData: formData,
                    }),
                });
                const data = await res.json();
                if (!res.ok) { setError(data.error || 'İşlem başarısız.'); return; }
                setSuccess(true);
                return;
            }

            // TIME_STAFF ve RESOURCE sektörleri
            const res = await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tenantId: tenant.id,
                    staffId: selectedStaff?.id || null,
                    resourceId: selectedResource?.id || null,
                    serviceId: selectedService.id,
                    startTime: selectedSlot.startTime,
                    formData,
                    notes,
                }),
            });
            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Randevu oluşturulamadı.'); return; }
            setSuccess(true);
        } catch (e) {
            setError('Bağlantı hatası.');
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) return <div className="page-container"><div className="loading-spinner"><div className="spinner"></div></div></div>;
    if (!tenant) return <div className="page-container"><div className="container" style={{ paddingTop: '120px', textAlign: 'center' }}><h2>İşletme bulunamadı</h2></div></div>;

    if (success) {
        return (
            <div className="page-container">
                <div className="container" style={{ paddingTop: '120px', textAlign: 'center' }}>
                    <div className="success-card">
                        <div style={{ fontSize: '64px', marginBottom: '16px' }}>
                            {tenant.sectorType === 'QUEUE' ? '✅' : '🎉'}
                        </div>
                        <h2>{tenant.sectorType === 'QUEUE' ? 'Sıraya Girdiniz!' : 'Randevunuz Oluşturuldu!'}</h2>
                        <p style={{ color: 'var(--text-secondary)', margin: '12px 0' }}>
                            {tenant.sectorType === 'QUEUE'
                                ? `${tenant.name} sırasına başarıyla eklendiniz. İşleminiz tamamlandığında bildirim alacaksınız.`
                                : `${tenant.name} işletmesinde randevunuz başarıyla oluşturuldu.`}
                        </p>
                        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '24px' }}>
                            <button className="btn btn-primary" onClick={() => router.push('/dashboard')}>Randevularım</button>
                            <button className="btn btn-secondary" onClick={() => router.push('/')}>Ana Sayfa</button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const isQueue = tenant.sectorType === 'QUEUE';
    const isResource = tenant.sectorType === 'RESOURCE';

    return (
        <div className="page-container">
            <nav className="navbar">
                <div className="navbar-brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
                    <div className="logo-icon">R</div> RezervET
                </div>
                <div className="navbar-links">
                    <a href={`/${slug}`}>← {tenant.name}</a>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: '100px', paddingBottom: '100px', maxWidth: '720px' }}>
                <h1 style={{ marginBottom: '8px' }}>{tenant.name}</h1>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
                    {isQueue ? 'Sıraya Girin' : isResource ? 'Kaynak Seçin' : 'Randevu Oluşturun'}
                </p>

                {/* Progress Steps */}
                {!isQueue && (
                    <div className="booking-steps">
                        <div className={`step ${step >= 1 ? 'active' : ''}`}>1. Hizmet</div>
                        <div className={`step ${step >= 2 ? 'active' : ''}`}>2. {isResource ? 'Kaynak' : 'Personel'}</div>
                        <div className={`step ${step >= 3 ? 'active' : ''}`}>3. Tarih & Saat</div>
                        <div className={`step ${step >= 4 ? 'active' : ''}`}>4. Onayla</div>
                    </div>
                )}

                {error && <div className="form-error">{error}</div>}

                {/* STEP 1: Hizmet Seçimi (Tüm sektörler) */}
                {step === 1 && (
                    <div className="booking-section">
                        <h3>{isQueue ? 'Hizmet Türünü Seçin' : 'Hizmet Seçin'}</h3>
                        <div className="service-selection">
                            {services.map(svc => (
                                <div key={svc.id} className={`service-option ${selectedService?.id === svc.id ? 'selected' : ''}`} onClick={() => selectService(svc)}>
                                    <div className="service-option-info">
                                        <h4>{svc.name}</h4>
                                        <p>{svc.description}</p>
                                        {svc.durationMinutes > 0 && <span className="duration">⏱ {svc.durationMinutes} dk</span>}
                                    </div>
                                    {svc.price > 0 && <div className="service-price">{svc.price} ₺</div>}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STEP 2a: Personel Seçimi (TIME_STAFF) */}
                {step === 2 && !isQueue && !isResource && (
                    <div className="booking-section">
                        <h3>Personel Seçin</h3>
                        <button className="btn-back" onClick={() => setStep(1)}>← Geri</button>
                        <div className="staff-selection">
                            {staffForService.length === 0 ? (
                                <p className="no-data">Bu hizmet için personel bulunamadı.</p>
                            ) : staffForService.map(s => (
                                <div key={s.id} className={`staff-option ${selectedStaff?.id === s.id ? 'selected' : ''}`} onClick={() => selectStaff(s)}>
                                    <div className="staff-avatar">👤</div>
                                    <span>{s.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STEP 2b: Kaynak Seçimi (RESOURCE) */}
                {step === 2 && isResource && (
                    <div className="booking-section">
                        <h3>{tenant.category === 'hali-saha' ? '⚽ Saha Seçin' : '🖥️ Bilgisayar Seçin'}</h3>
                        <button className="btn-back" onClick={() => setStep(1)}>← Geri</button>
                        <div className="resource-selection">
                            {resources.map(r => (
                                <div key={r.id} className={`resource-option ${selectedResource?.id === r.id ? 'selected' : ''}`} onClick={() => selectResource(r)}>
                                    <div className="resource-icon">{tenant.category === 'hali-saha' ? '⚽' : '🖥️'}</div>
                                    <div>
                                        <h4>{r.name}</h4>
                                        <p>{r.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* STEP 3a: Tarih & Saat Seçimi (TIME_STAFF / RESOURCE) */}
                {step === 3 && !isQueue && (
                    <div className="booking-section">
                        <h3>Tarih ve Saat Seçin</h3>
                        <button className="btn-back" onClick={() => setStep(2)}>← Geri</button>

                        {/* Date Scroller */}
                        <div className="date-scroller">
                            {getDateRange().map((d, i) => {
                                const isSelected = selectedDate && d.toDateString() === selectedDate.toDateString();
                                const isToday = d.toDateString() === new Date().toDateString();
                                return (
                                    <button key={i} className={`date-btn ${isSelected ? 'selected' : ''}`} onClick={() => selectDate(d)}>
                                        <span className="date-day">{DAYS_SHORT[d.getDay()]}</span>
                                        <span className="date-num">{d.getDate()}</span>
                                        <span className="date-month">{MONTHS[d.getMonth()]}</span>
                                        {isToday && <span className="today-dot"></span>}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Time Slots */}
                        {selectedDate && (
                            <div className="slots-container">
                                <h4>Uygun Saatler</h4>
                                {slots.length === 0 ? (
                                    <p className="no-data">Bu tarihte uygun saat bulunamadı.</p>
                                ) : (
                                    <div className="slots-grid">
                                        {slots.map((slot, i) => (
                                            <button key={i} className={`slot-btn ${selectedSlot?.startTime === slot.startTime ? 'selected' : ''}`} onClick={() => selectSlot(slot)}>
                                                {slot.display}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* STEP 3b: Form (QUEUE sektörler) */}
                {step === 3 && isQueue && (
                    <div className="booking-section">
                        <h3>Bilgilerinizi Girin</h3>
                        <button className="btn-back" onClick={() => setStep(1)}>← Geri</button>

                        <form onSubmit={handleBooking}>
                            {formFields.map(field => (
                                <div key={field.id} className="form-group">
                                    <label>{field.label} {field.isRequired && '*'}</label>
                                    {field.type === 'TEXT' && (
                                        <input type="text" className="form-input"
                                            value={formData[field.fieldKey] || ''}
                                            onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))}
                                            required={field.isRequired} />
                                    )}
                                    {field.type === 'TEXTAREA' && (
                                        <textarea className="form-input" rows={3}
                                            value={formData[field.fieldKey] || ''}
                                            onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))}
                                            required={field.isRequired} />
                                    )}
                                    {field.type === 'SELECT' && (
                                        <select className="form-input"
                                            value={formData[field.fieldKey] || ''}
                                            onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))}
                                            required={field.isRequired}>
                                            <option value="">Seçin...</option>
                                            {field.options?.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                                        </select>
                                    )}
                                </div>
                            ))}

                            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
                                {submitting ? 'İşleniyor...' : 'Sıraya Gir'}
                            </button>
                        </form>
                    </div>
                )}

                {/* STEP 4: Onay (TIME_STAFF / RESOURCE) */}
                {step === 4 && !isQueue && (
                    <div className="booking-section">
                        <h3>Randevu Özeti</h3>
                        <button className="btn-back" onClick={() => setStep(3)}>← Geri</button>

                        <div className="summary-card">
                            <div className="summary-row"><span>İşletme:</span><strong>{tenant.name}</strong></div>
                            <div className="summary-row"><span>Hizmet:</span><strong>{selectedService?.name}</strong></div>
                            {selectedStaff && <div className="summary-row"><span>Personel:</span><strong>{selectedStaff.name}</strong></div>}
                            {selectedResource && <div className="summary-row"><span>{tenant.category === 'hali-saha' ? 'Saha' : 'Bilgisayar'}:</span><strong>{selectedResource.name}</strong></div>}
                            <div className="summary-row"><span>Tarih:</span><strong>{selectedDate?.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</strong></div>
                            <div className="summary-row"><span>Saat:</span><strong>{selectedSlot?.display}</strong></div>
                            {selectedService?.price > 0 && <div className="summary-row"><span>Ücret:</span><strong>{selectedService.price} ₺</strong></div>}
                        </div>

                        {/* Custom Form Fields */}
                        {formFields.length > 0 && (
                            <div style={{ marginTop: '16px' }}>
                                {formFields.map(field => (
                                    <div key={field.id} className="form-group">
                                        <label>{field.label}</label>
                                        {field.type === 'TEXT' && (
                                            <input type="text" className="form-input"
                                                value={formData[field.fieldKey] || ''}
                                                onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))}
                                                required={field.isRequired} />
                                        )}
                                        {field.type === 'TEXTAREA' && (
                                            <textarea className="form-input" rows={2}
                                                value={formData[field.fieldKey] || ''}
                                                onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))} />
                                        )}
                                        {field.type === 'SELECT' && (
                                            <select className="form-input"
                                                value={formData[field.fieldKey] || ''}
                                                onChange={e => setFormData(prev => ({ ...prev, [field.fieldKey]: e.target.value }))}>
                                                <option value="">Seçin...</option>
                                                {field.options?.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                                            </select>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="form-group">
                            <label>Ek Notlar</label>
                            <textarea className="form-input" rows={2} placeholder="Varsa eklemek istediğiniz notlar..." value={notes} onChange={e => setNotes(e.target.value)} />
                        </div>

                        <button className="btn btn-primary btn-block btn-lg" onClick={handleBooking} disabled={submitting}>
                            {submitting ? 'Oluşturuluyor...' : 'Randevuyu Onayla'}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
