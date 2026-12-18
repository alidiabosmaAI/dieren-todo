#!/bin/bash
# Haalt de nieuwste versie van de app van GitHub en zet hem klaar.
# Draait elke nacht vanzelf. Handmatig: sudo dieren-todo-update
set -euo pipefail
cd /opt/dieren-todo

OLD=$(git -C app rev-parse HEAD)
git -C app fetch --depth 1 origin main
git -C app reset --hard origin/main
NEW=$(git -C app rev-parse HEAD)

mkdir -p public pb_data
rsync -a --delete \
  --exclude .git --exclude server --exclude pb_migrations \
  --exclude config.js --exclude README.md \
  app/ public/
# Op de server worden de taken op deze server zelf bewaard.
echo "export const server = '';" > public/config.js
chown -R pocketbase:pocketbase /opt/dieren-todo

# Nieuwe versie van dit script klaarzetten voor de volgende keer.
install -m 755 app/server/update.sh /usr/local/bin/dieren-todo-update

if [ "${1:-}" != "--no-restart" ] && { [ "$OLD" != "$NEW" ] || ! systemctl is-active --quiet dieren-todo; }; then
  systemctl restart dieren-todo
fi
