#!/bin/bash
echo "=== OTP in DB for sagarika ==="
sudo docker exec healthcare-postgres-1 psql -U postgres -d healthcaredb -c "SELECT otp_code, otp_expires_at FROM users WHERE id=28;"

echo "=== Testing SMTP directly ==="
sudo docker exec healthcare-user-service-1 node -e "
const nodemailer = require('nodemailer');
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  logger: true,
  debug: true
});
transporter.sendMail({
  from: process.env.SMTP_FROM,
  to: 'sagarikamohapatra2023@gmail.com',
  subject: 'GeoMedico OTP Test',
  html: '<p>Your test OTP is: <b>123456</b></p>'
}).then(info => {
  console.log('SENT OK:', JSON.stringify(info));
}).catch(err => {
  console.error('SEND FAILED:', err.message);
});
" 2>&1
