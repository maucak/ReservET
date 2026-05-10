import { loginUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function POST(request) {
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
            secure: false,
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });

        return response;
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
