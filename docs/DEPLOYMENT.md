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

## Update

Run `git pull`, set `VERSION` in `.env` to the new commit, then repeat step 4.

## Go back

Set `VERSION` in `.env` to the earlier commit, then repeat step 4. The site stores no data, so there is nothing to restore.
