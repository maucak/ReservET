import { getAvailableSlots, getResourceSlots, findServicesByTenant, findStaffByTenant, getServiceStaff, findAppointmentsByTenant, createAppointment, findServiceById, createNotification, findTenantById } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const staffId = searchParams.get('staffId');
    const serviceId = searchParams.get('serviceId');
    const resourceId = searchParams.get('resourceId');
    const date = searchParams.get('date');
    const action = searchParams.get('action');

    if (!tenantId) return NextResponse.json({ error: 'tenantId gerekli.' }, { status: 400 });

    // Staff-based slots (Berber, Terzi)
    if (action === 'slots') {
        if (resourceId && serviceId && date) {
            const slots = getResourceSlots(tenantId, resourceId, serviceId, date);
            return NextResponse.json({ slots });
        }
        if (!serviceId || !date) {
            return NextResponse.json({ error: 'serviceId ve date gerekli.' }, { status: 400 });
        }
        const slots = getAvailableSlots(tenantId, staffId || null, serviceId, date);
        return NextResponse.json({ slots });
    }

    if (action === 'service-staff' && serviceId) {
        const staff = getServiceStaff(serviceId);
        return NextResponse.json({ staff: staff.map(s => ({ id: s.id, name: s.name })) });
    }

    // Tüm randevular (tarih filtresi yok) — Admin panel için
    if (action === 'all') {
        const appointments = findAppointmentsByTenant(tenantId, { staffId });
        const services = findServicesByTenant(tenantId);
        const staffList = findStaffByTenant(tenantId);
        const enriched = appointments.map(a => ({
            ...a,
            serviceName: services.find(s => s.id === a.serviceId)?.name || 'Bilinmiyor',
            staffName: staffList.find(s => s.id === a.staffId)?.name || 'Bilinmiyor',
        }));
        return NextResponse.json({ appointments: enriched });
    }

    if (action === 'calendar') {
        const appointments = findAppointmentsByTenant(tenantId, { staffId, date });
        const services = findServicesByTenant(tenantId);
        const staff = findStaffByTenant(tenantId);
        const enriched = appointments.map(a => ({
            ...a,
            serviceName: services.find(s => s.id === a.serviceId)?.name || 'Bilinmiyor',
            staffName: staff.find(s => s.id === a.staffId)?.name || 'Bilinmiyor',
        }));
        return NextResponse.json({ appointments: enriched });
    }

    // Default: list appointments
    const user = await getSessionUser(request);
    const filters = {};
    if (staffId) filters.staffId = staffId;
    if (date) filters.date = date;
    if (user?.role === 'CUSTOMER') filters.customerId = user.id;
    const appointments = findAppointmentsByTenant(tenantId, filters);
    return NextResponse.json({ appointments });
}

export async function POST(request) {
    try {
        const user = await getSessionUser(request);
        const body = await request.json();
        const { tenantId, staffId, resourceId, serviceId, startTime, formData, notes } = body;

        if (!tenantId || !serviceId || !startTime) {
            return NextResponse.json({ error: 'Zorunlu alanlar eksik.' }, { status: 400 });
        }

        const service = findServiceById(serviceId);
        if (!service) return NextResponse.json({ error: 'Hizmet bulunamadı.' }, { status: 404 });

        const start = new Date(startTime);
        const end = new Date(start.getTime() + service.durationMinutes * 60000);

        const result = createAppointment({
            tenantId,
            customerId: user?.id || 'guest',
            staffId: staffId || null,
            resourceId: resourceId || null,
            serviceId,
            startTime: start.toISOString(),
            endTime: end.toISOString(),
            notes: notes || '',
            formData: formData || {},
        });

        if (result.error) return NextResponse.json({ error: result.error }, { status: 409 });

        // Bildirim gönder (FR_008)
        if (user) {
            const tenant = findTenantById(tenantId);
            createNotification({
                userId: user.id,
                type: 'RESERVATION_CREATED',
                title: 'Randevunuz Oluşturuldu',
                message: `${tenant?.name || 'İşletme'} için randevunuz başarıyla oluşturuldu.`,
            });
        }

        return NextResponse.json({ appointment: result }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
