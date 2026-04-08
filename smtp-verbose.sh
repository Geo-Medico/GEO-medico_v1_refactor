#!/bin/bash
echo "=== OTP stored in DB ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c \
  "SELECT id, email, role, otp_code, otp_expires_at FROM users WHERE id=4;"

echo ""
echo "=== Send real OTP email with verbose logging ==="
docker exec healthcare-user-service-1 node -e "
const nodemailer = require('nodemailer');
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  debug: true,
  logger: true
});
transporter.verify()
  .then(() => {
    console.log('[SMTP] Connection verified OK');
    return transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: '2025bidip@gmail.com',
      subject: 'GeoMedico - Your Login OTP',
      html: '<div style=\"font-family:sans-serif;padding:32px\"><h2 style=\"color:#00695C\">GeoMedico Verification</h2><p>Your OTP code:</p><div style=\"font-size:40px;font-weight:bold;letter-spacing:10px;color:#6c63ff;text-align:center;padding:20px;background:#f0eeff;border-radius:8px\">654321</div><p style=\"color:#888;font-size:13px\">Expires in 10 minutes.</p></div>'
    });
  })
  .then(info => console.log('[SMTP] Email sent! MessageId:', info.messageId, 'Response:', info.response))
  .catch(err => console.error('[SMTP] FAILED:', err.message, err.responseCode));
"
