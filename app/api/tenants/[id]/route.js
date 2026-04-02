import { getTenantStats, findServicesByTenant, createService, updateService, deleteService, updateTenantTheme, getTenantTheme, findResourcesByTenant } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'stats') {
        const stats = getTenantStats(id);
        return NextResponse.json({ stats });
    }

    if (action === 'services') {
        const services = findServicesByTenant(id);
        return NextResponse.json({ services });
    }

    if (action === 'theme') {
        const theme = getTenantTheme(id);
        return NextResponse.json({ theme });
    }

    if (action === 'resources') {
        const resources = findResourcesByTenant(id);
        return NextResponse.json({ resources });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
}

export async function POST(request, { params }) {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'services') {
        const body = await request.json();
        const service = createService({ tenantId: id, ...body });
        return NextResponse.json({ service }, { status: 201 });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
}

export async function PUT(request, { params }) {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'theme') {
        const body = await request.json();
        const theme = updateTenantTheme(id, body);
        return NextResponse.json({ theme });
    }

    if (action === 'service') {
        const body = await request.json();
        const { serviceId, ...data } = body;
        const service = updateService(serviceId, data);
        return NextResponse.json({ service });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
}
