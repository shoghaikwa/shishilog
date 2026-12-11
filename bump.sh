#!/bin/sh
# Run before every push: gives app.css / app.js / sw.js a new version so iPhones drop the old cache.
cd "$(dirname "$0")" || exit 1
V=$(date +%Y%m%d%H%M)
sed -i -E "s/(app\.(css|js)\?v=)[A-Za-z0-9]+/\1$V/g" index.html
sed -i -E "s/const C='shishi-app-[A-Za-z0-9]+'/const C='shishi-app-$V'/" sw.js
TAG=$(LC_ALL=C tr -cd 'a-z0-9' </dev/urandom | head -c 5)
sed -i -E "s/(class=\"ver\"[^>]*>)[^<]+/\1$TAG/g" index.html
sed -i -E "s/const BUILD='[0-9]+'/const BUILD='$V'/" app.js
echo "version $V"
