// RezervET — In-memory database
// Polimorfik çok sektörlü rezervasyon sistemi
import { v4 as uuidv4 } from 'uuid';

// Sektör tipleri
export const SECTOR_TYPES = {
  TIME_STAFF: 'TIME_STAFF',   // Berber, Terzi — personel + saat odaklı
  RESOURCE: 'RESOURCE',       // Halı Saha, İnternet Kafe — kaynak odaklı
  QUEUE: 'QUEUE',             // Oto Sanayi, Oto Yıkama — sıra/durum odaklı
};

const db = {
  tenants: [],
  tenantThemes: [],
  users: [],
  userTenants: [],
  services: [],
  staffServices: [],
  workingHours: [],
  staffSchedules: [],
  appointments: [],
  customFormFields: [],
  notifications: [],
  resources: [],       // Halı saha sahaları, İnternet kafe masaları
  queueEntries: [],    // Oto sanayi/yıkama sıra sistemi
  ratings: [],         // Puanlama sistemi
  sectors: [           // Desteklenen sektörler (FR_010)
    { id: 'berber', name: 'Berber', icon: '💇', sectorType: 'TIME_STAFF', color: '#6C5CE7', gradient: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' },
    { id: 'oto-sanayi', name: 'Oto Sanayi', icon: '🔧', sectorType: 'QUEUE', color: '#E17055', gradient: 'linear-gradient(135deg, #E17055, #FAB1A0)' },
    { id: 'oto-yikama', name: 'Oto Yıkama', icon: '🚿', sectorType: 'QUEUE', color: '#00CEC9', gradient: 'linear-gradient(135deg, #00CEC9, #81ECEC)' },
    { id: 'terzi', name: 'Terzi', icon: '🧵', sectorType: 'TIME_STAFF', color: '#FD79A8', gradient: 'linear-gradient(135deg, #FD79A8, #FDCB6E)' },
    { id: 'hali-saha', name: 'Halı Saha', icon: '⚽', sectorType: 'RESOURCE', color: '#00B894', gradient: 'linear-gradient(135deg, #00B894, #55EFC4)' },
    { id: 'internet-kafe', name: 'İnternet Kafe', icon: '🖥️', sectorType: 'RESOURCE', color: '#0984E3', gradient: 'linear-gradient(135deg, #0984E3, #74B9FF)' },
  ],
};

// ===== SEED DATA =====
function seedDatabase() {
  // ----- Tenant 1: Berber (TIME_STAFF) -----
  const t1 = 'tenant-berber-1';
  db.tenants.push({
    id: t1, name: 'Elite Berber', slug: 'elite-berber',
    phone: '+90 532 123 4567', address: 'Bağdat Caddesi No: 42, Kadıköy, İstanbul',
    category: 'berber', sectorType: 'TIME_STAFF', isActive: true,
    taxNumber: '1234567890',
    approvalStatus: 'APPROVED',
    settings: { appointmentBuffer: 15, maxAdvanceDays: 30, cancelHoursBefore: 1 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t1, logoUrl: null, primaryColor: '#6C5CE7', secondaryColor: '#A29BFE', accentColor: '#FD79A8', fontFamily: 'Inter' });

  // ----- Tenant 2: Halı Saha (RESOURCE) -----
  const t2 = 'tenant-halisaha-1';
  db.tenants.push({
    id: t2, name: 'Yıldız Halı Saha', slug: 'yildiz-hali-saha',
    phone: '+90 533 987 6543', address: 'Atatürk Bulvarı No: 88, Çankaya, Ankara',
    category: 'hali-saha', sectorType: 'RESOURCE', isActive: true,
    taxNumber: '9876543210',
    approvalStatus: 'APPROVED',
    settings: { appointmentBuffer: 0, maxAdvanceDays: 14, defaultMatchDuration: 60, cancelHoursBefore: 2 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t2, logoUrl: null, primaryColor: '#00B894', secondaryColor: '#55EFC4', accentColor: '#FDCB6E', fontFamily: 'Inter' });

  // ----- Tenant 3: Oto Sanayi (QUEUE) -----
  const t3 = 'tenant-otosanayi-1';
  db.tenants.push({
    id: t3, name: 'Güven Oto Sanayi', slug: 'guven-oto-sanayi',
    phone: '+90 534 555 1234', address: 'Sanayi Sitesi B Blok No: 15, Isparta',
    category: 'oto-sanayi', sectorType: 'QUEUE', isActive: true,
    taxNumber: '5551234567',
    approvalStatus: 'APPROVED',
    settings: { cancelHoursBefore: 1 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t3, logoUrl: null, primaryColor: '#E17055', secondaryColor: '#FAB1A0', accentColor: '#FFEAA7', fontFamily: 'Inter' });

  // ----- Tenant 4: Terzi (TIME_STAFF) -----
  const t4 = 'tenant-terzi-1';
  db.tenants.push({
    id: t4, name: 'Moda Terzi', slug: 'moda-terzi',
    phone: '+90 535 111 2222', address: 'Cumhuriyet Caddesi No: 22, Isparta',
    category: 'terzi', sectorType: 'TIME_STAFF', isActive: true,
    taxNumber: '1112223334',
    approvalStatus: 'APPROVED',
    settings: { appointmentBuffer: 15, maxAdvanceDays: 14, cancelHoursBefore: 2 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t4, logoUrl: null, primaryColor: '#FD79A8', secondaryColor: '#FDCB6E', accentColor: '#E17055', fontFamily: 'Inter' });

  // ----- Tenant 5: Oto Yıkama (QUEUE) -----
  const t5 = 'tenant-otoyikama-1';
  db.tenants.push({
    id: t5, name: 'Pırıl Oto Yıkama', slug: 'piril-oto-yikama',
    phone: '+90 536 333 4444', address: 'Gazi Kemal Bulvarı No: 50, Isparta',
    category: 'oto-yikama', sectorType: 'QUEUE', isActive: true,
    taxNumber: '3334445556',
    approvalStatus: 'APPROVED',
    settings: { cancelHoursBefore: 1 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t5, logoUrl: null, primaryColor: '#00CEC9', secondaryColor: '#81ECEC', accentColor: '#0984E3', fontFamily: 'Inter' });

  // ----- Tenant 6: İnternet Kafe (RESOURCE) -----
  const t6 = 'tenant-internetkafe-1';
  db.tenants.push({
    id: t6, name: 'GameZone İnternet Kafe', slug: 'gamezone-internet-kafe',
    phone: '+90 537 555 6666', address: 'Üniversite Caddesi No: 10, Isparta',
    category: 'internet-kafe', sectorType: 'RESOURCE', isActive: true,
    taxNumber: '5556667778',
    approvalStatus: 'APPROVED',
    settings: { appointmentBuffer: 0, maxAdvanceDays: 7, cancelHoursBefore: 1 },
    createdAt: new Date().toISOString(),
  });
  db.tenantThemes.push({ id: uuidv4(), tenantId: t6, logoUrl: null, primaryColor: '#0984E3', secondaryColor: '#74B9FF', accentColor: '#FDCB6E', fontFamily: 'Inter' });

  // ===== USERS =====
  const ownerId1 = 'owner-1';
  const staffId1 = 'staff-1';
  const staffId2 = 'staff-2';
  const customerId = 'customer-1';
  const ownerId2 = 'owner-2';
  const ownerId3 = 'owner-3';
  const ownerId4 = 'owner-4';
  const ownerId5 = 'owner-5';
  const ownerId6 = 'owner-6';

  db.users.push(
    { id: 'super-admin-1', email: 'admin@rezervet.com', name: 'Süper Admin', phone: '+90 500 000 0000', passwordHash: '$2a$10$dummyhashforadmin', role: 'SUPER_ADMIN', activeTenantId: null, isActive: true },
    { id: ownerId1, email: 'sahip@eliteberber.com', name: 'Ahmet Yılmaz', phone: '+90 532 123 4567', passwordHash: '$2a$10$dummyhashforowner', role: 'OWNER', activeTenantId: t1, isActive: true },
    { id: staffId1, email: 'ayse@eliteberber.com', name: 'Ayşe Demir', phone: '+90 533 111 2222', passwordHash: '$2a$10$dummyhashforstaff1', role: 'STAFF', activeTenantId: t1, isActive: true },
    { id: staffId2, email: 'mehmet@eliteberber.com', name: 'Mehmet Kaya', phone: '+90 534 333 4444', passwordHash: '$2a$10$dummyhashforstaff2', role: 'STAFF', activeTenantId: t1, isActive: true },
    { id: customerId, email: 'musteri@test.com', name: 'Zeynep Aksoy', phone: '+90 535 555 6666', passwordHash: '$2a$10$dummyhashforcustomer', role: 'CUSTOMER', activeTenantId: null, isActive: true },
    { id: ownerId2, email: 'sahip@yildizsaha.com', name: 'Ali Demir', phone: '+90 533 987 6543', passwordHash: '$2a$10$dummyhashforowner2', role: 'OWNER', activeTenantId: t2, isActive: true },
    { id: ownerId3, email: 'sahip@guvenoto.com', name: 'Hasan Çelik', phone: '+90 534 555 1234', passwordHash: '$2a$10$dummyhashforowner3', role: 'OWNER', activeTenantId: t3, isActive: true },
    { id: ownerId4, email: 'sahip@modaterzi.com', name: 'Fatma Özkan', phone: '+90 535 111 2222', passwordHash: '$2a$10$dummyhashforowner4', role: 'OWNER', activeTenantId: t4, isActive: true },
    { id: ownerId5, email: 'sahip@piriloto.com', name: 'Mustafa Aydın', phone: '+90 536 333 4444', passwordHash: '$2a$10$dummyhashforowner5', role: 'OWNER', activeTenantId: t5, isActive: true },
    { id: ownerId6, email: 'sahip@gamezone.com', name: 'Emre Kılıç', phone: '+90 537 555 6666', passwordHash: '$2a$10$dummyhashforowner6', role: 'OWNER', activeTenantId: t6, isActive: true },
  );

  // User-Tenant mappings
  db.userTenants.push(
    { userId: ownerId1, tenantId: t1, role: 'OWNER' },
    { userId: staffId1, tenantId: t1, role: 'STAFF' },
    { userId: staffId2, tenantId: t1, role: 'STAFF' },
    { userId: ownerId2, tenantId: t2, role: 'OWNER' },
    { userId: ownerId3, tenantId: t3, role: 'OWNER' },
    { userId: ownerId4, tenantId: t4, role: 'OWNER' },
    { userId: ownerId5, tenantId: t5, role: 'OWNER' },
    { userId: ownerId6, tenantId: t6, role: 'OWNER' },
  );

  // ===== SERVICES =====
  // Berber hizmetleri
  const svc1 = uuidv4(), svc2 = uuidv4(), svc3 = uuidv4(), svc4 = uuidv4();
  db.services.push(
    { id: svc1, tenantId: t1, name: 'Saç Kesimi', description: 'Erkek saç kesimi ve şekillendirme', durationMinutes: 30, price: 250, isActive: true, sortOrder: 1 },
    { id: svc2, tenantId: t1, name: 'Saç Boyama', description: 'Profesyonel saç boyama hizmeti', durationMinutes: 90, price: 800, isActive: true, sortOrder: 2 },
    { id: svc3, tenantId: t1, name: 'Sakal Tıraşı', description: 'Klasik berber tıraşı', durationMinutes: 20, price: 150, isActive: true, sortOrder: 3 },
    { id: svc4, tenantId: t1, name: 'Keratin Bakım', description: 'Keratin saç bakımı ve onarım', durationMinutes: 120, price: 1500, isActive: true, sortOrder: 4 },
  );

  // Halı Saha hizmetleri
  const svcH1 = uuidv4(), svcH2 = uuidv4();
  db.services.push(
    { id: svcH1, tenantId: t2, name: '1 Saatlik Maç', description: 'Halı saha kiralama (60 dk)', durationMinutes: 60, price: 500, isActive: true, sortOrder: 1 },
    { id: svcH2, tenantId: t2, name: '1.5 Saatlik Maç', description: 'Halı saha kiralama (90 dk)', durationMinutes: 90, price: 700, isActive: true, sortOrder: 2 },
  );

  // Oto Sanayi hizmetleri
  const svcO1 = uuidv4(), svcO2 = uuidv4(), svcO3 = uuidv4();
  db.services.push(
    { id: svcO1, tenantId: t3, name: 'Genel Bakım', description: 'Motor yağı, filtre değişimi ve genel kontrol', durationMinutes: 0, price: 0, isActive: true, sortOrder: 1 },
    { id: svcO2, tenantId: t3, name: 'Fren Sistemi', description: 'Fren balata, disk ve hidrolik kontrol', durationMinutes: 0, price: 0, isActive: true, sortOrder: 2 },
    { id: svcO3, tenantId: t3, name: 'Elektrik/Elektronik', description: 'Akü, alternatör, arıza tespit', durationMinutes: 0, price: 0, isActive: true, sortOrder: 3 },
  );

  // Terzi hizmetleri
  const svcT1 = uuidv4(), svcT2 = uuidv4();
  db.services.push(
    { id: svcT1, tenantId: t4, name: 'Pantolon Kısaltma', description: 'Pantolon boy kısaltma', durationMinutes: 30, price: 100, isActive: true, sortOrder: 1 },
    { id: svcT2, tenantId: t4, name: 'Elbise Dikimi', description: 'Özel elbise tasarım ve dikim', durationMinutes: 60, price: 1500, isActive: true, sortOrder: 2 },
  );

  // Oto Yıkama hizmetleri
  const svcY1 = uuidv4(), svcY2 = uuidv4();
  db.services.push(
    { id: svcY1, tenantId: t5, name: 'Dış Yıkama', description: 'Dış yüzey temizliği', durationMinutes: 0, price: 150, isActive: true, sortOrder: 1 },
    { id: svcY2, tenantId: t5, name: 'İç Dış Yıkama', description: 'Komple iç dış detaylı temizlik', durationMinutes: 0, price: 350, isActive: true, sortOrder: 2 },
  );

  // İnternet Kafe hizmetleri
  const svcI1 = uuidv4(), svcI2 = uuidv4();
  db.services.push(
    { id: svcI1, tenantId: t6, name: '1 Saatlik Oturum', description: '1 saat bilgisayar kullanımı', durationMinutes: 60, price: 30, isActive: true, sortOrder: 1 },
    { id: svcI2, tenantId: t6, name: '2 Saatlik Oturum', description: '2 saat bilgisayar kullanımı', durationMinutes: 120, price: 50, isActive: true, sortOrder: 2 },
  );

  // ===== STAFF-SERVICE MAPPINGS (Berber) =====
  db.staffServices.push(
    { staffId: staffId1, serviceId: svc1 },
    { staffId: staffId1, serviceId: svc2 },
    { staffId: staffId1, serviceId: svc4 },
    { staffId: staffId2, serviceId: svc1 },
    { staffId: staffId2, serviceId: svc3 },
  );

  // ===== STAFF-SERVICE MAPPINGS (Terzi) =====
  db.staffServices.push(
    { staffId: ownerId4, serviceId: svcT1 },
    { staffId: ownerId4, serviceId: svcT2 },
  );

  // ===== RESOURCES — Halı Saha sahaları (FR_015) =====
  db.resources.push(
    { id: 'res-saha-1', tenantId: t2, name: 'Saha 1', type: 'saha', description: 'Açık halı saha', capacity: 14, isActive: true },
    { id: 'res-saha-2', tenantId: t2, name: 'Saha 2', type: 'saha', description: 'Kapalı halı saha', capacity: 14, isActive: true },
    { id: 'res-saha-3', tenantId: t2, name: 'Saha 3', type: 'saha', description: 'Mini saha (7 kişilik)', capacity: 7, isActive: true },
  );

  // ===== RESOURCES — İnternet Kafe masaları (FR_016) =====
  db.resources.push(
    { id: 'res-pc-1', tenantId: t6, name: 'PC 1', type: 'bilgisayar', description: 'RTX 4070, i7-13700K, 32GB RAM', capacity: 1, isActive: true },
    { id: 'res-pc-2', tenantId: t6, name: 'PC 2', type: 'bilgisayar', description: 'RTX 4070, i7-13700K, 32GB RAM', capacity: 1, isActive: true },
    { id: 'res-pc-3', tenantId: t6, name: 'PC 3', type: 'bilgisayar', description: 'RTX 4060, i5-13600K, 16GB RAM', capacity: 1, isActive: true },
    { id: 'res-pc-4', tenantId: t6, name: 'PC 4', type: 'bilgisayar', description: 'RTX 4060, i5-13600K, 16GB RAM', capacity: 1, isActive: true },
    { id: 'res-pc-5', tenantId: t6, name: 'PC 5', type: 'bilgisayar', description: 'GTX 1660, i5-12400, 16GB RAM', capacity: 1, isActive: true },
  );

  // ===== WORKING HOURS =====
  // Berber: Pzt-Cmt 09:00-19:00
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t1, staffId: null, dayOfWeek: day, openTime: '09:00', closeTime: '19:00', isClosed: day === 0 });
  }
  // Halı Saha: Her gün 08:00-23:00
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t2, staffId: null, dayOfWeek: day, openTime: '08:00', closeTime: '23:00', isClosed: false });
  }
  // Oto Sanayi: Pzt-Cmt 08:30-18:00
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t3, staffId: null, dayOfWeek: day, openTime: '08:30', closeTime: '18:00', isClosed: day === 0 });
  }
  // Terzi: Pzt-Cmt 09:00-18:00
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t4, staffId: null, dayOfWeek: day, openTime: '09:00', closeTime: '18:00', isClosed: day === 0 });
  }
  // Oto Yıkama: Her gün 08:00-20:00
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t5, staffId: null, dayOfWeek: day, openTime: '08:00', closeTime: '20:00', isClosed: false });
  }
  // İnternet Kafe: Her gün 10:00-23:59
  for (let day = 0; day <= 6; day++) {
    db.workingHours.push({ id: uuidv4(), tenantId: t6, staffId: null, dayOfWeek: day, openTime: '10:00', closeTime: '23:59', isClosed: false });
  }

  // ===== CUSTOM FORM FIELDS =====
  // Berber
  db.customFormFields.push(
    { id: uuidv4(), tenantId: t1, fieldKey: 'hair_type', label: 'Saç Tipi', type: 'SELECT', options: ['Düz', 'Dalgalı', 'Kıvırcık', 'Diğer'], isRequired: false, sortOrder: 1 },
    { id: uuidv4(), tenantId: t1, fieldKey: 'notes', label: 'Ek Notlar', type: 'TEXTAREA', options: null, isRequired: false, sortOrder: 2 },
  );
  // Oto Sanayi (FR_019)
  db.customFormFields.push(
    { id: uuidv4(), tenantId: t3, fieldKey: 'plate', label: 'Plaka', type: 'TEXT', options: null, isRequired: true, sortOrder: 1 },
    { id: uuidv4(), tenantId: t3, fieldKey: 'brand_model', label: 'Marka / Model', type: 'TEXT', options: null, isRequired: true, sortOrder: 2 },
    { id: uuidv4(), tenantId: t3, fieldKey: 'fault_desc', label: 'Arıza / Talep Açıklaması', type: 'TEXTAREA', options: null, isRequired: true, sortOrder: 3 },
  );
  // Oto Yıkama
  db.customFormFields.push(
    { id: uuidv4(), tenantId: t5, fieldKey: 'plate', label: 'Plaka', type: 'TEXT', options: null, isRequired: true, sortOrder: 1 },
    { id: uuidv4(), tenantId: t5, fieldKey: 'brand_model', label: 'Marka / Model', type: 'TEXT', options: null, isRequired: false, sortOrder: 2 },
  );

  // ===== DEMO APPOINTMENTS =====
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const apt1Start = new Date(tomorrow); apt1Start.setHours(10, 0, 0, 0);
  const apt1End = new Date(tomorrow); apt1End.setHours(10, 30, 0, 0);
  const apt2Start = new Date(tomorrow); apt2Start.setHours(14, 0, 0, 0);
  const apt2End = new Date(tomorrow); apt2End.setHours(15, 30, 0, 0);

  db.appointments.push(
    { id: uuidv4(), tenantId: t1, customerId: customerId, staffId: staffId1, serviceId: svc1,
      startTime: apt1Start.toISOString(), endTime: apt1End.toISOString(),
      status: 'CONFIRMED', notes: '', formData: { hair_type: 'Düz' }, createdAt: new Date().toISOString() },
    { id: uuidv4(), tenantId: t1, customerId: customerId, staffId: staffId1, serviceId: svc2,
      startTime: apt2Start.toISOString(), endTime: apt2End.toISOString(),
      status: 'PENDING', notes: 'Açık kumral ton istiyorum', formData: { hair_type: 'Dalgalı' }, createdAt: new Date().toISOString() },
  );

  // Demo Queue Entries (Oto Sanayi)
  db.queueEntries.push(
    { id: uuidv4(), tenantId: t3, customerId: customerId, serviceId: svcO1,
      formData: { plate: '32 ABC 123', brand_model: 'Toyota Corolla 2020', fault_desc: 'Motor yağı değişimi ve genel bakım' },
      status: 'WAITING', position: 1, estimatedMinutes: 60, createdAt: new Date().toISOString() },
  );

  // Demo notification
  db.notifications.push(
    { id: uuidv4(), userId: customerId, type: 'RESERVATION_CONFIRMED', title: 'Randevunuz Onaylandı',
      message: 'Elite Berber\'de yarın 10:00 saatinde randevunuz onaylandı.',
      isRead: false, createdAt: new Date().toISOString() },
  );
}

