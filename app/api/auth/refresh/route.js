import { refreshAccessToken } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request) {
    try {
        const cookieHeader = request.headers.get('cookie') || '';
        const cookies = Object.fromEntries(
            cookieHeader.split(';').map(c => {
                const [k, ...v] = c.trim().split('=');
                return [k, v.join('=')];
            })
        );
        const refreshToken = cookies['refresh-token'] || (await request.json().catch(() => ({}))).refreshToken;

        if (!refreshToken) {
            return NextResponse.json({ error: 'Refresh token bulunamadı.' }, { status: 401 });
        }

        const result = await refreshAccessToken(refreshToken);
        if (result.error) {
            const response = NextResponse.json({ error: result.error }, { status: 401 });
            response.cookies.set('auth-token', '', { maxAge: 0, path: '/' });
            response.cookies.set('refresh-token', '', { maxAge: 0, path: '/' });
            return response;
        }

        const response = NextResponse.json({
            user: {
                id: result.user.id,
                email: result.user.email,
                name: result.user.name,
                role: result.user.role,
                activeTenantId: result.user.activeTenantId,
            },
            token: result.token,
        });

        response.cookies.set('auth-token', result.token, {
            httpOnly: true, secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax', maxAge: 60 * 60 * 24 * 7, path: '/',
        });
        response.cookies.set('refresh-token', result.refreshToken, {
            httpOnly: true, secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax', maxAge: 60 * 60 * 24 * 30, path: '/',
        });

        return response;
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
