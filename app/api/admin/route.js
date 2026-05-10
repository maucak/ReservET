import { getAllTenants, updateTenant, getAdminStats } from '@/lib/db';
import { NextResponse } from 'next/server';

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

function checkAdminToken(request) {
    const cookie = request.cookies.get('admin-token');
    if (!cookie) return false;
    try {
        const payload = JSON.parse(atob(cookie.value));
        return payload.role === 'ADMIN';
    } catch {
        return false;
    }
}

// POST — Admin giriş
export async function POST(request) {
    try {
        const { username, password } = await request.json();
        if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
            return NextResponse.json({ error: 'Kullanıcı adı veya şifre hatalı.' }, { status: 401 });
        }
        const token = btoa(JSON.stringify({ role: 'ADMIN', username, ts: Date.now() }));
        const response = NextResponse.json({ success: true, token });
        response.cookies.set('admin-token', token, {
            path: '/',
            maxAge: 60 * 60 * 24,
            httpOnly: false,
        });
        return response;
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

// GET — Tüm işletmeleri listele + platform istatistikleri
export async function GET(request) {
    if (!checkAdminToken(request)) {
        return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const tenants = getAllTenants(status || null);
    const stats = {
        total: getAllTenants().length,
        pending: getAllTenants('PENDING').length,
        approved: getAllTenants('APPROVED').length,
        rejected: getAllTenants('REJECTED').length,
    };
    const adminStats = getAdminStats();
    return NextResponse.json({ tenants, stats, adminStats });
}

// PUT — İşletme onay/red durumunu güncelle
export async function PUT(request) {
    if (!checkAdminToken(request)) {
        return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }
    try {
        const { tenantId, approvalStatus } = await request.json();
        if (!tenantId || !['APPROVED', 'REJECTED', 'PENDING'].includes(approvalStatus)) {
            return NextResponse.json({ error: 'Geçersiz parametreler.' }, { status: 400 });
        }
        const updated = updateTenant(tenantId, { approvalStatus, isActive: approvalStatus === 'APPROVED' });
        if (!updated) {
            return NextResponse.json({ error: 'İşletme bulunamadı.' }, { status: 404 });
        }
        return NextResponse.json({ success: true, tenant: updated });
    } catch {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

// DELETE — Admin çıkış
export async function DELETE() {
    const response = NextResponse.json({ success: true });
    response.cookies.set('admin-token', '', { path: '/', maxAge: 0 });
    return response;
}