seedDatabase();

// ==========================================
// QUERY HELPERS
// ==========================================

// --- Sectors ---
export function getSectors() { return db.sectors; }
export function getSectorById(id) { return db.sectors.find(s => s.id === id) || null; }
export function addSector(data) { db.sectors.push(data); return data; }

// --- Tenants ---
export function findTenants(filter = {}) {
  return db.tenants.filter(t => {
    if (filter.slug && t.slug !== filter.slug) return false;
    if (filter.id && t.id !== filter.id) return false;
    if (filter.category && t.category !== filter.category) return false;
    if (filter.isActive !== undefined && t.isActive !== filter.isActive) return false;
    // Default: sadece onaylı tenant'ları göster (admin hariç)
    if (filter.approvalStatus === undefined && t.approvalStatus && t.approvalStatus !== 'APPROVED') return false;
    if (filter.approvalStatus && t.approvalStatus !== filter.approvalStatus) return false;
    return true;
  });
}
export function getAllTenants(statusFilter = null) {
  if (statusFilter) return db.tenants.filter(t => t.approvalStatus === statusFilter);
  return db.tenants;
}
export function findTenantBySlug(slug) { return db.tenants.find(t => t.slug === slug) || null; }
export function findTenantById(id) { return db.tenants.find(t => t.id === id) || null; }
export function getTenantTheme(tenantId) { return db.tenantThemes.find(t => t.tenantId === tenantId) || null; }
export function updateTenantTheme(tenantId, data) {
  const idx = db.tenantThemes.findIndex(t => t.tenantId === tenantId);
  if (idx >= 0) { db.tenantThemes[idx] = { ...db.tenantThemes[idx], ...data }; return db.tenantThemes[idx]; }
  const theme = { id: uuidv4(), tenantId, ...data }; db.tenantThemes.push(theme); return theme;
}
export function createTenant(data) {
  const tenant = { id: uuidv4(), ...data, isActive: true, approvalStatus: data.approvalStatus || 'PENDING', createdAt: new Date().toISOString() };
  db.tenants.push(tenant);
  db.tenantThemes.push({ id: uuidv4(), tenantId: tenant.id, logoUrl: null, primaryColor: '#6C5CE7', secondaryColor: '#A29BFE', accentColor: '#FD79A8', fontFamily: 'Inter' });
  return tenant;
}
export function updateTenant(id, data) {
  const idx = db.tenants.findIndex(t => t.id === id);
  if (idx < 0) return null;
  db.tenants[idx] = { ...db.tenants[idx], ...data };
  return db.tenants[idx];
}

