#!/bin/sh
# Run before every push: gives app.css / app.js / sw.js a new version so iPhones drop the old cache.
cd "$(dirname "$0")" || exit 1
V=$(TZ=Asia/Tokyo date +%Y%m%d%H%M%S)
sed -i -E "s/((app\.(css|js)|garden\.js|item-model\.js|plush-model\.js|plush\.js|journeys\.js|room-life\.js)\?v=)[A-Za-z0-9]+/\1$V/g" index.html
sed -i -E "s/const C='shishi-app-[A-Za-z0-9]+'/const C='shishi-app-$V'/" sw.js
CUR=$(sed -n "s/.*const VTAG='\([0-9.]*\)'.*/\1/p" app.js | head -1)
NEW=$(awk -v v="$CUR" 'BEGIN{printf "%.1f", v+0.1}')
sed -i -E "s/const VTAG='[0-9.]*'/const VTAG='$NEW'/" app.js
sed -i -E "s/const BUILD='[0-9]+'/const BUILD='$V'/" app.js
echo "version $V"
