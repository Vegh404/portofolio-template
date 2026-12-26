# Server agent

Sends CPU, memory, disk, network, container status, blocked addresses and disk usage to `/api/agent` once a minute. It needs Python 3.8 or newer, systemd 247 or newer and Docker.

## What it can and cannot do

- It opens one outgoing HTTPS request per minute, listens on no port, and takes no instructions from the website.
- `agent.py` runs as a temporary user without rights and cannot reach the Docker socket. Only `collect.sh` runs as root, before it. That script takes no input and asks Docker and fail2ban for their status, and once an hour measures what fills the disk. It deletes nothing.
- The token can only deliver measurements. Creating a new one or revoking it in the admin area stops the old one at once.
- About containers it sends their names, state and Docker's status text. No environment variables, logs or images.
- If fail2ban is installed, it sends the name of each jail, its totals and the addresses it is blocking. The website cannot block or unblock anyone.
- About the disk it sends the names and sizes of images and volumes, and the sizes of four folders: the apt cache, `/var/log`, the journal and `/opt/backups`. Change the list in `collect.sh` if your backups are somewhere else.

## Install

1. In the admin area, open **Settings** and press **Create token**.
2. On the server, in a clone of this repository:

   ```bash
   sudo install -d -m 755 /opt/hwasalty-agent
   sudo install -m 644 agent/agent.py agent/collect.sh /opt/hwasalty-agent/
   sudo install -m 644 agent/hwasalty-agent.service agent/hwasalty-agent.timer /etc/systemd/system/
   sudo sed -i 's/example.com/your-domain.com/' /etc/systemd/system/hwasalty-agent.service
   sudo install -d -m 700 /etc/hwasalty-agent
   sudo install -m 600 /dev/null /etc/hwasalty-agent/token
   sudo tee /etc/hwasalty-agent/token > /dev/null   # paste the token, then press Enter and Ctrl+D
   sudo systemctl daemon-reload
   ```

3. Try it once, then switch it on:

   ```bash
   sudo systemctl start hwasalty-agent.service && echo delivered
   sudo systemctl enable --now hwasalty-agent.timer
   ```

`journalctl -u hwasalty-agent` shows failures. `HTTP Error 401` means the token is wrong or revoked.

## Update

Update the website first. Then pull this repository, repeat step 2 without the two `token` lines and start the service once to try it. If it fails with `HTTP Error 429`, the timer has just sent a report: wait a few seconds and try again.

## Remove

```bash
sudo systemctl disable --now hwasalty-agent.timer
sudo rm -r /opt/hwasalty-agent /etc/hwasalty-agent /var/cache/hwasalty-agent /etc/systemd/system/hwasalty-agent.*
sudo systemctl daemon-reload
```