// --- Users ---
export function findUserByEmail(email) { return db.users.find(u => u.email === email) || null; }
export function findUserByPhone(phone) { return db.users.find(u => u.phone === phone) || null; }
export function findUserById(id) { return db.users.find(u => u.id === id) || null; }
export function createUser(data) { const user = { id: uuidv4(), ...data, isActive: true }; db.users.push(user); return user; }
export function findStaffByTenant(tenantId) {
  const staffIds = db.userTenants.filter(ut => ut.tenantId === tenantId && (ut.role === 'STAFF' || ut.role === 'OWNER')).map(ut => ut.userId);
  return db.users.filter(u => staffIds.includes(u.id));
}
export function addStaffToTenant(userId, tenantId, role = 'STAFF') { db.userTenants.push({ userId, tenantId, role }); }

// --- Services ---
export function findServicesByTenant(tenantId) { return db.services.filter(s => s.tenantId === tenantId && s.isActive).sort((a, b) => a.sortOrder - b.sortOrder); }
export function findServiceById(id) { return db.services.find(s => s.id === id) || null; }
export function createService(data) { const service = { id: uuidv4(), ...data, isActive: true }; db.services.push(service); return service; }
export function updateService(id, data) {
  const idx = db.services.findIndex(s => s.id === id); if (idx < 0) return null;
  db.services[idx] = { ...db.services[idx], ...data }; return db.services[idx];
}
export function deleteService(id) { const idx = db.services.findIndex(s => s.id === id); if (idx < 0) return false; db.services[idx].isActive = false; return true; }

