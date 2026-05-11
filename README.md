# RezervET

**Çok Sektörlü Dinamik Rezervasyon ve Süreç Takip Sistemi**

RezervET; Berber, Halı Saha, Oto Sanayi, Oto Yıkama, Terzi ve İnternet Kafe gibi farklı sektörleri tek bir platform altında birleştiren modern rezervasyon ve süreç yönetim sistemidir.

---

## Özellikler

- **3 Rezervasyon Motoru:** Zaman/Personel bazlı, Kaynak bazlı, Sıra bazlı
- **Polimorfik Veri Modeli:** `JSONB` alanıyla sektöre özel dinamik form verileri
- **Çakışma Algoritması:** Aynı personel/kaynak için çakışan rezervasyonları engeller
- **Rol Tabanlı Erişim:** Müşteri, İşletme Sahibi, Admin
- **Bildirim Sistemi:** In-app + E-posta bildirimleri
- **Şifre Sıfırlama:** E-posta ile güvenli şifre sıfırlama akışı
- **Refresh Token:** 30 günlük oturum yenileme
- **Admin Paneli:** İşletme onay/red ve platform istatistikleri
- **Arama ve Filtreleme:** Şehir, ilçe, sektör ve isim bazlı arama
- **Docker Desteği:** Tek komutla production deploy

---

## Teknolojiler

| Katman | Teknoloji |
|--------|-----------|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS |
| Backend | Next.js API Routes, Node.js |
| Veritabanı | PostgreSQL, Prisma ORM |
| Auth | JWT (jose), bcryptjs, Refresh Tokens |
| E-posta | Nodemailer |
| Containerization | Docker, Docker Compose |

---

## Kurulum

### Gereksinimler

- Node.js 20+
- PostgreSQL 14+ (veya Docker)
- npm 9+

### 1. Depoyu Klonlayın

```bash
git clone <repo-url>
cd ReservET
```

### 2. Bağımlılıkları Yükleyin

```bash
npm install
```

### 3. Environment Dosyasını Oluşturun

```bash
cp .env.example .env.local
```

`.env.local` dosyasını düzenleyin:

```env
DATABASE_URL="postgresql://rezervet:rezervet123@localhost:5432/rezervet_db"
JWT_SECRET="guclu-rastgele-secret-deger"
JWT_REFRESH_SECRET="baska-bir-guclu-secret-deger"
```

---

## Geliştirme Ortamı

### Docker ile PostgreSQL Başlatma (Önerilir)

```bash
npm run docker:dev
```

### Veritabanı Kurulumu

```bash
# Prisma migration
npm run db:migrate

# veya hızlı push
npm run db:push

# Örnek verileri yükle
npm run db:seed
```

### Geliştirme Sunucusunu Başlat

```bash
npm run dev
```

Uygulama: **http://localhost:3001**

---

## Production Deploy

### Docker Compose ile

```bash
cp .env.example .env
# .env dosyasındaki değerleri düzenle (JWT_SECRET önemli!)
npm run docker:prod
```

### Manuel Deploy

```bash
npm run build
npx prisma migrate deploy
npm start
```

---

## Demo Hesaplar

| Rol | E-posta | Şifre |
|-----|---------|-------|
| Müşteri | musteri@test.com | demo123 |
| Berber | sahip@eliteberber.com | demo123 |
| Halı Saha | sahip@yildizsaha.com | demo123 |
| Oto Sanayi | sahip@guvenoto.com | demo123 |

**Admin Panel:** `/admin` → kullanıcı adı: `admin` / şifre: `admin123`

---

## Klasör Yapısı

```
ReservET/
├── app/
│   ├── api/
│   │   ├── admin/              # Platform admin API
│   │   ├── appointments/       # Randevu CRUD + slot hesaplama
│   │   ├── auth/               # login, register, refresh, forgot/reset-password
│   │   ├── form-fields/
│   │   ├── notifications/
│   │   ├── queue/              # QUEUE tipi sıra yönetimi
│   │   ├── ratings/
│   │   ├── resources/          # RESOURCE tipi kaynak yönetimi
│   │   └── tenants/
│   ├── admin/                  # Platform admin paneli
│   ├── auth/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   ├── dashboard/              # Müşteri paneli
│   ├── isletme/                # İşletme sahibi paneli
│   ├── login/
│   ├── register/
│   └── [slug]/                 # İşletme detay + rezervasyon akışı
├── lib/
│   ├── auth.js                 # JWT, refresh token, şifre işlemleri
│   ├── db.js                   # In-memory fallback (Prisma yoksa)
│   ├── email.js                # Nodemailer e-posta servisi
│   ├── prisma.js               # Prisma client singleton
│   ├── rate-limit.js           # Rate limiting
│   └── utils.js
├── prisma/
│   ├── schema.prisma           # PostgreSQL şeması
│   └── seed.js                 # Demo veri
├── Dockerfile
├── docker-compose.yml
├── docker-compose.dev.yml
└── .env.example
```

---

## API Endpointleri

### Auth
| Method | Endpoint | Açıklama |
|--------|----------|----------|
| POST | `/api/auth/register` | Kayıt ol |
| POST | `/api/auth/login` | Giriş yap |
| POST | `/api/auth/logout` | Çıkış yap |
| POST | `/api/auth/refresh` | Access token yenile |
| GET | `/api/auth/me` | Oturum bilgisi |
| POST | `/api/auth/forgot-password` | Şifre sıfırlama e-postası gönder |
| POST | `/api/auth/reset-password` | Şifreyi sıfırla |

### Rezervasyon Motorları

| Sektör Tipi | İşletmeler | Mantık |
|-------------|-----------|--------|
| TIME_STAFF | Berber, Terzi | Personel + saat slotları, çakışma kontrolü |
| RESOURCE | Halı Saha, İnternet Kafe | Kaynak (saha/PC) slotları, çifte rezervasyon engeli |
| QUEUE | Oto Sanayi, Oto Yıkama | Sıra sistemi, durum geçişleri, araç JSONB verileri |

---

## Güvenlik

- Şifreler `bcrypt` (12 round) ile hashlanır
- JWT access token: 7 gün, refresh token: 30 gün (rotation)
- Şifre sıfırlama token: 1 saat, tek kullanımlık
- Auth rate limiting: 15 dakikada 10 deneme
- HTTP güvenlik başlıkları (XSS, clickjacking koruması)
- `HttpOnly` cookie ile token saklama
