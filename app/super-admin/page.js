'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// Bu sayfa artık kullanılmıyor, login sayfasından admin girişi yapılıyor
export default function SuperAdminRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/login');
    }, [router]);
    return null;
}