// --- Staff-Services ---
export function getStaffServices(staffId) {
  const serviceIds = db.staffServices.filter(ss => ss.staffId === staffId).map(ss => ss.serviceId);
  return db.services.filter(s => serviceIds.includes(s.id) && s.isActive);
}
export function getServiceStaff(serviceId) {
  const staffIds = db.staffServices.filter(ss => ss.serviceId === serviceId).map(ss => ss.staffId);
  return db.users.filter(u => staffIds.includes(u.id));
}

// --- Working Hours ---
export function getWorkingHours(tenantId, staffId = null) {
  return db.workingHours.filter(wh => wh.tenantId === tenantId && wh.staffId === staffId).sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}
export function updateWorkingHour(id, data) {
  const idx = db.workingHours.findIndex(wh => wh.id === id);
  if (idx < 0) return null;
  db.workingHours[idx] = { ...db.workingHours[idx], ...data };
  return db.workingHours[idx];
}
export function upsertWorkingHour(tenantId, dayOfWeek, data) {
  const idx = db.workingHours.findIndex(wh => wh.tenantId === tenantId && wh.staffId === null && wh.dayOfWeek === dayOfWeek);
  if (idx >= 0) {
    db.workingHours[idx] = { ...db.workingHours[idx], ...data };
    return db.workingHours[idx];
  }
  const entry = { id: uuidv4(), tenantId, staffId: null, dayOfWeek, openTime: '09:00', closeTime: '18:00', isClosed: false, ...data };
  db.workingHours.push(entry);
  return entry;
}

