#!/bin/sh
# Runs as root, right before agent.py, and takes no input. It only asks Docker and fail2ban for their
# status, measures a few folders and writes the answers to files, so the part that talks to the network
# needs no rights. It never deletes anything but its own files.
set -eu
cd /run/hwasalty-agent

docker ps --all --format '{{json .}}' > containers

# Fail2ban is optional: without it, or while it restarts, there is simply no file.
rm -f jails
if command -v fail2ban-client > /dev/null && list=$(fail2ban-client status 2> /dev/null); then
  for jail in $(echo "$list" | sed -n 's/.*Jail list:[[:space:]]*//p' | tr ',' ' '); do
    fail2ban-client status "$jail" || true
  done > jails.new
  mv jails.new jails
fi

# Disk usage takes longer to measure, so once an hour is enough. The result is kept in a folder that only
# root can write to: agent.py can write in the current one, and must not decide where root writes.
cache=/var/cache/hwasalty-agent
mkdir -p "$cache"
if [ -z "$(find "$cache/storage" -mmin -60 2> /dev/null)" ]; then
  if docker system df -v --format '{{json .Images}}
{{json .Volumes}}
{{json .BuildCache}}' > "$cache/storage.new" && docker system df --format '{{json .}}' > "$cache/totals.new"; then
    {
      echo
      echo '--- totals'
      cat "$cache/totals.new"
      echo '--- folders'
      for folder in /var/cache/apt/archives /var/log/journal /var/log /opt/backups; do
        if [ -d "$folder" ]; then du -skx "$folder" 2> /dev/null || true; fi
      done
    } >> "$cache/storage.new"
    mv "$cache/storage.new" "$cache/storage"
  fi
  rm -f "$cache/storage.new" "$cache/totals.new"
fi
if [ -f "$cache/storage" ]; then cp -p "$cache/storage" storage; fi
