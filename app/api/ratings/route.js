import { createRating, findRatingsByTenant, hasUserRated } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get('tenantId');
    if (!tenantId) return NextResponse.json({ error: 'tenantId gerekli.' }, { status: 400 });
    const ratings = findRatingsByTenant(tenantId);
    return NextResponse.json({ ratings });
}

export async function POST(request) {
    try {
        const user = await getSessionUser(request);
        if (!user) return NextResponse.json({ error: 'Giriş yapmalısınız.' }, { status: 401 });

        const body = await request.json();
        const { tenantId, appointmentId, score, comment } = body;

        if (!tenantId || !appointmentId || !score) {
            return NextResponse.json({ error: 'Zorunlu alanlar eksik.' }, { status: 400 });
        }

        if (score < 1 || score > 5) {
            return NextResponse.json({ error: 'Puan 1-5 arasında olmalıdır.' }, { status: 400 });
        }

        if (hasUserRated(user.id, appointmentId)) {
            return NextResponse.json({ error: 'Bu randevu için zaten puan verdiniz.' }, { status: 400 });
        }

        const rating = createRating({
            tenantId,
            customerId: user.id,
            appointmentId,
            score,
            comment: comment || '',
        });

        return NextResponse.json({ rating }, { status: 201 });
    } catch (error) {
        return NextResponse.json({ error: 'Sunucu hatası.' }, { status: 500 });
    }
}
