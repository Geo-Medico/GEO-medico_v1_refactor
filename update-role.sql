UPDATE users SET role='admin' WHERE email='2025bidip@gmail.com' RETURNING id, email, role;
