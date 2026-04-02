import { getAllTenants, updateTenant, findUserByEmail, getAdminStats } from '@/lib/db';
import { NextResponse } from 'next/server';

// Sabit süper admin credentials
const SUPER_ADMIN_USERNAME = 'admin';
const SUPER_ADMIN_PASSWORD = 'admin123';

// POST — Süper admin giriş
export async function POST(request) {
    try {
        const { username, password } = await request.json();
        
        if (username !== SUPER_ADMIN_USERNAME || password !== SUPER_ADMIN_PASSWORD) {
            return NextResponse.json({ error: 'Kullanıcı adı veya şifre hatalı.' }, { status: 401 });
        }

        // Basit bir token oluştur
        const token = btoa(JSON.stringify({ role: 'SUPER_ADMIN', username, ts: Date.now() }));
        
        const response = NextResponse.json({ success: true, token });
        response.cookies.set('super-admin-token', token, {
            path: '/',
            maxAge: 60 * 60 * 24, // 1 gün
            httpOnly: false,
        });
        
        return response;
    } catch (e) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

// GET — Tüm tenant'ları listele
export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // PENDING, APPROVED, REJECTED

    // Token kontrolü
    const cookie = request.cookies.get('super-admin-token');
    if (!cookie) {
        return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }
    try {
        const payload = JSON.parse(atob(cookie.value));
        if (payload.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
        }
    } catch {
        return NextResponse.json({ error: 'Geçersiz token.' }, { status: 401 });
    }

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

// PUT — Tenant onay/red durumunu güncelle
export async function PUT(request) {
    // Token kontrolü
    const cookie = request.cookies.get('super-admin-token');
    if (!cookie) {
        return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
    }
    try {
        const payload = JSON.parse(atob(cookie.value));
        if (payload.role !== 'SUPER_ADMIN') {
            return NextResponse.json({ error: 'Yetkisiz erişim.' }, { status: 401 });
        }
    } catch {
        return NextResponse.json({ error: 'Geçersiz token.' }, { status: 401 });
    }

    try {
        const { tenantId, approvalStatus } = await request.json();
        
        if (!tenantId || !['APPROVED', 'REJECTED'].includes(approvalStatus)) {
            return NextResponse.json({ error: 'Geçersiz parametreler.' }, { status: 400 });
        }

        const updated = updateTenant(tenantId, { approvalStatus });
        if (!updated) {
            return NextResponse.json({ error: 'İşletme bulunamadı.' }, { status: 404 });
        }

        return NextResponse.json({ success: true, tenant: updated });
    } catch (e) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
