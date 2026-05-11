'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function ResetPasswordForm() {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [status, setStatus] = useState('idle'); // idle | loading | success | error
    const [message, setMessage] = useState('');
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get('token');

    useEffect(() => {
        if (!token) {
            setStatus('error');
            setMessage('Geçersiz şifre sıfırlama bağlantısı.');
        }
    }, [token]);

    async function handleSubmit(e) {
        e.preventDefault();
        if (password !== confirm) { setMessage('Şifreler eşleşmiyor.'); return; }
        if (password.length < 6) { setMessage('Şifre en az 6 karakter olmalıdır.'); return; }

        setStatus('loading');
        setMessage('');
        try {
            const res = await fetch('/api/auth/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password }),
            });
            const data = await res.json();
            if (!res.ok) {
                setStatus('error');
                setMessage(data.error || 'Şifre sıfırlama başarısız.');
            } else {
                setStatus('success');
                setTimeout(() => router.push('/login'), 2500);
            }
        } catch {
            setStatus('error');
            setMessage('Bağlantı hatası.');
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <a href="/" className="auth-logo-link">
                        <div className="auth-logo-icon">R</div>
                    </a>
                    <h1 className="auth-title">Şifre Sıfırla</h1>
                    <p className="subtitle">Yeni şifrenizi belirleyin</p>
                </div>

                {status === 'success' ? (
                    <div style={{ textAlign: 'center', padding: '24px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>✅</div>
                        <h3 style={{ color: '#00B894', marginBottom: '8px' }}>Şifreniz Güncellendi!</h3>
                        <p style={{ color: '#B2BEC3' }}>Giriş sayfasına yönlendiriliyorsunuz...</p>
                    </div>
                ) : (
                    <>
                        {message && (
                            <div className={status === 'error' ? 'form-error' : ''} style={{ marginBottom: '16px', color: status === 'error' ? '#D63031' : '#00B894' }}>
                                {message}
                            </div>
                        )}
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>Yeni Şifre</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    placeholder="En az 6 karakter"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                    disabled={!token || status === 'loading'}
                                />
                            </div>
                            <div className="form-group">
                                <label>Şifre Tekrar</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    placeholder="Şifrenizi tekrar girin"
                                    value={confirm}
                                    onChange={e => setConfirm(e.target.value)}
                                    required
                                    disabled={!token || status === 'loading'}
                                />
                            </div>
                            <button
                                type="submit"
                                className="btn btn-primary btn-block btn-lg"
                                disabled={!token || status === 'loading'}
                                style={{ marginTop: '4px' }}
                            >
                                {status === 'loading' ? 'Güncelleniyor...' : 'Şifremi Güncelle'}
                            </button>
                        </form>
                        <div className="auth-link">
                            <a href="/login">← Giriş sayfasına dön</a>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<div className="page-container"><div className="loading-spinner"><div className="spinner"></div></div></div>}>
            <ResetPasswordForm />
        </Suspense>
    );
}
