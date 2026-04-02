import { findResourcesByTenant, findResourceById, createResource, updateResource, deleteResource, getResourceSlots } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const action = searchParams.get('action');
    const resourceId = searchParams.get('resourceId');
    const serviceId = searchParams.get('serviceId');
    const date = searchParams.get('date');

    if (!tenantId) return NextResponse.json({ error: 'tenantId gerekli.' }, { status: 400 });

    if (action === 'slots' && resourceId && serviceId && date) {
        const slots = getResourceSlots(tenantId, resourceId, serviceId, date);
        return NextResponse.json({ slots });
    }

    const resources = findResourcesByTenant(tenantId);
    return NextResponse.json({ resources });
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { tenantId, name, type, description, capacity } = body;
        if (!tenantId || !name) return NextResponse.json({ error: 'Zorunlu alanlar eksik.' }, { status: 400 });
        const resource = createResource({ tenantId, name, type: type || 'genel', description: description || '', capacity: capacity || 1 });
        return NextResponse.json({ resource }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        const body = await request.json();
        const { id, ...data } = body;
        const resource = updateResource(id, data);
        if (!resource) return NextResponse.json({ error: 'Kaynak bulunamadı.' }, { status: 404 });
        return NextResponse.json({ resource });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function DELETE(request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const result = deleteResource(id);
    if (!result) return NextResponse.json({ error: 'Kaynak bulunamadı.' }, { status: 404 });
    return NextResponse.json({ message: 'Kaynak silindi.' });
}
