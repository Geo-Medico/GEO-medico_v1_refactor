# Hostinger Single-VM Deployment

This guide walks through provisioning a Hostinger VPS, hardening the machine, and running the entire geo_trial stack (Postgres, all Node services, voice transcriber, API gateway, and frontend) on a single instance with Docker Compose.

## 1. Provision the VPS
1. Sign in to [hPanel](https://hpanel.hostinger.com/), choose **VPS Hosting → Create new server**.
2. Pick the smallest plan that meets your CPU/RAM needs (4 vCPU / 8 GB RAM recommended for Whisper + Node services).
3. Select **Ubuntu 22.04 LTS** as the operating system.
4. Record the server IP, root password, and (optionally) create an SSH key in hPanel.
5. Point your domain/subdomain DNS `A` record at the new VPS IP if you want friendly URLs.

## 2. Harden and bootstrap the host
1. SSH into the server as `root`:
   ```bash
   ssh root@<server-ip>
   ```
2. Upload or paste the repository bootstrap script and run it once:
   ```bash
   curl -O https://raw.githubusercontent.com/<your-org>/<repo>/main/scripts/hostinger-bootstrap.sh
   chmod +x hostinger-bootstrap.sh
   DEPLOY_USER=deploy SSH_PUBLIC_KEY="ssh-ed25519 AAAA..." ./hostinger-bootstrap.sh
   ```
   - `DEPLOY_USER` becomes your day-to-day SSH user (defaults to `deploy`).
   - `SSH_PUBLIC_KEY` is optional; provide it to disable password logins immediately.
3. Log out and reconnect as the deploy user to confirm password-less access:
   ```bash
   ssh deploy@<server-ip>
   ```

The script installs Docker, Docker Compose plugin, Git, UFW, configures the firewall (22/80/443), and ensures the deploy user can run Docker commands.

## 3. Clone the repo and define environment
1. Inside the deploy user’s home directory:
   ```bash
   git clone https://github.com/<your-org>/geo_trial.git
   cd geo_trial
   ```
2. Create a production-specific env file so you don’t overwrite local `.env` settings. The file name is arbitrary; this guide assumes `.env.hostinger`.
3. Populate the file with strong secrets and the overrides referenced in `docker-compose.yml`:
   ```dotenv
   # Database
   POSTGRES_USER=clinic_admin
   POSTGRES_PASSWORD=change-this-now
   POSTGRES_DB=clinic

   # JWT + API Gateway
   JWT_SECRET=use-a-long-random-string
   API_GATEWAY_PORT=8080
   API_GATEWAY_HOST_PORT=8080

   # Frontend exposure (map host port 80 → container 3000)
   FRONTEND_PORT=80

   # Frontend/Vite build-time URLs
   FRONTEND_VITE_API_URL=/api
   FRONTEND_VITE_USER_API_URL=/api/users
   FRONTEND_VITE_AUTH_API_URL=/api/auth
   FRONTEND_VITE_VOICE_SERVICE_URL=/api/voice-symptoms
   FRONTEND_VITE_OLLAMA_URL=
   FRONTEND_VITE_OLLAMA_MODEL=gemma:2b

   # Whisper tuning (optional overrides)
   WHISPER_MODEL_SIZE=small
   WHISPER_DEFAULT_LANGUAGE=en
   ```
   Notes:
   - Leave `FRONTEND_VITE_OLLAMA_URL` blank if the Doctor AI agent should stay disabled in production.
   - Add any third-party configs (BigQuery, GCS, SMTP, etc.) that individual services require.

## 4. Build and run everything
From the project root:
```bash
docker compose --env-file .env.hostinger pull
docker compose --env-file .env.hostinger up -d --build
```
Useful follow-ups:
- `docker compose --env-file .env.hostinger ps`
- `docker compose --env-file .env.hostinger logs -f api-gateway`
- `docker compose --env-file .env.hostinger logs -f voice-transcriber`

To update after a new commit:
```bash
git pull origin main
docker compose --env-file .env.hostinger up -d --build
```

## 5. Optional: systemd service wrapper
Create `/etc/systemd/system/geo-trial.service` to auto-start on reboot:
```ini
[Unit]
Description=geo_trial stack
After=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/deploy/geo_trial
ExecStart=/usr/bin/docker compose --env-file .env.hostinger up -d --build
ExecStop=/usr/bin/docker compose --env-file .env.hostinger down
User=deploy
Group=deploy

[Install]
WantedBy=multi-user.target
```
Then run:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now geo-trial.service
```

## 6. HTTPS and domains
1. Install Caddy (simple auto-SSL) or Nginx + Certbot on the host OS.
2. For Caddy, create `/etc/caddy/Caddyfile`:
   ```
   app.example.com {
       reverse_proxy localhost:80
   }

   api.example.com {
       reverse_proxy localhost:8080
   }
   ```
3. Reload Caddy (`sudo systemctl reload caddy`). HTTPS certificates will be issued automatically as long as DNS is in place.

If you prefer Nginx, proxy traffic on port 80/443 to `localhost:80` (frontend) and `/api` to `localhost:8080` and run Certbot for TLS.

## 7. Backups & monitoring
- Use `pg_dump` (from inside the `postgres` container) to snapshot the database regularly.
- Enable Hostinger snapshots for quick rollback.
- Ship Docker logs to a remote collector (Grafana Loki, CloudWatch, etc.) if you need long-term retention.
- Keep `hostinger-bootstrap.sh` handy; rerun its apt sections monthly to pick up security patches (`sudo apt update && sudo apt upgrade`).

With these steps you now have a repeatable, single-instance deployment process. Remember to keep your `.env.hostinger` file safe—it contains all production secrets.
