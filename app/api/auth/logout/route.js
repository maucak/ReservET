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
        const refreshToken = cookies['refresh-token'];

        if (refreshToken) {
            try {
                const { default: prisma } = await import('@/lib/prisma.js');
                await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
            } catch { /* in-memory mode */ }
        }

        const response = NextResponse.json({ success: true });
        response.cookies.set('auth-token', '', { maxAge: 0, path: '/' });
        response.cookies.set('refresh-token', '', { maxAge: 0, path: '/' });
        return response;
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
