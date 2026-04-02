import { findNotificationsByUser, markNotificationRead, getUnreadNotificationCount } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const user = await getSessionUser(request);
    if (!user) return NextResponse.json({ error: 'Giriş yapmalısınız.' }, { status: 401 });

    const notifications = findNotificationsByUser(user.id);
    const unreadCount = getUnreadNotificationCount(user.id);

    return NextResponse.json({ notifications, unreadCount });
}

export async function PUT(request) {
    try {
        const user = await getSessionUser(request);
        if (!user) return NextResponse.json({ error: 'Giriş yapmalısınız.' }, { status: 401 });

        const body = await request.json();
        const { id } = body;

        if (id === 'all') {
            const notifications = findNotificationsByUser(user.id);
            notifications.forEach(n => markNotificationRead(n.id));
            return NextResponse.json({ message: 'Tüm bildirimler okundu.' });
        }

        const notification = markNotificationRead(id);
        if (!notification) return NextResponse.json({ error: 'Bildirim bulunamadı.' }, { status: 404 });
        return NextResponse.json({ notification });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
