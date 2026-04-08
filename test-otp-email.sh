#!/bin/bash
docker exec healthcare-user-service-1 node -e "
const nodemailer = require('nodemailer');
const t = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
t.verify().then(() => {
  return t.sendMail({
    from: process.env.SMTP_FROM,
    to: '2025bidip@gmail.com',
    subject: 'GeoMedico — Login Verification Code',
    html: '<div style=\"font-family:sans-serif;padding:32px\"><h2>GeoMedico OTP Test</h2><p>Your test code:</p><div style=\"font-size:40px;font-weight:bold;letter-spacing:10px;color:#6c63ff;text-align:center;padding:20px;background:#f0eeff;border-radius:8px\">123456</div></div>'
  });
}).then(() => console.log('EMAIL_SENT_OK')).catch(e => console.error('EMAIL_FAIL:', e.message));
"
