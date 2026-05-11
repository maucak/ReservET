import { loginUser } from '@/lib/auth';
import { authRateLimit } from '@/lib/rate-limit';
import { NextResponse } from 'next/server';

export async function POST(request) {
    const rl = authRateLimit(request);
    if (!rl.success) {
        return NextResponse.json({ error: 'Çok fazla giriş denemesi. Lütfen 15 dakika sonra tekrar deneyin.' }, {
            status: 429,
            headers: { 'Retry-After': Math.ceil((rl.resetAt - Date.now()) / 1000).toString() },
        });
    }

    try {
        const body = await request.json();
        const { identifier, email, password } = body;
        const query = identifier || email || '';

        if (!query || !password) {
            return NextResponse.json({ error: 'E-posta/telefon ve şifre gereklidir.' }, { status: 400 });
        }

        const result = await loginUser({ identifier: query, password });

        if (result.error) {
            return NextResponse.json({ error: result.error }, { status: 401 });
        }

        const response = NextResponse.json({
            user: { id: result.user.id, email: result.user.email, name: result.user.name, role: result.user.role, activeTenantId: result.user.activeTenantId },
            token: result.token,
        });

        response.cookies.set('auth-token', result.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });

        if (result.refreshToken) {
            response.cookies.set('refresh-token', result.refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 60 * 60 * 24 * 30,
                path: '/',
            });
        }

        return response;
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
