#!/bin/bash
# Builds the game on this computer and puts only the compiled version on the server. Run it again for every new version (games in progress end).
#   SERVER=user@server.example.com DOMAIN=game.example.com bash deploy/deploy.sh
# The server needs Docker, and DOMAIN must already point to it. Log in with your own SSH key.
set -euo pipefail
cd "$(dirname "$0")/.."
server=${SERVER:?Set SERVER, such as user@server.example.com} domain=${DOMAIN:?Set DOMAIN, such as game.example.com} dir=${DIR:-/opt/paphos}
[[ $domain =~ ^[a-z0-9.-]+\.[a-z0-9-]+$ ]] || { echo "Give the address alone, such as game.example.com"; exit 1; }
[[ $dir =~ ^/[a-zA-Z0-9/_-]+$ ]] || { echo "DIR must be a plain full path"; exit 1; }
on() { ssh -o BatchMode=yes "$server" "$@"; }
STATS=${STATS:-0} npm run build; node test/relay.mjs | tail -1
tag=$(cat dist/web/index.html dist/relay.cjs | sha256sum | cut -c1-12)
docker build -q --platform linux/amd64 -f deploy/Dockerfile -t "paphos-game:$tag" .
docker save "paphos-game:$tag" | gzip | on 'gunzip | docker load'
on "mkdir -p $dir && cat > $dir/compose.yaml" < deploy/compose.yaml
on "cat > $dir/Caddyfile" < deploy/Caddyfile
on "bash -s" <<REMOTE
set -e
cd $dir; old=\$(sed -n 's/^TAG=//p' .env 2> /dev/null || true); printf 'TAG=%s\nDOMAIN=%s\n' '$tag' '$domain' > .env
if ! docker compose up -d --wait --wait-timeout 90 < /dev/null; then docker compose logs --tail 30 < /dev/null; if [ -n "\$old" ]; then echo "Going back to \$old"; sed -i "s/^TAG=.*/TAG=\$old/" .env; docker compose up -d --wait < /dev/null; fi; exit 1; fi
REMOTE
for i in 1 2 3 4 5 6 7 8 9 10 11 12; do curl -fsS -o /dev/null "https://$domain/" 2> /dev/null && { echo "Live: https://$domain"; exit 0; }; sleep 4; done; echo "https://$domain does not answer yet"; exit 1
