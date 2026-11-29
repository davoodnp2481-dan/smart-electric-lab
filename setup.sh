#!/data/data/com.termux/files/usr/bin/bash
# دانلود Three.js (نسخه ثابت r160) و ساخت پوشه dist
set -e
cd "$(dirname "$0")"
mkdir -p vendor/controls
B=https://cdn.jsdelivr.net/npm/three@0.160.0
curl -fL -o vendor/three.module.js $B/build/three.module.js
curl -fL -o vendor/controls/OrbitControls.js $B/examples/jsm/controls/OrbitControls.js
mkdir -p vendor/environments
curl -fL -o vendor/environments/RoomEnvironment.js $B/examples/jsm/environments/RoomEnvironment.js || true
rm -rf dist && mkdir dist && cp -r index.html src vendor dist/
echo "ساخت dist کامل شد. برای اجرا: bash serve.sh"