// --- Appointments ---
export function findAppointmentsByTenant(tenantId, filters = {}) {
  return db.appointments.filter(a => {
    if (a.tenantId !== tenantId) return false;
    if (filters.staffId && a.staffId !== filters.staffId) return false;
    if (filters.customerId && a.customerId !== filters.customerId) return false;
    if (filters.status && a.status !== filters.status) return false;
    if (filters.date) {
      const aptDate = new Date(a.startTime).toDateString();
      const filterDate = new Date(filters.date).toDateString();
      if (aptDate !== filterDate) return false;
    }
    return true;
  }).sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
}
export function findAppointmentsByCustomer(customerId) {
  return db.appointments.filter(a => a.customerId === customerId).sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
}
export function findAppointmentById(id) { return db.appointments.find(a => a.id === id) || null; }
export function createAppointment(data) {
  // Conflict check for TIME_STAFF and RESOURCE
  if (data.staffId || data.resourceId) {
    const conflicts = db.appointments.filter(a => {
      if (a.status === 'CANCELLED') return false;
      if (data.staffId && a.staffId !== data.staffId) return false;
      if (data.resourceId && a.resourceId !== data.resourceId) return false;
      if (!data.startTime || !data.endTime) return false;
      const existStart = new Date(a.startTime);
      const existEnd = new Date(a.endTime);
      const newStart = new Date(data.startTime);
      const newEnd = new Date(data.endTime);
      return newStart < existEnd && newEnd > existStart;
    });
    if (conflicts.length > 0) {
      return { error: 'Bu zaman diliminde çakışma var. Lütfen başka bir saat seçin.' };
    }
  }
  const appointment = { id: uuidv4(), ...data, status: data.status || 'PENDING', createdAt: new Date().toISOString() };
  db.appointments.push(appointment);
  return appointment;
}
export function updateAppointment(id, data) {
  const idx = db.appointments.findIndex(a => a.id === id); if (idx < 0) return null;
  db.appointments[idx] = { ...db.appointments[idx], ...data }; return db.appointments[idx];
}

