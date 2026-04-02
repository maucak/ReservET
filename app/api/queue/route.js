import { findQueueByTenant, findQueueByCustomer, createQueueEntry, updateQueueEntry, findQueueEntryById, createNotification, findTenantById } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    const customerId = searchParams.get('customerId');

    if (customerId) {
        const entries = findQueueByCustomer(customerId);
        return NextResponse.json({ queue: entries });
    }

    if (!tenantId) return NextResponse.json({ error: 'tenantId gerekli.' }, { status: 400 });

    const status = searchParams.get('status');
    const queue = findQueueByTenant(tenantId, status);
    return NextResponse.json({ queue });
}

export async function POST(request) {
    try {
        const user = await getSessionUser(request);
        const body = await request.json();
        const { tenantId, serviceId, formData } = body;

        if (!tenantId || !serviceId) {
            return NextResponse.json({ error: 'Zorunlu alanlar eksik.' }, { status: 400 });
        }

        const entry = createQueueEntry({
            tenantId,
            customerId: user?.id || 'guest',
            serviceId,
            formData: formData || {},
            estimatedMinutes: body.estimatedMinutes || null,
        });

        // Bildirim gönder
        if (user) {
            const tenant = findTenantById(tenantId);
            createNotification({
                userId: user.id,
                type: 'QUEUE_JOINED',
                title: 'Sıraya Girdiniz',
                message: `${tenant?.name || 'İşletme'} sırasında ${entry.position}. sıradasınız.`,
            });
        }

        return NextResponse.json({ entry }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        const body = await request.json();
        const { id, status } = body;

        const entry = findQueueEntryById(id);
        if (!entry) return NextResponse.json({ error: 'Kuyruk kaydı bulunamadı.' }, { status: 404 });

        const updated = updateQueueEntry(id, { status });

        // İşlem tamamlandığında bildirim gönder (FR_006)
        if (status === 'COMPLETED' && entry.customerId) {
            const tenant = findTenantById(entry.tenantId);
            createNotification({
                userId: entry.customerId,
                type: 'SERVICE_COMPLETED',
                title: 'İşleminiz Tamamlandı! ✅',
                message: `${tenant?.name || 'İşletme'} tarafından işleminiz tamamlandı. Aracınızı teslim alabilirsiniz.`,
            });
        }

        if (status === 'IN_PROGRESS' && entry.customerId) {
            const tenant = findTenantById(entry.tenantId);
            createNotification({
                userId: entry.customerId,
                type: 'SERVICE_IN_PROGRESS',
                title: 'İşleme Alındı 🔧',
                message: `${tenant?.name || 'İşletme'} aracınızı işleme aldı.`,
            });
        }

        return NextResponse.json({ entry: updated });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
