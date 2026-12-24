#!/bin/sh
# Runs as root, right before agent.py, and takes no input. It only asks Docker and fail2ban for their
# status and writes the answers to files, so the part that talks to the network needs no rights.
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
