'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleLogin(e) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ identifier, password }),
            });

            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Giriş başarısız.'); return; }

            if (data.user.role === 'OWNER') {
                router.push('/isletme');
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
            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <a href="/" className="auth-logo-link">
                        <div className="auth-logo-icon">R</div>
                    </a>
                    <h1 className="auth-title">Giriş Yap</h1>
                    <p className="subtitle">RezervET hesabınıza giriş yapın</p>
                </div>

                {error && <div className="form-error">{error}</div>}

                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>E-posta veya Telefon</label>
                        <input
                            id="login-identifier"
                            type="text"
                            className="form-input"
                            placeholder="ornek@email.com veya 05xxxxxxxxx"
                            value={identifier}
                            onChange={e => setIdentifier(e.target.value)}
                            required
                            autoFocus
                            autoComplete="username"
                        />
                    </div>
                    <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <label style={{ margin: 0 }}>Şifre</label>
                            <a href="/auth/forgot-password" style={{ fontSize: '12px', color: '#A29BFE' }}>Şifremi unuttum</a>
                        </div>
                        <input
                            id="login-password"
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <button
                        id="login-submit"
                        type="submit"
                        className="btn btn-primary btn-block btn-lg"
                        disabled={loading}
                        style={{ marginTop: '4px' }}
                    >
                        {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                    </button>
                </form>

                <div className="form-divider">veya hızlı giriş</div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    <button className="btn btn-secondary btn-block demo-btn" onClick={() => { setIdentifier('sahip@eliteberber.com'); setPassword('demo123'); }}>
                        💇 Berber Demo (İşletme)
                    </button>
                    <button className="btn btn-secondary btn-block demo-btn" onClick={() => { setIdentifier('sahip@guvenoto.com'); setPassword('demo123'); }}>
                        🔧 Oto Sanayi Demo (İşletme)
                    </button>
                    <button className="btn btn-secondary btn-block demo-btn" onClick={() => { setIdentifier('sahip@yildizsaha.com'); setPassword('demo123'); }}>
                        ⚽ Halı Saha Demo (İşletme)
                    </button>
                    <button className="btn btn-secondary btn-block demo-btn" onClick={() => { setIdentifier('musteri@test.com'); setPassword('demo123'); }}>
                        👤 Müşteri Demosu
                    </button>
                </div>

                <div className="auth-link">
                    Hesabınız yok mu? <a href="/register">Kayıt Olun</a>
                </div>
                <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', textAlign: 'center' }}>
                    <a href="/admin" style={{ color: '#B2BEC3', fontSize: '13px' }}>
                        🔐 Admin Girişi
                    </a>
                </div>
            </div>
        </div>
    );
}
