import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const user = await getSessionUser(request);
    if (!user) {
        return NextResponse.json({ error: 'Oturum bulunamadı.' }, { status: 401 });
    }
    return NextResponse.json({
        user: { id: user.id, email: user.email, name: user.name, phone: user.phone, role: user.role, activeTenantId: user.activeTenantId },
    });
}
