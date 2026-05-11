// Basit in-memory rate limiter (üretim için Redis önerilir)
const rateStore = new Map();

const CLEANUP_INTERVAL = 60 * 1000; // 1 dakikada bir temizle
setInterval(() => {
    const now = Date.now();
    for (const [key, data] of rateStore.entries()) {
        if (data.resetAt < now) rateStore.delete(key);
    }
}, CLEANUP_INTERVAL);

/**
 * @param {Request} request
 * @param {{ limit: number, windowMs: number }} options
 * @returns {{ success: boolean, remaining: number, resetAt: number }}
 */
export function rateLimit(request, { limit = 20, windowMs = 60 * 1000 } = {}) {
    const forwarded = request.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown';
    const key = `${ip}:${new URL(request.url).pathname}`;
    const now = Date.now();

    const existing = rateStore.get(key);
    if (!existing || existing.resetAt < now) {
        rateStore.set(key, { count: 1, resetAt: now + windowMs });
        return { success: true, remaining: limit - 1, resetAt: now + windowMs };
    }

    existing.count++;
    const remaining = Math.max(0, limit - existing.count);
    return {
        success: existing.count <= limit,
        remaining,
        resetAt: existing.resetAt,
    };
}

/**
 * Auth endpoint'leri için sıkı rate limit
 */
export function authRateLimit(request) {
    return rateLimit(request, { limit: 10, windowMs: 15 * 60 * 1000 }); // 15 dakikada 10 deneme
}

/**
 * Genel API rate limit
 */
export function apiRateLimit(request) {
    return rateLimit(request, { limit: 100, windowMs: 60 * 1000 }); // 1 dakikada 100 istek
}
