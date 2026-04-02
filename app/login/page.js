'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const [loginMode, setLoginMode] = useState('user'); // 'user' or 'admin'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    async function handleUserLogin(e) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Giriş başarısız.'); return; }

            if (data.user.role === 'OWNER' || data.user.role === 'SUPER_ADMIN') {
                router.push('/admin');
            } else {
                router.push('/dashboard');
            }
        } catch (e) {
            setError('Bağlantı hatası.');
        } finally {
            setLoading(false);
        }
    }

    async function handleAdminLogin(e) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/super-admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password: adminPassword }),
            });

            const data = await res.json();
            if (!res.ok) { setError(data.error || 'Giriş başarısız.'); return; }

            router.push('/super-admin/panel');
        } catch (e) {
            setError('Bağlantı hatası.');
        } finally {
            setLoading(false);
        }
    }

    function switchMode(mode) {
        setLoginMode(mode);
        setError('');
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                    <div style={{ fontSize: '32px', marginBottom: '8px', fontWeight: '800', color: 'var(--accent)' }}>R</div>
                    <h1>Giriş Yap</h1>
                    <p className="subtitle">RezervET hesabınıza giriş yapın</p>
                </div>

                {/* Login Mode Tabs */}
                <div className="role-selector" style={{ marginBottom: '20px' }}>
                    <button
                        type="button"
                        className={`role-btn ${loginMode === 'user' ? 'active' : ''}`}
                        onClick={() => switchMode('user')}
                    >
                        👤 Kullanıcı / İşletme
                    </button>
                    <button
                        type="button"
                        className={`role-btn ${loginMode === 'admin' ? 'active' : ''}`}
                        onClick={() => switchMode('admin')}
                    >
                        🛡️ Admin
                    </button>
                </div>

                {error && <div className="form-error">{error}</div>}

                {/* User / Business Login */}
                {loginMode === 'user' && (
                    <>
                        <form onSubmit={handleUserLogin}>
                            <div className="form-group">
                                <label>E-posta</label>
                                <input type="email" className="form-input" placeholder="ornek@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label>Şifre</label>
                                <input type="password" className="form-input" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
                            </div>
                            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
                                {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                            </button>
                        </form>

                        <div className="form-divider">veya</div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <button className="btn btn-secondary btn-block" onClick={() => { setEmail('sahip@eliteberber.com'); setPassword('demo123'); }}>
                                Berber Demo (İşletme)
                            </button>
                            <button className="btn btn-secondary btn-block" onClick={() => { setEmail('sahip@guvenoto.com'); setPassword('demo123'); }}>
                                Oto Sanayi Demo (İşletme)
                            </button>
                            <button className="btn btn-secondary btn-block" onClick={() => { setEmail('sahip@yildizsaha.com'); setPassword('demo123'); }}>
                                Halı Saha Demo (İşletme)
                            </button>
                            <button className="btn btn-secondary btn-block" onClick={() => { setEmail('musteri@test.com'); setPassword('demo123'); }}>
                                Müşteri Demosu
                            </button>
                        </div>
                    </>
                )}

                {/* Admin Login */}
                {loginMode === 'admin' && (
                    <form onSubmit={handleAdminLogin}>
                        <div className="form-group">
                            <label>Kullanıcı Adı</label>
                            <input type="text" className="form-input" placeholder="Admin kullanıcı adı" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
                        </div>
                        <div className="form-group">
                            <label>Şifre</label>
                            <input type="password" className="form-input" placeholder="••••••••" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} required />
                        </div>
                        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
                            {loading ? 'Giriş yapılıyor...' : '🛡️ Admin Girişi'}
                        </button>
                    </form>
                )}

                <div className="auth-link">
                    Hesabınız yok mu? <a href="/register">Kayıt Olun</a>
                </div>
            </div>
        </div>
    );
}
