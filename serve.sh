#!/data/data/com.termux/files/usr/bin/bash
cd "$(dirname "$0")/dist" && echo "مرورگر را باز کنید: http://localhost:8080" && python3 -m http.server 8080
