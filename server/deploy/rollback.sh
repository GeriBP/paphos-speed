#!/bin/bash
# Switches the server between versions it already holds, without building or uploading. Games in progress end.
#   SERVER=user@server.example.com bash deploy/rollback.sh          list the versions on the server
#   SERVER=user@server.example.com bash deploy/rollback.sh keep X   keep the version that runs now under the name X
#   SERVER=user@server.example.com bash deploy/rollback.sh X        go back to version X
set -euo pipefail
server=${SERVER:?Set SERVER, such as user@server.example.com} dir=${DIR:-/opt/paphos}
on() { ssh -o BatchMode=yes "$server" "$@"; }
[ -n "${1:-}" ] || { on "docker images paphos-game"; exit; }
if [ "$1" = keep ]; then n=${2:?name}; [[ $n =~ ^[a-z0-9-]+$ ]]; on "cd $dir && . ./.env && docker tag \"paphos-game:\$TAG\" paphos-game:$n && echo \"Kept \$TAG as $n\""; exit; fi
[[ $1 =~ ^[a-z0-9-]+$ ]]; on "cd $dir && docker image inspect paphos-game:$1 > /dev/null && sed -i 's/^TAG=.*/TAG=$1/' .env && docker compose up -d --wait --wait-timeout 60 < /dev/null && echo 'Now running $1'"
