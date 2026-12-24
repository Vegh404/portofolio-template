# Deployment

GitHub Actions builds the image and the server only downloads it, so the server never has to run a build. You need Docker with Compose, Nginx and Certbot on the server, and a domain that points to it.

## Install

1. Push to `main` and wait until the build has finished. The image is `ghcr.io/<account>/<repository>:<commit>`, with the full commit hash.
2. Make the package public in its settings on GitHub, or sign in on the server with `docker login ghcr.io`.
3. Clone the repository on the server and create `.env` next to `compose.yaml`:

   ```bash
   echo "VERSION=$(git rev-parse HEAD)" > .env
   ```

   A fork also needs `IMAGE=ghcr.io/<account>/<repository>` in lowercase. `HTTP_PORT` changes the local port, which is 8300 by default.
4. Start and check:

   ```bash
   docker compose pull
   docker compose up -d --wait
   deploy/smoke-test.sh
   ```

5. Copy `deploy/nginx.example.conf` to `/etc/nginx/sites-available/`, replace the domain and enable the site. Then:

   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   sudo certbot --nginx -d example.com -d www.example.com
   deploy/smoke-test.sh https://example.com
   ```

## Admin area

`/admin` checks every app with a public address once a minute and keeps the results for 30 days. Create your account on the server; the command prints a password:

```bash
docker compose exec web node scripts/admin.ts <username>
```

Running it again gives the account a new password and signs out every device. CPU, memory, disk and container status come from the [server agent](../agent/README.md), which is optional.

Sign-in attempts are limited per visitor address, so Nginx has to send `X-Forwarded-For` as in the example. Keep the container reachable through Nginx only.

## Update

Run `git pull`, set `VERSION` in `.env` to the new commit, then repeat step 4.

## Go back

Set `VERSION` in `.env` to the earlier commit, then repeat step 4. The data stays where it is.

## Back up

Accounts, history and logs are in one SQLite file in the `data` volume. This writes a consistent copy while the site runs:

```bash
docker compose exec -T web node -e "new (require('node:sqlite').DatabaseSync)('/data/hwasalty.db').exec(\"VACUUM INTO '/data/backup.db'\")"
docker compose exec -T web cat /data/backup.db > hwasalty-$(date +%F).db
docker compose exec -T web rm /data/backup.db
```
