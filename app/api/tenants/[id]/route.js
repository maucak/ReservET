import { getTenantStats, findServicesByTenant, createService, updateService, deleteService, updateTenantTheme, getTenantTheme, findResourcesByTenant, getWorkingHours, upsertWorkingHour } from '@/lib/db';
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

    if (action === 'working-hours') {
        const hours = getWorkingHours(id);
        return NextResponse.json({ workingHours: hours });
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

    if (action === 'working-hours') {
        const body = await request.json();
        const { dayOfWeek, openTime, closeTime, isClosed } = body;
        if (dayOfWeek === undefined) return NextResponse.json({ error: 'dayOfWeek gerekli.' }, { status: 400 });
        const hour = upsertWorkingHour(id, dayOfWeek, { openTime, closeTime, isClosed });
        return NextResponse.json({ workingHour: hour });
    }

    return NextResponse.json({ error: 'Geçersiz istek.' }, { status: 400 });
}