// --- Custom Form Fields ---
export function getFormFields(tenantId) { return db.customFormFields.filter(f => f.tenantId === tenantId).sort((a, b) => a.sortOrder - b.sortOrder); }
export function createFormField(data) { const field = { id: uuidv4(), ...data }; db.customFormFields.push(field); return field; }
export function updateFormField(id, data) {
  const idx = db.customFormFields.findIndex(f => f.id === id); if (idx < 0) return null;
  db.customFormFields[idx] = { ...db.customFormFields[idx], ...data }; return db.customFormFields[idx];
}
export function deleteFormField(id) {
  const idx = db.customFormFields.findIndex(f => f.id === id); if (idx < 0) return false;
  db.customFormFields.splice(idx, 1); return true;
}

// --- Resources (Halı Saha sahaları, İnternet Kafe masaları) ---
export function findResourcesByTenant(tenantId) { return db.resources.filter(r => r.tenantId === tenantId && r.isActive); }
export function findResourceById(id) { return db.resources.find(r => r.id === id) || null; }
export function createResource(data) { const resource = { id: uuidv4(), ...data, isActive: true }; db.resources.push(resource); return resource; }
export function updateResource(id, data) {
  const idx = db.resources.findIndex(r => r.id === id); if (idx < 0) return null;
  db.resources[idx] = { ...db.resources[idx], ...data }; return db.resources[idx];
}
export function deleteResource(id) {
  const idx = db.resources.findIndex(r => r.id === id); if (idx < 0) return false;
  db.resources[idx].isActive = false; return true;
}

