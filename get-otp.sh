#!/bin/bash
echo "=== Current OTP for 2025bidip@gmail.com ==="
docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c \
  "SELECT otp_code, otp_expires_at, NOW() as now FROM users WHERE email='2025bidip@gmail.com';"

echo ""
echo "=== Generating fresh OTP and injecting + sending ==="
OTP=$(od -An -N2 -i /dev/urandom | tr -d ' ' | head -c 6)
# make sure it's 6 digits
OTP=$(printf '%06d' $((RANDOM * RANDOM % 900000 + 100000)))
EXPIRY=$(date -u -d '+10 minutes' '+%Y-%m-%d %H:%M:%S')

docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c \
  "UPDATE users SET otp_code='${OTP}', otp_expires_at='${EXPIRY}' WHERE email='2025bidip@gmail.com' RETURNING email, otp_code, otp_expires_at;"

echo ""
echo "=== YOUR OTP IS: ${OTP} (valid 10 min) ==="

echo ""
echo "=== Sending email to 2025bidip@gmail.com ==="
docker exec healthcare-user-service-1 node -e "
const nodemailer = require('nodemailer');
const t = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
t.sendMail({
  from: process.env.SMTP_FROM,
  to: '2025bidip@gmail.com',
  subject: 'GeoMedico — Your login code: ${OTP}',
  html: '<div style=\"font-family:sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e0e0e0;border-radius:8px\"><h2 style=\"color:#00695C\">GeoMedico Verification Code</h2><p>Enter this code to log in:</p><div style=\"font-size:48px;font-weight:bold;letter-spacing:12px;color:#6c63ff;text-align:center;padding:24px;background:#f0eeff;border-radius:8px;margin:16px 0\">${OTP}</div><p style=\"color:#888;font-size:13px\">Expires in 10 minutes. Check spam if not visible.</p></div>'
}).then(i => console.log('SENT OK - messageId:', i.messageId)).catch(e => console.error('FAIL:', e.message));
"
sleep 3
