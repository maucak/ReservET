import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Veritabanı seed başlatılıyor...');

    // Sektörler
    const sectors = await Promise.all([
        prisma.sector.upsert({
            where: { slug: 'berber' },
            update: {},
            create: { name: 'Berber', slug: 'berber', icon: '💇', sectorType: 'TIME_STAFF', color: '#6C5CE7', gradient: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' },
        }),
        prisma.sector.upsert({
            where: { slug: 'oto-sanayi' },
            update: {},
            create: { name: 'Oto Sanayi', slug: 'oto-sanayi', icon: '🔧', sectorType: 'QUEUE', color: '#E17055', gradient: 'linear-gradient(135deg, #E17055, #FAB1A0)' },
        }),
        prisma.sector.upsert({
            where: { slug: 'oto-yikama' },
            update: {},
            create: { name: 'Oto Yıkama', slug: 'oto-yikama', icon: '🚿', sectorType: 'QUEUE', color: '#00CEC9', gradient: 'linear-gradient(135deg, #00CEC9, #81ECEC)' },
        }),
        prisma.sector.upsert({
            where: { slug: 'terzi' },
            update: {},
            create: { name: 'Terzi', slug: 'terzi', icon: '🧵', sectorType: 'TIME_STAFF', color: '#FD79A8', gradient: 'linear-gradient(135deg, #FD79A8, #FDCB6E)' },
        }),
        prisma.sector.upsert({
            where: { slug: 'hali-saha' },
            update: {},
            create: { name: 'Halı Saha', slug: 'hali-saha', icon: '⚽', sectorType: 'RESOURCE', color: '#00B894', gradient: 'linear-gradient(135deg, #00B894, #55EFC4)' },
        }),
        prisma.sector.upsert({
            where: { slug: 'internet-kafe' },
            update: {},
            create: { name: 'İnternet Kafe', slug: 'internet-kafe', icon: '🖥️', sectorType: 'RESOURCE', color: '#0984E3', gradient: 'linear-gradient(135deg, #0984E3, #74B9FF)' },
        }),
    ]);
    console.log(`✅ ${sectors.length} sektör oluşturuldu`);

    const pwHash = await bcrypt.hash('demo123', 12);
    const adminHash = await bcrypt.hash('admin123', 12);

    // Müşteri
    const customer = await prisma.user.upsert({
        where: { email: 'musteri@test.com' },
        update: {},
        create: { name: 'Test Müşteri', email: 'musteri@test.com', phone: '05551112233', passwordHash: pwHash, role: 'CUSTOMER' },
    });

    // Berber sahibi
    const berberOwner = await prisma.user.upsert({
        where: { email: 'sahip@eliteberber.com' },
        update: {},
        create: { name: 'Ahmet Usta', email: 'sahip@eliteberber.com', phone: '05321234567', passwordHash: pwHash, role: 'OWNER' },
    });

    // Halı saha sahibi
    const sahaOwner = await prisma.user.upsert({
        where: { email: 'sahip@yildizsaha.com' },
        update: {},
        create: { name: 'Yıldız Sahalar', email: 'sahip@yildizsaha.com', phone: '05339876543', passwordHash: pwHash, role: 'OWNER' },
    });

    // Oto sanayi sahibi
    const otoOwner = await prisma.user.upsert({
        where: { email: 'sahip@guvenoto.com' },
        update: {},
        create: { name: 'Güven Oto', email: 'sahip@guvenoto.com', phone: '05345551234', passwordHash: pwHash, role: 'OWNER' },
    });

    // Terzi sahibi
    const terziOwner = await prisma.user.upsert({
        where: { email: 'sahip@modaterzi.com' },
        update: {},
        create: { name: 'Moda Terzi', email: 'sahip@modaterzi.com', phone: '05351112222', passwordHash: pwHash, role: 'OWNER' },
    });

    // Oto yıkama sahibi
    const yikamaOwner = await prisma.user.upsert({
        where: { email: 'sahip@pirilyikama.com' },
        update: {},
        create: { name: 'Pırıl Yıkama', email: 'sahip@pirilyikama.com', phone: '05363334444', passwordHash: pwHash, role: 'OWNER' },
    });

    // İnternet kafe sahibi
    const kafeOwner = await prisma.user.upsert({
        where: { email: 'sahip@cyberkafe.com' },
        update: {},
        create: { name: 'Cyber Kafe', email: 'sahip@cyberkafe.com', phone: '05377778888', passwordHash: pwHash, role: 'OWNER' },
    });

    console.log('✅ Kullanıcılar oluşturuldu');

    // ===== TENANT 1: Berber =====
    const berberSector = sectors.find(s => s.slug === 'berber');
    const berber = await prisma.tenant.upsert({
        where: { slug: 'elite-berber' },
        update: {},
        create: {
            ownerId: berberOwner.id,
            sectorId: berberSector?.id,
            name: 'Elite Berber',
            slug: 'elite-berber',
            phone: '+90 532 123 4567',
            address: 'Bağdat Caddesi No: 42',
            city: 'İstanbul',
            district: 'Kadıköy',
            category: 'berber',
            sectorType: 'TIME_STAFF',
            taxNumber: '1234567890',
            approvalStatus: 'APPROVED',
            settings: { appointmentBuffer: 15, maxAdvanceDays: 30, cancelHoursBefore: 1 },
            theme: { create: { primaryColor: '#6C5CE7', secondaryColor: '#A29BFE', accentColor: '#FD79A8' } },
            members: { create: { userId: berberOwner.id, role: 'OWNER' } },
        },
    });

    // Berber personel (staff)
    const berberStaff = await prisma.user.upsert({
        where: { email: 'staff@eliteberber.com' },
        update: {},
        create: { name: 'Mehmet Usta', email: 'staff@eliteberber.com', phone: '05321112222', passwordHash: pwHash, role: 'OWNER' },
    });
    await prisma.tenantMember.upsert({
        where: { tenantId_userId: { tenantId: berber.id, userId: berberStaff.id } },
        update: {},
        create: { tenantId: berber.id, userId: berberStaff.id, role: 'STAFF' },
    });

    // Berber hizmetler
    const [svc1, svc2, svc3, svc4] = await Promise.all([
        prisma.service.create({ data: { tenantId: berber.id, name: 'Saç Kesimi', description: 'Klasik veya modern kesim', durationMinutes: 30, price: 150, sortOrder: 1 } }),
        prisma.service.create({ data: { tenantId: berber.id, name: 'Saç + Sakal', description: 'Saç kesimi ve sakal tıraşı', durationMinutes: 45, price: 220, sortOrder: 2 } }),
        prisma.service.create({ data: { tenantId: berber.id, name: 'Sakal Tıraşı', description: 'Profesyonel sakal şekillendirme', durationMinutes: 20, price: 100, sortOrder: 3 } }),
        prisma.service.create({ data: { tenantId: berber.id, name: 'Saç Boyama', description: 'Profesyonel saç boyama', durationMinutes: 90, price: 350, sortOrder: 4 } }),
    ]);

    // Berber çalışma saatleri (Pzt-Cmt 09:00-19:00, Paz kapalı)
    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: berber.id, dayOfWeek: day, openTime: '09:00', closeTime: '19:00', isClosed: day === 0 },
        });
    }

    // Berber form alanları
    await prisma.formField.createMany({
        data: [
            { tenantId: berber.id, fieldKey: 'hair_type', label: 'Saç Tipi', type: 'SELECT', options: ['Düz', 'Dalgalı', 'Kıvırcık', 'Diğer'], isRequired: false, sortOrder: 1 },
            { tenantId: berber.id, fieldKey: 'notes', label: 'Ek Notlar', type: 'TEXTAREA', isRequired: false, sortOrder: 2 },
        ],
    });

    // ===== TENANT 2: Halı Saha =====
    const sahaSector = sectors.find(s => s.slug === 'hali-saha');
    const saha = await prisma.tenant.upsert({
        where: { slug: 'yildiz-hali-saha' },
        update: {},
        create: {
            ownerId: sahaOwner.id,
            sectorId: sahaSector?.id,
            name: 'Yıldız Halı Saha',
            slug: 'yildiz-hali-saha',
            phone: '+90 533 987 6543',
            address: 'Atatürk Bulvarı No: 88',
            city: 'Ankara',
            district: 'Çankaya',
            category: 'hali-saha',
            sectorType: 'RESOURCE',
            taxNumber: '9876543210',
            approvalStatus: 'APPROVED',
            settings: { appointmentBuffer: 0, maxAdvanceDays: 14, defaultMatchDuration: 60, cancelHoursBefore: 2 },
            theme: { create: { primaryColor: '#00B894', secondaryColor: '#55EFC4', accentColor: '#FDCB6E' } },
            members: { create: { userId: sahaOwner.id, role: 'OWNER' } },
        },
    });

    // Halı saha hizmetler
    await prisma.service.createMany({
        data: [
            { tenantId: saha.id, name: '60 Dakika', durationMinutes: 60, price: 300, sortOrder: 1 },
            { tenantId: saha.id, name: '90 Dakika', durationMinutes: 90, price: 420, sortOrder: 2 },
        ],
    });

    // Halı saha kaynaklar
    await prisma.resource.createMany({
        data: [
            { tenantId: saha.id, name: 'Saha 1', type: 'saha', description: 'Açık halı saha', capacity: 14 },
            { tenantId: saha.id, name: 'Saha 2', type: 'saha', description: 'Kapalı halı saha', capacity: 14 },
            { tenantId: saha.id, name: 'Saha 3', type: 'saha', description: 'Mini saha (7 kişilik)', capacity: 7 },
        ],
    });

    // Halı saha çalışma saatleri (Her gün 08:00-23:00)
    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: saha.id, dayOfWeek: day, openTime: '08:00', closeTime: '23:00', isClosed: false },
        });
    }

    // ===== TENANT 3: Oto Sanayi =====
    const otoSector = sectors.find(s => s.slug === 'oto-sanayi');
    const oto = await prisma.tenant.upsert({
        where: { slug: 'guven-oto-sanayi' },
        update: {},
        create: {
            ownerId: otoOwner.id,
            sectorId: otoSector?.id,
            name: 'Güven Oto Sanayi',
            slug: 'guven-oto-sanayi',
            phone: '+90 534 555 1234',
            address: 'Sanayi Sitesi B Blok No: 15',
            city: 'Isparta',
            district: 'Merkez',
            category: 'oto-sanayi',
            sectorType: 'QUEUE',
            taxNumber: '5551234567',
            approvalStatus: 'APPROVED',
            settings: { cancelHoursBefore: 1 },
            theme: { create: { primaryColor: '#E17055', secondaryColor: '#FAB1A0', accentColor: '#FFEAA7' } },
            members: { create: { userId: otoOwner.id, role: 'OWNER' } },
        },
    });

    await prisma.service.createMany({
        data: [
            { tenantId: oto.id, name: 'Genel Bakım', durationMinutes: 120, price: 500, sortOrder: 1 },
            { tenantId: oto.id, name: 'Yağ Değişimi', durationMinutes: 45, price: 300, sortOrder: 2 },
            { tenantId: oto.id, name: 'Fren Bakımı', durationMinutes: 90, price: 600, sortOrder: 3 },
        ],
    });

    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: oto.id, dayOfWeek: day, openTime: '08:30', closeTime: '18:00', isClosed: day === 0 },
        });
    }

    await prisma.formField.createMany({
        data: [
            { tenantId: oto.id, fieldKey: 'plate', label: 'Plaka', type: 'TEXT', isRequired: true, sortOrder: 1 },
            { tenantId: oto.id, fieldKey: 'brand_model', label: 'Marka / Model', type: 'TEXT', isRequired: true, sortOrder: 2 },
            { tenantId: oto.id, fieldKey: 'fault_desc', label: 'Arıza / Talep Açıklaması', type: 'TEXTAREA', isRequired: true, sortOrder: 3 },
        ],
    });

    // ===== TENANT 4: Terzi =====
    const terziSector = sectors.find(s => s.slug === 'terzi');
    const terzi = await prisma.tenant.upsert({
        where: { slug: 'moda-terzi' },
        update: {},
        create: {
            ownerId: terziOwner.id,
            sectorId: terziSector?.id,
            name: 'Moda Terzi',
            slug: 'moda-terzi',
            phone: '+90 535 111 2222',
            address: 'Cumhuriyet Caddesi No: 22',
            city: 'Isparta',
            district: 'Merkez',
            category: 'terzi',
            sectorType: 'TIME_STAFF',
            taxNumber: '1112223334',
            approvalStatus: 'APPROVED',
            settings: { appointmentBuffer: 15, maxAdvanceDays: 14, cancelHoursBefore: 2 },
            theme: { create: { primaryColor: '#FD79A8', secondaryColor: '#FDCB6E', accentColor: '#E17055' } },
            members: { create: { userId: terziOwner.id, role: 'OWNER' } },
        },
    });

    await prisma.service.createMany({
        data: [
            { tenantId: terzi.id, name: 'Ölçü Randevusu', durationMinutes: 60, price: 0, sortOrder: 1 },
            { tenantId: terzi.id, name: 'Kıyafet Tamiri', durationMinutes: 30, price: 150, sortOrder: 2 },
        ],
    });

    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: terzi.id, dayOfWeek: day, openTime: '09:00', closeTime: '18:00', isClosed: day === 0 },
        });
    }

    // ===== TENANT 5: Oto Yıkama =====
    const yikamaSector = sectors.find(s => s.slug === 'oto-yikama');
    const yikama = await prisma.tenant.upsert({
        where: { slug: 'piril-oto-yikama' },
        update: {},
        create: {
            ownerId: yikamaOwner.id,
            sectorId: yikamaSector?.id,
            name: 'Pırıl Oto Yıkama',
            slug: 'piril-oto-yikama',
            phone: '+90 536 333 4444',
            address: 'Gazi Kemal Bulvarı No: 50',
            city: 'Isparta',
            district: 'Merkez',
            category: 'oto-yikama',
            sectorType: 'QUEUE',
            taxNumber: '3334445556',
            approvalStatus: 'APPROVED',
            settings: { cancelHoursBefore: 1 },
            theme: { create: { primaryColor: '#00CEC9', secondaryColor: '#81ECEC', accentColor: '#FDCB6E' } },
            members: { create: { userId: yikamaOwner.id, role: 'OWNER' } },
        },
    });

    await prisma.service.createMany({
        data: [
            { tenantId: yikama.id, name: 'Dış Yıkama', durationMinutes: 20, price: 80, sortOrder: 1 },
            { tenantId: yikama.id, name: 'İç + Dış Yıkama', durationMinutes: 45, price: 150, sortOrder: 2 },
            { tenantId: yikama.id, name: 'Detaylı Temizlik', durationMinutes: 120, price: 400, sortOrder: 3 },
        ],
    });

    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: yikama.id, dayOfWeek: day, openTime: '08:00', closeTime: '20:00', isClosed: false },
        });
    }

    await prisma.formField.createMany({
        data: [
            { tenantId: yikama.id, fieldKey: 'plate', label: 'Plaka', type: 'TEXT', isRequired: true, sortOrder: 1 },
            { tenantId: yikama.id, fieldKey: 'brand_model', label: 'Marka / Model', type: 'TEXT', isRequired: false, sortOrder: 2 },
        ],
    });

    // ===== TENANT 6: İnternet Kafe =====
    const kafeSector = sectors.find(s => s.slug === 'internet-kafe');
    const kafe = await prisma.tenant.upsert({
        where: { slug: 'cyber-kafe' },
        update: {},
        create: {
            ownerId: kafeOwner.id,
            sectorId: kafeSector?.id,
            name: 'Cyber Kafe',
            slug: 'cyber-kafe',
            phone: '+90 537 777 8888',
            address: 'Teknoloji Caddesi No: 10',
            city: 'İstanbul',
            district: 'Beşiktaş',
            category: 'internet-kafe',
            sectorType: 'RESOURCE',
            taxNumber: '7778889990',
            approvalStatus: 'APPROVED',
            settings: { appointmentBuffer: 0, maxAdvanceDays: 7, cancelHoursBefore: 1 },
            theme: { create: { primaryColor: '#0984E3', secondaryColor: '#74B9FF', accentColor: '#6C5CE7' } },
            members: { create: { userId: kafeOwner.id, role: 'OWNER' } },
        },
    });

    await prisma.service.createMany({
        data: [
            { tenantId: kafe.id, name: '1 Saatlik', durationMinutes: 60, price: 25, sortOrder: 1 },
            { tenantId: kafe.id, name: '3 Saatlik', durationMinutes: 180, price: 60, sortOrder: 2 },
            { tenantId: kafe.id, name: '5 Saatlik', durationMinutes: 300, price: 90, sortOrder: 3 },
        ],
    });

    await prisma.resource.createMany({
        data: [
            { tenantId: kafe.id, name: 'PC 1', type: 'bilgisayar', description: 'RTX 4070, i7-13700K, 32GB RAM', capacity: 1 },
            { tenantId: kafe.id, name: 'PC 2', type: 'bilgisayar', description: 'RTX 4070, i7-13700K, 32GB RAM', capacity: 1 },
            { tenantId: kafe.id, name: 'PC 3', type: 'bilgisayar', description: 'RTX 4060, i5-13600K, 16GB RAM', capacity: 1 },
            { tenantId: kafe.id, name: 'PC 4', type: 'bilgisayar', description: 'RTX 4060, i5-13600K, 16GB RAM', capacity: 1 },
            { tenantId: kafe.id, name: 'PC 5', type: 'bilgisayar', description: 'GTX 1660, i5-12400, 16GB RAM', capacity: 1 },
        ],
    });

    for (let day = 0; day <= 6; day++) {
        await prisma.workingHour.create({
            data: { tenantId: kafe.id, dayOfWeek: day, openTime: '10:00', closeTime: '23:59', isClosed: false },
        });
    }

    // Demo randevu
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const aptStart = new Date(tomorrow); aptStart.setHours(10, 0, 0, 0);
    const aptEnd = new Date(tomorrow); aptEnd.setHours(10, 30, 0, 0);

    await prisma.appointment.create({
        data: {
            tenantId: berber.id,
            customerId: customer.id,
            staffId: berberOwner.id,
            serviceId: svc1.id,
            startTime: aptStart,
            endTime: aptEnd,
            status: 'CONFIRMED',
            formData: { hair_type: 'Düz' },
        },
    });

    // Demo bildirim
    await prisma.notification.create({
        data: {
            userId: customer.id,
            tenantId: berber.id,
            type: 'RESERVATION_CONFIRMED',
            title: 'Randevunuz Onaylandı',
            message: 'Elite Berber\'de yarın 10:00 saatinde randevunuz onaylandı.',
        },
    });

    // Demo queue entry
    await prisma.queueEntry.create({
        data: {
            tenantId: oto.id,
            customerId: customer.id,
            serviceId: (await prisma.service.findFirst({ where: { tenantId: oto.id } }))?.id,
            position: 1,
            formData: { plate: '32 ABC 123', brand_model: 'Toyota Corolla 2020', fault_desc: 'Motor yağı değişimi' },
        },
    });

    console.log('✅ Seed tamamlandı!');
    console.log('\n📋 Demo Hesaplar:');
    console.log('  👤 Müşteri: musteri@test.com / demo123');
    console.log('  💇 Berber: sahip@eliteberber.com / demo123');
    console.log('  ⚽ Halı Saha: sahip@yildizsaha.com / demo123');
    console.log('  🔧 Oto Sanayi: sahip@guvenoto.com / demo123');
    console.log('  🔐 Admin: admin / admin123');
}

main()
    .catch(e => { console.error('❌ Seed hatası:', e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
