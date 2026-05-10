import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { findUserByEmail, findUserByPhone, findUserById, createUser, createTenant, addStaffToTenant } from './db';
import { slugify } from './utils';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'rezervet-secret-key-2026-change-in-production');

export async function hashPassword(password) {
    return bcrypt.hash(password, 10);
}

export async function comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
}

export async function createToken(user) {
    return new SignJWT({
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        activeTenantId: user.activeTenantId,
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

export async function getSessionUser(request) {
    const authHeader = request.headers.get('authorization');
    const cookieHeader = request.headers.get('cookie');
    let token = null;
    if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7);
    } else if (cookieHeader) {
        const cookies = Object.fromEntries(cookieHeader.split(';').map(c => c.trim().split('=')));
        token = cookies['auth-token'];
    }
    if (!token) return null;
    const payload = await verifyToken(token);
    if (!payload) return null;
    const user = findUserById(payload.userId);
    if (!user || !user.isActive) return null;
    return user;
}

export async function registerUser({ email, name, phone, password, role = 'CUSTOMER', businessData = null }) {
    const existing = findUserByEmail(email);
    if (existing) {
        return { error: 'Bu e-posta adresi zaten kayıtlı.' };
    }

    const passwordHash = await hashPassword(password);
    const userRole = businessData ? 'OWNER' : role;
    const user = createUser({
        email, name, phone, passwordHash,
        role: userRole,
        activeTenantId: null,
    });

    // İşletme kaydı ise tenant oluştur
    if (businessData) {
        const tenant = createTenant({
            name: businessData.name,
            slug: slugify(businessData.name),
            phone: phone,
            address: businessData.address || '',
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

export async function loginUser({ identifier, password, email }) {
    // 'email' eski API uyumu için tutuldu, 'identifier' yeni
    const query = identifier || email || '';
    // Telefon mu e-posta mı? @ yoksa telefon dene
    let user = findUserByEmail(query);
    if (!user) {
        user = findUserByPhone(query);
    }
    if (!user) {
        return { error: 'E-posta/telefon veya şifre hatalı.' };
    }
    // Demo: accept any password for seeded users
    if (!user.passwordHash.startsWith('$2a$10$dummyhash')) {
        const valid = await comparePassword(password, user.passwordHash);
        if (!valid) {
            return { error: 'E-posta/telefon veya şifre hatalı.' };
        }
    }
    const token = await createToken(user);
    return { user, token };
}
