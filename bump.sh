#!/bin/sh
# Run before every push: gives app.css / app.js / sw.js a new version so iPhones drop the old cache.
cd "$(dirname "$0")" || exit 1
V=$(date +%Y%m%d%H%M)
sed -i -E "s/(app\.(css|js)\?v=)[A-Za-z0-9]+/\1$V/g" index.html
sed -i -E "s/const C='shishi-app-[A-Za-z0-9]+'/const C='shishi-app-$V'/" sw.js
echo "version $V"
