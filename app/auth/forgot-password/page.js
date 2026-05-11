'use client';
import { useState } from 'react';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle | loading | sent
    const [error, setError] = useState('');

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setStatus('loading');
        try {
            const res = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Bir hata oluştu.');
                setStatus('idle');
            } else {
                setStatus('sent');
                // Geliştirme modunda token'ı göster
                if (data.devToken) {
                    console.log('[DEV] Şifre sıfırlama token:', data.devToken);
                    console.log('[DEV] Reset URL:', `/auth/reset-password?token=${data.devToken}`);
                }
            }
        } catch {
            setError('Bağlantı hatası.');
            setStatus('idle');
        }
    }

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                    <a href="/" className="auth-logo-link">
                        <div className="auth-logo-icon">R</div>
                    </a>
                    <h1 className="auth-title">Şifremi Unuttum</h1>
                    <p className="subtitle">E-posta adresinizi girin, şifre sıfırlama bağlantısı gönderelim</p>
                </div>

                {status === 'sent' ? (
                    <div style={{ textAlign: 'center', padding: '24px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📧</div>
                        <h3 style={{ color: '#00B894', marginBottom: '8px' }}>E-posta Gönderildi!</h3>
                        <p style={{ color: '#B2BEC3', marginBottom: '20px' }}>
                            {email} adresine şifre sıfırlama bağlantısı gönderdik.
                            Gelen kutunuzu kontrol edin.
                        </p>
                        <a href="/login" className="btn btn-secondary btn-block">
                            ← Giriş Sayfasına Dön
                        </a>
                    </div>
                ) : (
                    <>
                        {error && <div className="form-error">{error}</div>}
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label>E-posta Adresi</label>
                                <input
                                    type="email"
                                    className="form-input"
                                    placeholder="ornek@email.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>
                            <button
                                type="submit"
                                className="btn btn-primary btn-block btn-lg"
                                disabled={status === 'loading'}
                                style={{ marginTop: '4px' }}
                            >
                                {status === 'loading' ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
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
