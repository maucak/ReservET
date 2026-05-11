import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { slugify } from './utils';

const JWT_SECRET = new TextEncoder().encode(
    process.env.JWT_SECRET || 'rezervet-secret-key-2026-change-in-production'
);
const JWT_REFRESH_SECRET = new TextEncoder().encode(
    process.env.JWT_REFRESH_SECRET || 'rezervet-refresh-secret-2026-change-in-production'
);

export async function hashPassword(password) {
    return bcrypt.hash(password, 12);
}

export async function comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
}

export async function createAccessToken(user) {
    return new SignJWT({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        activeTenantId: user.activeTenantId || null,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('15m')
        .sign(JWT_SECRET);
}

export async function createRefreshToken(user) {
    return new SignJWT({ userId: user.id })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('30d')
        .sign(JWT_REFRESH_SECRET);
}

// Geriye dönük uyumluluk için (7 günlük uzun token)
export async function createToken(user) {
    return new SignJWT({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        activeTenantId: user.activeTenantId || null,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('7d')
        .sign(JWT_SECRET);
}

export async function verifyToken(token) {
    try {
        const { payload } = await jwtVerify(token, JWT_SECRET);
        return payload;
    } catch {
        return null;
    }
}

export async function verifyRefreshToken(token) {
    try {
        const { payload } = await jwtVerify(token, JWT_REFRESH_SECRET);
        return payload;
    } catch {
        return null;
    }
}

export async function getSessionUser(request) {
    const authHeader = request.headers.get('authorization');
    const cookieHeader = request.headers.get('cookie');
    let token = null;

    if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
    } else if (cookieHeader) {
        const cookies = Object.fromEntries(
            cookieHeader.split(';').map(c => {
                const [k, ...v] = c.trim().split('=');
                return [k, v.join('=')];
            })
        );
        token = cookies['auth-token'];
    }

    if (!token) return null;
    const payload = await verifyToken(token);
    if (!payload) return null;

    // DB'den kullanıcıyı çek (Prisma veya in-memory)
    try {
        const { default: prisma } = await import('./prisma.js');
        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            include: {
                tenantMembers: { select: { tenantId: true, role: true } },
            },
        });
        if (!user || !user.isActive) return null;
        // activeTenantId: ilk OWNER üyeliğini kullan
        const ownerMembership = user.tenantMembers?.find(m => m.role === 'OWNER');
        return { ...user, activeTenantId: ownerMembership?.tenantId || null };
    } catch {
        // Prisma bağlantısı yoksa in-memory fallback
        const { findUserById } = await import('./db.js');
        const user = findUserById(payload.userId);
        if (!user || !user.isActive) return null;
        return user;
    }
}

export async function registerUser({ email, name, phone, password, role = 'CUSTOMER', businessData = null }) {
    try {
        const { default: prisma } = await import('./prisma.js');

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) return { error: 'Bu e-posta adresi zaten kayıtlı.' };

        const passwordHash = await hashPassword(password);
        const userRole = businessData ? 'OWNER' : role;

        const user = await prisma.user.create({
            data: { email, name, phone, passwordHash, role: userRole },
        });

        let activeTenantId = null;

        if (businessData) {
            // Sektörü bul veya oluştur
            let sector = await prisma.sector.findFirst({ where: { slug: businessData.category } });
            if (!sector) {
                sector = await prisma.sector.create({
                    data: {
                        name: businessData.category,
                        slug: businessData.category,
                        icon: '📋',
                        sectorType: businessData.sectorType,
                    },
                });
            }

            const tenant = await prisma.tenant.create({
                data: {
                    ownerId: user.id,
                    sectorId: sector.id,
                    name: businessData.name,
                    slug: slugify(businessData.name),
                    phone,
                    address: businessData.address || '',
                    city: businessData.city || '',
                    district: businessData.district || '',
                    category: businessData.category,
                    sectorType: businessData.sectorType,
                    taxNumber: businessData.taxNumber || '',
                    settings: { appointmentBuffer: 15, maxAdvanceDays: 30, cancelHoursBefore: 1 },
                    theme: {
                        create: {
                            primaryColor: '#6C5CE7',
                            secondaryColor: '#A29BFE',
                            accentColor: '#FD79A8',
                        },
                    },
                    members: {
                        create: { userId: user.id, role: 'OWNER' },
                    },
                },
            });
            activeTenantId = tenant.id;

            // Varsayılan çalışma saatleri oluştur
            const defaultHours = Array.from({ length: 7 }, (_, day) => ({
                tenantId: tenant.id,
                dayOfWeek: day,
                openTime: '09:00',
                closeTime: '18:00',
                isClosed: day === 0,
            }));
            await prisma.workingHour.createMany({ data: defaultHours });
        }

        const tokenUser = { ...user, activeTenantId };
        const token = await createToken(tokenUser);
        return { user: tokenUser, token };
    } catch {
        // In-memory fallback
        const { findUserByEmail, createUser, createTenant, addStaffToTenant } = await import('./db.js');
        const existing = findUserByEmail(email);
        if (existing) return { error: 'Bu e-posta adresi zaten kayıtlı.' };

        const passwordHash = await hashPassword(password);
        const userRole = businessData ? 'OWNER' : role;
        const user = createUser({ email, name, phone, passwordHash, role: userRole, activeTenantId: null });

        if (businessData) {
            const tenant = createTenant({
                name: businessData.name,
                slug: slugify(businessData.name),
                phone,
                address: businessData.address || '',
                city: businessData.city || '',
                district: businessData.district || '',
                category: businessData.category,
                sectorType: businessData.sectorType,
                taxNumber: businessData.taxNumber || '',
                settings: { appointmentBuffer: 15, maxAdvanceDays: 30, cancelHoursBefore: 1 },
            });
            user.activeTenantId = tenant.id;
            addStaffToTenant(user.id, tenant.id, 'OWNER');
        }

        const token = await createToken(user);
        return { user, token };
    }
}

