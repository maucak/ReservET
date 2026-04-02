import { findTenants, findTenantBySlug, getTenantTheme, findServicesByTenant, getWorkingHours, findStaffByTenant, findResourcesByTenant, getAverageRating, getSectors } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const slug = searchParams.get('slug');
    const action = searchParams.get('action');

    if (action === 'sectors') {
        const sectors = getSectors();
        return NextResponse.json({ sectors });
    }

    if (slug) {
        const tenant = findTenantBySlug(slug);
        if (!tenant) return NextResponse.json({ error: 'İşletme bulunamadı.' }, { status: 404 });
        const theme = getTenantTheme(tenant.id);
        const services = findServicesByTenant(tenant.id);
        const workingHours = getWorkingHours(tenant.id);
        const staff = findStaffByTenant(tenant.id);
        const resources = findResourcesByTenant(tenant.id);
        const rating = getAverageRating(tenant.id);
        return NextResponse.json({
            tenant, theme, services, workingHours,
            staff: staff.map(s => ({ id: s.id, name: s.name, phone: s.phone })),
            resources, rating,
        });
    }

    const filter = { isActive: true };
    if (category) filter.category = category;
    const tenants = findTenants(filter);

    const result = tenants.map(t => ({
        ...t,
        theme: getTenantTheme(t.id),
        serviceCount: findServicesByTenant(t.id).length,
        rating: getAverageRating(t.id),
    }));

    return NextResponse.json({ tenants: result });
}
