# Server agent

Sends CPU, memory, disk, network and container status to `/api/agent` once a minute. It needs Python 3.8 or newer, systemd 247 or newer and Docker.

## What it can and cannot do

- It opens one outgoing HTTPS request per minute, listens on no port, and takes no instructions from the website.
- `agent.py` runs as a temporary user without rights and cannot reach the Docker socket. Only the fixed `docker ps` line in the service file runs as root, before it.
- The token can only deliver measurements. Creating a new one or revoking it in the admin area stops the old one at once.
- It sends container names, their state and Docker's status text. No environment variables, logs, images or addresses.

## Install

1. In the admin area, open **Settings** and press **Create token**.
2. On the server, in a clone of this repository:

   ```bash
   sudo install -D -m 644 agent/agent.py /opt/hwasalty-agent/agent.py
   sudo install -m 644 agent/hwasalty-agent.service agent/hwasalty-agent.timer /etc/systemd/system/
   sudo sed -i 's/example.com/your-domain.com/' /etc/systemd/system/hwasalty-agent.service
   sudo install -d -m 700 /etc/hwasalty-agent
   sudo install -m 600 /dev/null /etc/hwasalty-agent/token
   sudo nano /etc/hwasalty-agent/token   # paste the token
   sudo systemctl daemon-reload
   ```

3. Try it once, then switch it on:

   ```bash
   sudo systemctl start hwasalty-agent.service && echo delivered
   sudo systemctl enable --now hwasalty-agent.timer
   ```

`journalctl -u hwasalty-agent` shows failures. `HTTP Error 401` means the token is wrong or revoked.

## Remove

```bash
sudo systemctl disable --now hwasalty-agent.timer
sudo rm -r /opt/hwasalty-agent /etc/hwasalty-agent /etc/systemd/system/hwasalty-agent.*
sudo systemctl daemon-reload
```
