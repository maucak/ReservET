'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const SECTORS = [
    { key: 'berber', label: 'Berber', icon: '💇', sectorType: 'TIME_STAFF' },
    { key: 'oto-sanayi', label: 'Oto Sanayi', icon: '🔧', sectorType: 'QUEUE' },
    { key: 'oto-yikama', label: 'Oto Yıkama', icon: '🚿', sectorType: 'QUEUE' },
    { key: 'terzi', label: 'Terzi', icon: '🧵', sectorType: 'TIME_STAFF' },
    { key: 'hali-saha', label: 'Halı Saha', icon: '⚽', sectorType: 'RESOURCE' },
    { key: 'internet-kafe', label: 'İnternet Kafe', icon: '🖥️', sectorType: 'RESOURCE' },
];

export default function RegisterPage() {
    const [role, setRole] = useState('CUSTOMER');
    const [formData, setFormData] = useState({
        name: '', email: '', phone: '', password: '', confirmPassword: '',
        businessName: '', category: '', address: '', city: '', district: '', taxNumber: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [pendingMessage, setPendingMessage] = useState(false);
    const router = useRouter();

    function handleChange(e) {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');

        if (formData.password !== formData.confirmPassword) { setError('Şifreler eşleşmiyor.'); return; }
        if (formData.password.length < 6) { setError('Şifre en az 6 karakter olmalıdır.'); return; }
        if (role === 'OWNER' && (!formData.businessName || !formData.category || !formData.taxNumber)) {
            setError('İşletme adı, sektör ve vergi numarası zorunludur.'); return;
        }
        if (role === 'OWNER' && formData.taxNumber.length < 10) {
            setError('Vergi numarası en az 10 haneli olmalıdır.'); return;
        }

        setLoading(true);
        try {
            const sector = SECTORS.find(s => s.key === formData.category);
            const payload = {
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                password: formData.password,
                role,
            };

            if (role === 'OWNER') {
                payload.businessData = {
                    name: formData.businessName,
                    category: formData.category,
                    sectorType: sector?.sectorType || 'TIME_STAFF',
                    address: formData.address,
                    city: formData.city,
                    district: formData.district,
                    taxNumber: formData.taxNumber,
                };
            }

            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Kayıt başarısız.'); return; }

            if (data.user.role === 'OWNER') {
                setPendingMessage(true);
            } else {
                router.push('/dashboard');
            }
        } catch (e) {
            setError('Bağlantı hatası.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card" style={{ maxWidth: '480px' }}>
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <div style={{ fontSize: '32px', marginBottom: '8px', fontWeight: '800', color: 'var(--accent)' }}>R</div>
                    <h1>RezervET Kayıt</h1>
                    <p className="subtitle">Hemen ücretsiz hesabınızı oluşturun</p>
                </div>

                {/* Başvuru Bekleniyor Mesajı */}
                {pendingMessage && (
                    <div style={{
                        background: 'rgba(253,203,110,0.15)',
                        border: '1px solid rgba(253,203,110,0.4)',
                        borderRadius: '12px',
                        padding: '20px',
                        marginBottom: '20px',
                        textAlign: 'center',
                    }}>
                        <div style={{ fontSize: '40px', marginBottom: '12px' }}>⏳</div>
                        <h3 style={{ color: '#FDCB6E', marginBottom: '8px' }}>Başvurunuz Alındı!</h3>
                        <p style={{ color: '#B2BEC3', fontSize: '14px', lineHeight: '1.6' }}>
                            İşletmeniz admin onayı bekliyor. Onaylandıktan sonra panele giriş yapabilirsiniz.
                        </p>
                        <a href="/" style={{ color: 'var(--accent)', display: 'inline-block', marginTop: '12px' }}>← Ana Sayfaya Dön</a>
                    </div>
                )}

                {/* Rol Seçici */}
                <div className="role-selector">
                    <button
                        type="button"
                        className={`role-btn ${role === 'CUSTOMER' ? 'active' : ''}`}
                        onClick={() => setRole('CUSTOMER')}
                    >
                        Müşteri
                    </button>
                    <button
                        type="button"
                        className={`role-btn ${role === 'OWNER' ? 'active' : ''}`}
                        onClick={() => setRole('OWNER')}
                    >
                        İşletme Sahibi
                    </button>
                </div>

                {error && <div className="form-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Ad Soyad</label>
                        <input type="text" name="name" className="form-input" placeholder="Ad Soyad" value={formData.name} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label>E-posta</label>
                        <input type="email" name="email" className="form-input" placeholder="ornek@email.com" value={formData.email} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label>Telefon</label>
                        <input type="tel" name="phone" className="form-input" placeholder="+90 5XX XXX XX XX" value={formData.phone} onChange={handleChange} />
                    </div>

                    {/* İşletme Alanları */}
                    {role === 'OWNER' && (
                        <div className="business-fields">
                            <div className="form-group">
                                <label>İşletme Adı</label>
                                <input type="text" name="businessName" className="form-input" placeholder="Örn: Elite Berber" value={formData.businessName} onChange={handleChange} required />
                            </div>
                            <div className="form-group">
                                <label>Sektör</label>
                                <select name="category" className="form-input" value={formData.category} onChange={handleChange} required>
                                    <option value="">Sektör Seçin</option>
                                    {SECTORS.map(s => (
                                        <option key={s.key} value={s.key}>{s.icon} {s.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Şehir <span style={{ color: '#D63031' }}>*</span></label>
                                    <input type="text" name="city" className="form-input" placeholder="İstanbul" value={formData.city} onChange={handleChange} required />
                                </div>
                                <div className="form-group">
                                    <label>İlçe</label>
                                    <input type="text" name="district" className="form-input" placeholder="Kadıköy" value={formData.district} onChange={handleChange} />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Adres</label>
                                <input type="text" name="address" className="form-input" placeholder="Cadde, sokak, bina no..." value={formData.address} onChange={handleChange} />
                            </div>
                            <div className="form-group">
                                <label>Vergi Numarası <span style={{ color: '#D63031' }}>*</span></label>
                                <input type="text" name="taxNumber" className="form-input" placeholder="10 haneli vergi numarası" value={formData.taxNumber} onChange={handleChange} maxLength={11} required />
                            </div>
                        </div>
                    )}

                    <div className="form-group">
                        <label>Şifre</label>
                        <input type="password" name="password" className="form-input" placeholder="En az 6 karakter" value={formData.password} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label>Şifre Tekrar</label>
                        <input type="password" name="confirmPassword" className="form-input" placeholder="Şifrenizi tekrar girin" value={formData.confirmPassword} onChange={handleChange} required />
                    </div>

                    <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
                        {loading ? 'Kayıt yapılıyor...' : 'Kayıt Ol'}
                    </button>
                </form>

                <div className="auth-link">
                    Zaten hesabınız var mı? <a href="/login">Giriş Yapın</a>
                </div>
            </div>
        </div>
    );
}
