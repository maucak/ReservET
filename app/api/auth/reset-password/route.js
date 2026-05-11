import { resetPassword } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const { token, password } = await request.json();

        if (!token || !password) {
            return NextResponse.json({ error: 'Token ve yeni şifre gereklidir.' }, { status: 400 });
        }
        if (password.length < 6) {
            return NextResponse.json({ error: 'Şifre en az 6 karakter olmalıdır.' }, { status: 400 });
        }

        const result = await resetPassword(token, password);
        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: 400 });
        }

        const response = NextResponse.json({ success: true, message: 'Şifreniz başarıyla güncellendi.' });
        // Mevcut oturumları sonlandır
        response.cookies.set('auth-token', '', { maxAge: 0, path: '/' });
        response.cookies.set('refresh-token', '', { maxAge: 0, path: '/' });
        return response;
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
