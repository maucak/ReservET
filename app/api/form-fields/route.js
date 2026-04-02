import { getFormFields, createFormField, updateFormField, deleteFormField } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    if (!tenantId) return NextResponse.json({ error: 'tenantId gerekli.' }, { status: 400 });
    const fields = getFormFields(tenantId);
    return NextResponse.json({ fields });
}

export async function POST(request) {
    try {
        const body = await request.json();
        const { tenantId, fieldKey, label, type, options, isRequired, sortOrder } = body;
        if (!tenantId || !fieldKey || !label || !type) {
            return NextResponse.json({ error: 'Zorunlu alanlar eksik.' }, { status: 400 });
        }
        const field = createFormField({ tenantId, fieldKey, label, type, options: options || null, isRequired: isRequired || false, sortOrder: sortOrder || 0 });
        return NextResponse.json({ field }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        const body = await request.json();
        const { id, ...data } = body;
        const field = updateFormField(id, data);
        if (!field) return NextResponse.json({ error: 'Alan bulunamadı.' }, { status: 404 });
        return NextResponse.json({ field });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function DELETE(request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const result = deleteFormField(id);
    if (!result) return NextResponse.json({ error: 'Alan bulunamadı.' }, { status: 404 });
    return NextResponse.json({ message: 'Alan silindi.' });
}
