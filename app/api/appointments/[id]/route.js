import { updateAppointment, findAppointmentById } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function PUT(request, { params }) {
    try {
        const { id } = await params;
        const body = await request.json();
        const appointment = updateAppointment(id, body);
        if (!appointment) {
            return NextResponse.json({ error: 'Randevu bulunamadı.' }, { status: 404 });
        }
        return NextResponse.json({ appointment });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function DELETE(request, { params }) {
    try {
        const { id } = await params;
        const appointment = updateAppointment(id, { status: 'CANCELLED' });
        if (!appointment) {
            return NextResponse.json({ error: 'Randevu bulunamadı.' }, { status: 404 });
        }
        return NextResponse.json({ message: 'Randevu iptal edildi.' });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
