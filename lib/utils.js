export function formatCurrency(amount) {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(amount);
}

export function formatDate(dateStr) {
    return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(dateStr));
}

export function formatTime(dateStr) {
    return new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date(dateStr));
}

export function formatDateTime(dateStr) {
    return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(dateStr));
}

export const DAYS_TR = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
export const DAYS_SHORT_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
export const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

export const CATEGORY_LABELS = {
    'berber': { label: 'Berber', icon: '💇', color: '#6C5CE7', sectorType: 'TIME_STAFF' },
    'oto-sanayi': { label: 'Oto Sanayi', icon: '🔧', color: '#E17055', sectorType: 'QUEUE' },
    'oto-yikama': { label: 'Oto Yıkama', icon: '🚿', color: '#00CEC9', sectorType: 'QUEUE' },
    'terzi': { label: 'Terzi', icon: '🧵', color: '#FD79A8', sectorType: 'TIME_STAFF' },
    'hali-saha': { label: 'Halı Saha', icon: '⚽', color: '#00B894', sectorType: 'RESOURCE' },
    'internet-kafe': { label: 'İnternet Kafe', icon: '🖥️', color: '#0984E3', sectorType: 'RESOURCE' },
};

export const STATUS_LABELS = {
    'PENDING': { label: 'Beklemede', color: '#FDCB6E', bg: '#FFF8E1' },
    'CONFIRMED': { label: 'Onaylandı', color: '#00B894', bg: '#E8F5E9' },
    'CANCELLED': { label: 'İptal Edildi', color: '#D63031', bg: '#FFEBEE' },
    'COMPLETED': { label: 'Tamamlandı', color: '#0984E3', bg: '#E3F2FD' },
    'NO_SHOW': { label: 'Gelmedi', color: '#636E72', bg: '#ECEFF1' },
    'WAITING': { label: 'Sırada', color: '#FDCB6E', bg: '#FFF8E1' },
    'IN_PROGRESS': { label: 'İşlemde', color: '#6C5CE7', bg: '#EDE7F6' },
};

export function getStatusLabel(status) {
    return STATUS_LABELS[status] || { label: status, color: '#636E72', bg: '#ECEFF1' };
}

export function getCategoryInfo(category) {
    return CATEGORY_LABELS[category] || { label: 'Diğer', icon: '📋', color: '#636E72', sectorType: 'TIME_STAFF' };
}

export function generateDateRange(startDate, days) {
    const dates = [];
    const start = new Date(startDate);
    for (let i = 0; i < days; i++) {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        dates.push(d);
    }
    return dates;
}

export function slugify(text) {
    return text.toString().toLowerCase()
        .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
        .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
        .replace(/[^\w\s-]/g, '').replace(/[\s_]+/g, '-').replace(/^-+|-+$/g, '');
}
