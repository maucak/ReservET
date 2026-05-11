import { createPasswordResetToken } from '@/lib/auth';
import { sendPasswordResetEmail } from '@/lib/email';
import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const { email } = await request.json();
        if (!email) {
            return NextResponse.json({ error: 'E-posta adresi gereklidir.' }, { status: 400 });
        }

        const result = await createPasswordResetToken(email);

        // Güvenlik için: kullanıcı bulunamasa bile başarılı mesaj dön
        if (result.error && result.error.includes('bulunamadı')) {
            return NextResponse.json({ success: true, message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' });
        }
        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: 500 });
        }

        // E-posta gönder
        await sendPasswordResetEmail({
            userEmail: email,
            userName: result.user.name,
            resetToken: result.token,
        }).catch(err => console.error('[Email] Şifre sıfırlama e-postası gönderilemedi:', err));

        return NextResponse.json({
            success: true,
            message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
            // Sadece geliştirme modunda token'ı dön
            ...(process.env.NODE_ENV === 'development' && { devToken: result.token }),
        });
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
