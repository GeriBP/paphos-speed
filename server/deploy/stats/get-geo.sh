#!/bin/bash
# Fetches this month's free city file of DB-IP (CC BY 4.0, about 120 MB) into geo/, on a computer with internet. Copy geo/ to /opt/paphos/stats/geo, then restart the container.
set -euo pipefail; cd "$(dirname "$0")/../.."; mkdir -p geo
f="dbip-city-lite-$(date +%Y-%m).mmdb"; curl -fL "https://download.db-ip.com/free/$f.gz" | gunzip > geo/new.part; find geo -name '*.mmdb' -delete; mv geo/new.part "geo/$f"; ls -lh geo
