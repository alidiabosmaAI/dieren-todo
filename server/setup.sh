#!/bin/bash
# Dieren To Do: installatie op een eigen server (Ubuntu 24.04).
#
# Gebruik: plak dit hele script in het vak "Cloud config" als je een
# server maakt bij Hetzner (of een andere aanbieder met cloud-init).
# Vul eerst de twee regels hieronder in.

ADMIN_EMAIL="jouw@email.nl"
ADMIN_PASSWORD="kies-hier-een-lang-wachtwoord"

# Optioneel: je eigen domeinnaam, bijvoorbeeld "taken.jouwnaam.nl".
# Leeg laten = automatisch een adres als https://12-34-56-78.sslip.io
DOMAIN=""

REPO="https://github.com/alidiabosmaAI/dieren-todo"
PB_VERSION="0.40.6"

# ---------------------------------------------------------------------------
set -euo pipefail
exec > >(tee -a /var/log/dieren-todo-setup.log) 2>&1
export DEBIAN_FRONTEND=noninteractive

if [ "${#ADMIN_PASSWORD}" -lt 12 ] || [ "$ADMIN_PASSWORD" = "kies-hier-een-lang-wachtwoord" ]; then
  echo "Kies een eigen beheerderswachtwoord van minstens 12 tekens." >&2
  exit 1
fi

apt-get update -y
apt-get install -y unzip git rsync ufw unattended-upgrades curl ca-certificates
# Beveiligingsupdates automatisch installeren.
dpkg-reconfigure -f noninteractive unattended-upgrades || true

if [ -z "$DOMAIN" ]; then
  IP=$(curl -fs --max-time 5 http://169.254.169.254/hetzner/v1/metadata/public-ipv4 || hostname -I | awk '{print $1}')
  DOMAIN="${IP//./-}.sslip.io"
fi

ARCH=$(dpkg --print-architecture)   # amd64 of arm64
id pocketbase >/dev/null 2>&1 || useradd --system --home /opt/dieren-todo --shell /usr/sbin/nologin pocketbase
mkdir -p /opt/dieren-todo
cd /opt/dieren-todo

curl -fsSL -o pb.zip "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${ARCH}.zip"
unzip -o pb.zip pocketbase
rm pb.zip

[ -d app/.git ] || git clone --depth 1 "$REPO" app
install -m 755 app/server/update.sh /usr/local/bin/dieren-todo-update
/usr/local/bin/dieren-todo-update --no-restart

sudo -u pocketbase ./pocketbase superuser upsert "$ADMIN_EMAIL" "$ADMIN_PASSWORD" \
  --dir /opt/dieren-todo/pb_data --migrationsDir /opt/dieren-todo/app/pb_migrations

cat > /etc/systemd/system/dieren-todo.service <<UNIT
[Unit]
Description=Dieren To Do (PocketBase)
After=network-online.target
Wants=network-online.target

[Service]
User=pocketbase
Group=pocketbase
WorkingDirectory=/opt/dieren-todo
ExecStart=/opt/dieren-todo/pocketbase serve ${DOMAIN} --dir /opt/dieren-todo/pb_data --publicDir /opt/dieren-todo/public --migrationsDir /opt/dieren-todo/app/pb_migrations --origins https://${DOMAIN}
AmbientCapabilities=CAP_NET_BIND_SERVICE
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/opt/dieren-todo/pb_data
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT

# Elke nacht de nieuwste versie van de app ophalen.
cat > /etc/systemd/system/dieren-todo-update.service <<UNIT
[Unit]
Description=Dieren To Do bijwerken

[Service]
Type=oneshot
ExecStart=/usr/local/bin/dieren-todo-update
UNIT
cat > /etc/systemd/system/dieren-todo-update.timer <<UNIT
[Unit]
Description=Dieren To Do elke nacht bijwerken

[Timer]
OnCalendar=*-*-* 04:30
RandomizedDelaySec=20m
Persistent=true

[Install]
WantedBy=timers.target
UNIT

# Firewall: alleen SSH en de website.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

systemctl daemon-reload
systemctl enable --now dieren-todo
systemctl enable --now dieren-todo-update.timer

echo "https://${DOMAIN}" > /opt/dieren-todo/ADRES.txt
echo
echo "Klaar. De app staat op:       https://${DOMAIN}"
echo "Beheer (accounts maken) op:  https://${DOMAIN}/_/"
