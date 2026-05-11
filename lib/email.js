import nodemailer from 'nodemailer';

function createTransporter() {
    if (process.env.SMTP_HOST) {
        return nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true',
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });
    }
    // Geliştirme ortamında Ethereal (test) kullan
    return null;
}

const FROM_ADDRESS = process.env.SMTP_FROM || 'RezervET <noreply@rezervet.com>';
const APP_URL = process.env.APP_URL || 'http://localhost:3001';

async function sendMail({ to, subject, html, text }) {
    const transporter = createTransporter();
    if (!transporter) {
        // Geliştirmede konsola yaz
        console.log(`[EMAIL] To: ${to} | Subject: ${subject}`);
        return { messageId: 'dev-mode' };
    }
    return transporter.sendMail({ from: FROM_ADDRESS, to, subject, html, text });
}

export async function sendReservationConfirmedEmail({ userEmail, userName, businessName, startTime }) {
    const dateStr = startTime ? new Date(startTime).toLocaleString('tr-TR', { dateStyle: 'full', timeStyle: 'short' }) : '';
    await sendMail({
        to: userEmail,
        subject: `Randevunuz Onaylandı — ${businessName}`,
        html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#dfe6e9;border-radius:12px;">
                <h2 style="color:#00b894;margin-bottom:8px;">✅ Randevunuz Onaylandı</h2>
                <p>Merhaba ${userName},</p>
                <p><strong>${businessName}</strong> randevunuzu onayladı.</p>
                ${dateStr ? `<p style="background:#1e1e2e;padding:16px;border-radius:8px;"><strong>Tarih & Saat:</strong> ${dateStr}</p>` : ''}
                <p style="margin-top:24px;">Randevunuzu yönetmek için <a href="${APP_URL}/dashboard" style="color:#a29bfe;">RezervET</a>'i ziyaret edin.</p>
            </div>
        `,
    });
}

export async function sendReservationCreatedEmail({ userEmail, userName, businessName }) {
    await sendMail({
        to: userEmail,
        subject: `Randevunuz Alındı — ${businessName}`,
        html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#dfe6e9;border-radius:12px;">
                <h2 style="color:#6c5ce7;margin-bottom:8px;">📅 Randevunuz Alındı</h2>
                <p>Merhaba ${userName},</p>
                <p><strong>${businessName}</strong> için randevu talebiniz alındı.</p>
                <p>İşletme randevunuzu onayladığında bildirim alacaksınız.</p>
                <p style="margin-top:24px;"><a href="${APP_URL}/dashboard" style="color:#a29bfe;">Randevularımı Görüntüle →</a></p>
            </div>
        `,
    });
}

export async function sendQueueCompletedEmail({ userEmail, userName, businessName }) {
    await sendMail({
        to: userEmail,
        subject: `İşleminiz Tamamlandı — ${businessName}`,
        html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#dfe6e9;border-radius:12px;">
                <h2 style="color:#0984e3;margin-bottom:8px;">🎉 İşleminiz Tamamlandı</h2>
                <p>Merhaba ${userName},</p>
                <p><strong>${businessName}</strong>'deki işleminiz tamamlandı.</p>
                <p>Deneyiminizi değerlendirmek için <a href="${APP_URL}/dashboard" style="color:#a29bfe;">buraya tıklayın</a>.</p>
            </div>
        `,
    });
}

export async function sendPasswordResetEmail({ userEmail, userName, resetToken }) {
    const resetUrl = `${APP_URL}/auth/reset-password?token=${resetToken}`;
    await sendMail({
        to: userEmail,
        subject: 'Şifre Sıfırlama — RezervET',
        html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#dfe6e9;border-radius:12px;">
                <h2 style="color:#fdcb6e;margin-bottom:8px;">🔐 Şifre Sıfırlama</h2>
                <p>Merhaba ${userName},</p>
                <p>Şifrenizi sıfırlamak için aşağıdaki bağlantıya tıklayın.</p>
                <p>Bu bağlantı 1 saat geçerlidir.</p>
                <a href="${resetUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#6c5ce7;color:white;border-radius:8px;text-decoration:none;font-weight:600;">
                    Şifremi Sıfırla
                </a>
                <p style="margin-top:24px;font-size:12px;color:#636e72;">Bu isteği siz yapmadıysanız bu e-postayı görmezden gelebilirsiniz.</p>
            </div>
        `,
    });
}

export async function sendWelcomeEmail({ userEmail, userName }) {
    await sendMail({
        to: userEmail,
        subject: 'RezervET\'e Hoş Geldiniz!',
        html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#0f0f1a;color:#dfe6e9;border-radius:12px;">
                <h2 style="color:#a29bfe;margin-bottom:8px;">🎉 Hoş Geldiniz!</h2>
                <p>Merhaba ${userName},</p>
                <p>RezervET hesabınız başarıyla oluşturuldu.</p>
                <p>Artık hizmetlere kolayca randevu alabilirsiniz.</p>
                <a href="${APP_URL}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#6c5ce7;color:white;border-radius:8px;text-decoration:none;font-weight:600;">
                    Keşfetmeye Başla →
                </a>
            </div>
        `,
    });
}