// --- Queue Entries (Oto Sanayi / Oto Yıkama) ---
export function findQueueByTenant(tenantId, status = null) {
  return db.queueEntries.filter(q => {
    if (q.tenantId !== tenantId) return false;
    if (status && q.status !== status) return false;
    return true;
  }).sort((a, b) => a.position - b.position);
}
export function findQueueByCustomer(customerId) {
  return db.queueEntries.filter(q => q.customerId === customerId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
export function findQueueEntryById(id) { return db.queueEntries.find(q => q.id === id) || null; }
export function createQueueEntry(data) {
  const currentQueue = db.queueEntries.filter(q => q.tenantId === data.tenantId && (q.status === 'WAITING' || q.status === 'IN_PROGRESS'));
  const position = currentQueue.length + 1;
  const entry = { id: uuidv4(), ...data, status: 'WAITING', position, createdAt: new Date().toISOString() };
  db.queueEntries.push(entry);
  return entry;
}
export function updateQueueEntry(id, data) {
  const idx = db.queueEntries.findIndex(q => q.id === id); if (idx < 0) return null;
  db.queueEntries[idx] = { ...db.queueEntries[idx], ...data }; return db.queueEntries[idx];
}

// --- Ratings ---
export function findRatingsByTenant(tenantId) { return db.ratings.filter(r => r.tenantId === tenantId); }
export function getAverageRating(tenantId) {
  const ratings = findRatingsByTenant(tenantId);
  if (ratings.length === 0) return { average: 0, count: 0 };
  const sum = ratings.reduce((s, r) => s + r.score, 0);
  return { average: Math.round((sum / ratings.length) * 10) / 10, count: ratings.length };
}
export function createRating(data) {
  const rating = { id: uuidv4(), ...data, createdAt: new Date().toISOString() };
  db.ratings.push(rating);
  return rating;
}
export function hasUserRated(customerId, appointmentId) {
  return db.ratings.some(r => r.customerId === customerId && r.appointmentId === appointmentId);
}

// --- Notifications ---
export function findNotificationsByUser(userId) {
  return db.notifications.filter(n => n.userId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
export function createNotification(data) {
  const notification = { id: uuidv4(), ...data, isRead: false, createdAt: new Date().toISOString() };
  db.notifications.push(notification);
  return notification;
}
export function markNotificationRead(id) {
  const idx = db.notifications.findIndex(n => n.id === id); if (idx < 0) return null;
  db.notifications[idx].isRead = true; return db.notifications[idx];
}
export function getUnreadNotificationCount(userId) {
  return db.notifications.filter(n => n.userId === userId && !n.isRead).length;
}

// --- Available Slots (TIME_STAFF + RESOURCE) ---
export function getAvailableSlots(tenantId, staffId, serviceId, dateStr) {
  const service = findServiceById(serviceId);
  if (!service) return [];
  const date = new Date(dateStr);
  const dayOfWeek = date.getDay();
  // Önce staffId'ye özel çalışma saati ara, yoksa genel tenant saatini kullan
  let hours = null;
  if (staffId) {
    hours = db.workingHours.find(wh => wh.tenantId === tenantId && wh.staffId === staffId && wh.dayOfWeek === dayOfWeek);
  }
  if (!hours) {
    hours = db.workingHours.find(wh => wh.tenantId === tenantId && wh.staffId === null && wh.dayOfWeek === dayOfWeek);
  }
  if (!hours || hours.isClosed) return [];
  const [openH, openM] = hours.openTime.split(':').map(Number);
  const [closeH, closeM] = hours.closeTime.split(':').map(Number);
  const slots = [];
  const slotDuration = service.durationMinutes;
  if (slotDuration <= 0) return []; // QUEUE tiplerinde süre 0 olabilir
  const tenant = findTenantById(tenantId);
  const buffer = tenant?.settings?.appointmentBuffer || 0;
  let currentTime = new Date(date); currentTime.setHours(openH, openM, 0, 0);
  const endOfDay = new Date(date); endOfDay.setHours(closeH, closeM, 0, 0);
  // Gece geçişi kontrolü (örn: 10:00-02:00)
  if (endOfDay <= currentTime) {
    endOfDay.setDate(endOfDay.getDate() + 1);
  }
  while (currentTime.getTime() + slotDuration * 60000 <= endOfDay.getTime()) {
    const slotStart = new Date(currentTime);
    const slotEnd = new Date(currentTime.getTime() + slotDuration * 60000);
    const hasConflict = db.appointments.some(a => {
      if (a.tenantId !== tenantId) return false;
      if (staffId && a.staffId !== staffId) return false;
      if (a.status === 'CANCELLED') return false;
      const existStart = new Date(a.startTime); const existEnd = new Date(a.endTime);
      return slotStart < existEnd && slotEnd > existStart;
    });
    if (!hasConflict) {
      const now = new Date();
      if (slotStart > now) {
        slots.push({
          startTime: slotStart.toISOString(), endTime: slotEnd.toISOString(),
          display: `${slotStart.getHours().toString().padStart(2, '0')}:${slotStart.getMinutes().toString().padStart(2, '0')}`,
        });
      }
    }
    currentTime = new Date(currentTime.getTime() + (slotDuration + buffer) * 60000);
  }
  return slots;
}

// Resource-based slots (Halı Saha, İnternet Kafe)
export function getResourceSlots(tenantId, resourceId, serviceId, dateStr) {
  const service = findServiceById(serviceId);
  if (!service) return [];
  const date = new Date(dateStr);
  const dayOfWeek = date.getDay();
  const hours = db.workingHours.find(wh => wh.tenantId === tenantId && wh.staffId === null && wh.dayOfWeek === dayOfWeek);
  if (!hours || hours.isClosed) return [];
  const [openH, openM] = hours.openTime.split(':').map(Number);
  const [closeH, closeM] = hours.closeTime.split(':').map(Number);
  const slots = [];
  const slotDuration = service.durationMinutes;
  if (slotDuration <= 0) return [];
  let currentTime = new Date(date); currentTime.setHours(openH, openM, 0, 0);
  const endOfDay = new Date(date); endOfDay.setHours(closeH, closeM, 0, 0);
  // Gece geçişi kontrolü
  if (endOfDay <= currentTime) {
    endOfDay.setDate(endOfDay.getDate() + 1);
  }
  while (currentTime.getTime() + slotDuration * 60000 <= endOfDay.getTime()) {
    const slotStart = new Date(currentTime);
    const slotEnd = new Date(currentTime.getTime() + slotDuration * 60000);
    const hasConflict = db.appointments.some(a => {
      if (a.resourceId !== resourceId) return false;
      if (a.status === 'CANCELLED') return false;
      const existStart = new Date(a.startTime); const existEnd = new Date(a.endTime);
      return slotStart < existEnd && slotEnd > existStart;
    });
    if (!hasConflict) {
      const now = new Date();
      if (slotStart > now) {
        slots.push({
          startTime: slotStart.toISOString(), endTime: slotEnd.toISOString(),
          display: `${slotStart.getHours().toString().padStart(2, '0')}:${slotStart.getMinutes().toString().padStart(2, '0')}`,
        });
      }
    }
    currentTime = new Date(currentTime.getTime() + slotDuration * 60000);
  }
  return slots;
}

// --- Stats ---
export function getTenantStats(tenantId) {
  const appointments = db.appointments.filter(a => a.tenantId === tenantId);
  const queueEntries = db.queueEntries.filter(q => q.tenantId === tenantId);
  const allItems = [...appointments, ...queueEntries];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const weekStart = new Date(today); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  const todayCount = allItems.filter(a => { const d = new Date(a.startTime || a.createdAt); return d >= today && d < tomorrow; }).length;
  const weekCount = allItems.filter(a => { const d = new Date(a.startTime || a.createdAt); return d >= weekStart && d < weekEnd; }).length;
  const monthCount = allItems.filter(a => { const d = new Date(a.startTime || a.createdAt); return d >= monthStart && d < monthEnd; }).length;

  const revenue = appointments
    .filter(a => a.status === 'COMPLETED' || a.status === 'CONFIRMED')
    .reduce((sum, a) => { const svc = findServiceById(a.serviceId); return sum + (svc ? svc.price : 0); }, 0);

  const rating = getAverageRating(tenantId);

  return {
    totalAppointments: allItems.length,
    todayCount, weekCount, monthCount,
    pendingCount: appointments.filter(a => a.status === 'PENDING').length,
    confirmedCount: appointments.filter(a => a.status === 'CONFIRMED').length,
    cancelledCount: appointments.filter(a => a.status === 'CANCELLED').length,
    completedCount: appointments.filter(a => a.status === 'COMPLETED').length,
    queueWaiting: queueEntries.filter(q => q.status === 'WAITING').length,
    queueInProgress: queueEntries.filter(q => q.status === 'IN_PROGRESS').length,
    totalRevenue: revenue,
    staffCount: findStaffByTenant(tenantId).length,
    serviceCount: findServicesByTenant(tenantId).length,
    avgRating: rating.average,
    ratingCount: rating.count,
  };
}

// --- Admin İstatistikleri (Platform geneli) ---
export function getAdminStats() {
  const allTenants = db.tenants;
  const allUsers = db.users;
  const allAppointments = db.appointments;
  const allQueue = db.queueEntries;
  const allRatings = db.ratings;
  const allServices = db.services;

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const weekStart = new Date(today); weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekEnd.getDate() + 7);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  // Tenant istatistikleri
  const tenantStats = {
    total: allTenants.length,
    approved: allTenants.filter(t => t.approvalStatus === 'APPROVED').length,
    pending: allTenants.filter(t => t.approvalStatus === 'PENDING').length,
    rejected: allTenants.filter(t => t.approvalStatus === 'REJECTED').length,
    bySector: {},
  };
  db.sectors.forEach(s => {
    tenantStats.bySector[s.id] = {
      name: s.name, icon: s.icon,
      count: allTenants.filter(t => t.category === s.id).length,
      approved: allTenants.filter(t => t.category === s.id && t.approvalStatus === 'APPROVED').length,
    };
  });

  // Kullanıcı istatistikleri
  const userStats = {
    total: allUsers.length,
    customers: allUsers.filter(u => u.role === 'CUSTOMER').length,
    owners: allUsers.filter(u => u.role === 'OWNER').length,
    staff: allUsers.filter(u => u.role === 'STAFF').length,
    admins: allUsers.filter(u => u.role === 'SUPER_ADMIN').length,
  };

  // Randevu istatistikleri
  const appointmentStats = {
    total: allAppointments.length,
    pending: allAppointments.filter(a => a.status === 'PENDING').length,
    confirmed: allAppointments.filter(a => a.status === 'CONFIRMED').length,
    completed: allAppointments.filter(a => a.status === 'COMPLETED').length,
    cancelled: allAppointments.filter(a => a.status === 'CANCELLED').length,
    today: allAppointments.filter(a => { const d = new Date(a.startTime); return d >= today && d < tomorrow; }).length,
    thisWeek: allAppointments.filter(a => { const d = new Date(a.startTime); return d >= weekStart && d < weekEnd; }).length,
    thisMonth: allAppointments.filter(a => { const d = new Date(a.startTime); return d >= monthStart && d < monthEnd; }).length,
  };

  // Kuyruk istatistikleri
  const queueStats = {
    total: allQueue.length,
    waiting: allQueue.filter(q => q.status === 'WAITING').length,
    inProgress: allQueue.filter(q => q.status === 'IN_PROGRESS').length,
    completed: allQueue.filter(q => q.status === 'COMPLETED').length,
  };

  // Gelir istatistikleri
  const totalRevenue = allAppointments
    .filter(a => a.status === 'COMPLETED' || a.status === 'CONFIRMED')
    .reduce((sum, a) => {
      const svc = db.services.find(s => s.id === a.serviceId);
      return sum + (svc ? svc.price : 0);
    }, 0);

  // Sektör bazlı gelir
  const revenueBySector = {};
  db.sectors.forEach(s => {
    const sectorTenantIds = allTenants.filter(t => t.category === s.id).map(t => t.id);
    const sectorRevenue = allAppointments
      .filter(a => sectorTenantIds.includes(a.tenantId) && (a.status === 'COMPLETED' || a.status === 'CONFIRMED'))
      .reduce((sum, a) => {
        const svc = db.services.find(sv => sv.id === a.serviceId);
        return sum + (svc ? svc.price : 0);
      }, 0);
    revenueBySector[s.id] = { name: s.name, icon: s.icon, revenue: sectorRevenue };
  });

  // Hizmet istatistikleri
  const serviceStats = {
    total: allServices.filter(s => s.isActive).length,
    avgPrice: allServices.filter(s => s.isActive && s.price > 0).length > 0
      ? Math.round(allServices.filter(s => s.isActive && s.price > 0).reduce((s, sv) => s + sv.price, 0) / allServices.filter(s => s.isActive && s.price > 0).length)
      : 0,
  };

  // Değerlendirme istatistikleri
  const ratingStats = {
    total: allRatings.length,
    average: allRatings.length > 0
      ? Math.round((allRatings.reduce((s, r) => s + r.score, 0) / allRatings.length) * 10) / 10
      : 0,
  };

  return {
    tenantStats,
    userStats,
    appointmentStats,
    queueStats,
    totalRevenue,
    revenueBySector,
    serviceStats,
    ratingStats,
  };
}

export default db;
