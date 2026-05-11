'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const CATEGORIES = [
  { key: 'all', label: 'Tümü', icon: '🏢' },
  { key: 'berber', label: 'Berber', icon: '💇' },
  { key: 'oto-sanayi', label: 'Oto Sanayi', icon: '🔧' },
  { key: 'oto-yikama', label: 'Oto Yıkama', icon: '🚿' },
  { key: 'terzi', label: 'Terzi', icon: '🧵' },
  { key: 'hali-saha', label: 'Halı Saha', icon: '⚽' },
  { key: 'internet-kafe', label: 'İnternet Kafe', icon: '🖥️' },
];

const CATEGORY_INFO = {
  'berber': { icon: '💇', gradient: 'linear-gradient(135deg, #6C5CE7, #A29BFE)' },
  'oto-sanayi': { icon: '🔧', gradient: 'linear-gradient(135deg, #E17055, #FAB1A0)' },
  'oto-yikama': { icon: '🚿', gradient: 'linear-gradient(135deg, #00CEC9, #81ECEC)' },
  'terzi': { icon: '🧵', gradient: 'linear-gradient(135deg, #FD79A8, #FDCB6E)' },
  'hali-saha': { icon: '⚽', gradient: 'linear-gradient(135deg, #00B894, #55EFC4)' },
  'internet-kafe': { icon: '🖥️', gradient: 'linear-gradient(135deg, #0984E3, #74B9FF)' },
};

export default function HomePage() {
  const [tenants, setTenants] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifCount, setNotifCount] = useState(0);
  const router = useRouter();

  useEffect(() => {
    loadTenants();
    checkAuth();
  }, []);

  async function checkAuth() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        // Bildirim sayısını al
        const nRes = await fetch('/api/notifications');
        if (nRes.ok) { const nData = await nRes.json(); setNotifCount(nData.unreadCount || 0); }
      }
    } catch (e) { }
  }

  async function loadTenants() {
    try {
      const res = await fetch('/api/tenants');
      const data = await res.json();
      setTenants(data.tenants || []);
    } catch (e) {
      console.error('Failed to load tenants:', e);
    } finally {
      setLoading(false);
    }
  }

  const cities = [...new Set(tenants.map(t => t.city).filter(Boolean))].sort();

  const filteredTenants = tenants.filter(t => {
    if (selectedCategory !== 'all' && t.category !== selectedCategory) return false;
    if (selectedCity && t.city !== selectedCity) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        t.name?.toLowerCase().includes(q) ||
        t.city?.toLowerCase().includes(q) ||
        t.district?.toLowerCase().includes(q) ||
        t.address?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  function handleLogout() {
    document.cookie = 'auth-token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setUser(null);
    setNotifCount(0);
  }

  return (
    <div className="page-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand" onClick={() => router.push('/')} style={{ cursor: 'pointer' }}>
          <div className="logo-icon">R</div>
          RezervET
        </div>
        <div className="navbar-links">
          {user ? (
            <>
              <span className="hide-mobile" style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                Merhaba, {user.name}
              </span>
              {notifCount > 0 && (
                <a href="/dashboard" className="notif-badge" title="Bildirimler">
                  🔔 <span className="notif-count">{notifCount}</span>
                </a>
              )}
              {user.role === 'OWNER' && (
                <a href="/isletme" className="btn-nav-primary">İşletme Paneli</a>
              )}
              {user.role === 'CUSTOMER' && (
                <a href="/dashboard">Randevularım</a>
              )}
              <button onClick={handleLogout}>Çıkış</button>
            </>
          ) : (
            <>
              <a href="/login">Giriş Yap</a>
              <a href="/register" className="btn-nav-primary">Kayıt Ol</a>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <div className="hero">
        <div className="hero-content container">
          <h1>Kolay Randevu,<br />Hızlı Hizmet</h1>
          <p>
            Berber, halı saha, oto sanayi, terzi ve daha fazlası —
            tek platformdan online randevu ve sıra yönetimi.
          </p>
        </div>
      </div>

      <div className="container">
        {/* Search & Filter Bar */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input"
            placeholder="🔍 İşletme adı, şehir veya ilçe ara..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            style={{ flex: '1', minWidth: '200px', maxWidth: '400px' }}
          />
          {cities.length > 0 && (
            <select
              className="form-input"
              value={selectedCity}
              onChange={e => setSelectedCity(e.target.value)}
              style={{ minWidth: '160px', maxWidth: '200px' }}
            >
              <option value="">📍 Tüm Şehirler</option>
              {cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          )}
          {(searchQuery || selectedCity) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { setSearchQuery(''); setSelectedCity(''); }}
              style={{ whiteSpace: 'nowrap' }}
            >
              Temizle ✕
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="category-pills">
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              className={`category-pill ${selectedCategory === cat.key ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.key)}
            >
              <span>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Business Grid */}
        {loading ? (
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
        ) : filteredTenants.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🔍</div>
            <h3>İşletme bulunamadı</h3>
            <p>Bu kategoride henüz kayıtlı işletme yok.</p>
          </div>
        ) : (
          <div className="business-grid">
            {filteredTenants.map(tenant => {
              const catInfo = CATEGORY_INFO[tenant.category] || { icon: '📋', gradient: 'linear-gradient(135deg, #636E72, #B2BEC3)' };
              return (
                <div
                  key={tenant.id}
                  className="business-card"
                  onClick={() => router.push(`/${tenant.slug}`)}
                >
                  <div className="business-card-header" style={{ background: catInfo.gradient }}>
                    <span className="business-card-icon">{catInfo.icon}</span>
                  </div>
                  <div className="business-card-body">
                    <h3>{tenant.name}</h3>
                    <div className="category-tag">
                      {catInfo.icon} {CATEGORIES.find(c => c.key === tenant.category)?.label || tenant.category}
                    </div>
                    {tenant.rating && tenant.rating.count > 0 && (
                      <div className="rating-display">
                        {'⭐'.repeat(Math.round(tenant.rating.average))} <span>{tenant.rating.average}/5</span> <small>({tenant.rating.count})</small>
                      </div>
                    )}
                    <div className="address">
                      📍 {[tenant.district, tenant.city].filter(Boolean).join(', ') || tenant.address}
                    </div>
                    <div className="business-card-footer">
                      <span className="service-count">{tenant.serviceCount} hizmet</span>
                      <button
                        className="btn-book"
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/${tenant.slug}`);
                        }}
                      >
                        {tenant.sectorType === 'QUEUE' ? 'Sıraya Gir →' : 'Randevu Al →'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Nav */}
      <div className="mobile-nav">
        <a href="/" className="mobile-nav-item active">
          <span className="nav-icon">🏠</span>
          Ana Sayfa
        </a>
        <a href="/dashboard" className="mobile-nav-item">
          <span className="nav-icon">📋</span>
          Randevular
        </a>
        <a href={user ? '/dashboard' : '/login'} className="mobile-nav-item">
          <span className="nav-icon">👤</span>
          Profil
        </a>
      </div>
    </div>
  );
}