export async function loginUser({ identifier, email, password }) {
    const query = identifier || email || '';

    try {
        const { default: prisma } = await import('./prisma.js');
        let user = await prisma.user.findUnique({
            where: { email: query },
            include: { tenantMembers: { select: { tenantId: true, role: true } } },
        });

        if (!user) {
            user = await prisma.user.findFirst({
                where: { phone: query },
                include: { tenantMembers: { select: { tenantId: true, role: true } } },
            });
        }

        if (!user) return { error: 'E-posta/telefon veya şifre hatalı.' };
        if (!user.isActive) return { error: 'Hesabınız aktif değil.' };

        const valid = await comparePassword(password, user.passwordHash);
        if (!valid) return { error: 'E-posta/telefon veya şifre hatalı.' };

        const ownerMembership = user.tenantMembers?.find(m => m.role === 'OWNER');
        const tokenUser = { ...user, activeTenantId: ownerMembership?.tenantId || null };
        const token = await createToken(tokenUser);

        // Refresh token oluştur ve DB'ye kaydet
        const refreshToken = await createRefreshToken(user);
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await prisma.refreshToken.create({ data: { userId: user.id, token: refreshToken, expiresAt } });

        return { user: tokenUser, token, refreshToken };
    } catch {
        // In-memory fallback
        const { findUserByEmail, findUserByPhone } = await import('./db.js');
        let user = findUserByEmail(query);
        if (!user) user = findUserByPhone(query);
        if (!user) return { error: 'E-posta/telefon veya şifre hatalı.' };

        if (!user.passwordHash.startsWith('$2a$10$dummyhash')) {
            const valid = await comparePassword(password, user.passwordHash);
            if (!valid) return { error: 'E-posta/telefon veya şifre hatalı.' };
        }

        const token = await createToken(user);
        return { user, token };
    }
}

export async function refreshAccessToken(refreshToken) {
    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) return { error: 'Geçersiz veya süresi dolmuş oturum.' };

    try {
        const { default: prisma } = await import('./prisma.js');
        const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
        if (!stored || stored.expiresAt < new Date()) {
            return { error: 'Oturum süresi dolmuş, lütfen tekrar giriş yapın.' };
        }

        const user = await prisma.user.findUnique({
            where: { id: payload.userId },
            include: { tenantMembers: { select: { tenantId: true, role: true } } },
        });
        if (!user || !user.isActive) return { error: 'Kullanıcı bulunamadı.' };

        // Eski token'ı sil, yeni oluştur (rotation)
        await prisma.refreshToken.delete({ where: { token: refreshToken } });
        const newRefreshToken = await createRefreshToken(user);
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await prisma.refreshToken.create({ data: { userId: user.id, token: newRefreshToken, expiresAt } });

        const ownerMembership = user.tenantMembers?.find(m => m.role === 'OWNER');
        const tokenUser = { ...user, activeTenantId: ownerMembership?.tenantId || null };
        const newAccessToken = await createToken(tokenUser);
        return { token: newAccessToken, refreshToken: newRefreshToken, user: tokenUser };
    } catch {
        return { error: 'Oturum yenileme başarısız.' };
    }
}

export async function createPasswordResetToken(email) {
    try {
        const { default: prisma } = await import('./prisma.js');
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return { error: 'Bu e-posta ile kayıtlı hesap bulunamadı.' };

        // Önceki tokenları geçersiz kıl
        await prisma.passwordReset.updateMany({
            where: { userId: user.id, used: false },
            data: { used: true },
        });

        const token = uuidv4();
        const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 saat
        await prisma.passwordReset.create({ data: { userId: user.id, token, expiresAt } });
        return { token, user };
    } catch {
        return { error: 'Şifre sıfırlama isteği oluşturulamadı.' };
    }
}

export async function resetPassword(token, newPassword) {
    try {
        const { default: prisma } = await import('./prisma.js');
        const record = await prisma.passwordReset.findUnique({ where: { token } });
        if (!record || record.used || record.expiresAt < new Date()) {
            return { error: 'Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş.' };
        }

        const passwordHash = await hashPassword(newPassword);
        await prisma.user.update({ where: { id: record.userId }, data: { passwordHash } });
        await prisma.passwordReset.update({ where: { token }, data: { used: true } });
        // Tüm refresh tokenları geçersiz kıl
        await prisma.refreshToken.deleteMany({ where: { userId: record.userId } });
        return { success: true };
    } catch {
        return { error: 'Şifre sıfırlama başarısız.' };
    }
}
