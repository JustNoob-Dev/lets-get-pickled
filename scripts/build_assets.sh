#!/usr/bin/env bash
set -euo pipefail

# Reproducible Asset Build Pipeline (Phase 1)
# 1. Runs Swift chroma-key + despill + foot-baseline atlas builder (assets/raw -> assets/processed)
# 2. Compresses character sheets, portraits, and court backgrounds to WebP via ffmpeg

cd "$(dirname "$0")/.."
FFMPEG="${FFMPEG:-$(command -v ffmpeg || echo /Users/jstnmrc/.local/bin/ffmpeg)}"

echo "[1/3] Building foot-aligned PNG atlases & JSON metadata..."
swift scripts/build_assets.swift

echo "[2/3] Encoding character atlases & portraits to WebP..."
for png in assets/processed/characters/*.png; do
  webp="${png%.png}.webp"
  "$FFMPEG" -y -loglevel error -i "$png" -c:v libwebp -quality 84 -alpha_quality 95 "$webp"
  rm -f "$png"
done

# Also generate compressed WebP for gray_visor & skeleton from existing cleaned PNGs
for extra in gray_visor_sheet gray_visor skeleton_sheet skeleton; do
  if [ -f "assets/characters/${extra}.png" ]; then
    "$FFMPEG" -y -loglevel error -i "assets/characters/${extra}.png" -c:v libwebp -quality 84 -alpha_quality 95 "assets/processed/characters/${extra}.webp"
  fi
done

echo "[3/3] Encoding court backgrounds to compressed 1280x720 WebP..."
"$FFMPEG" -y -loglevel error -i "assets/raw/Court/bg-barangay.jpg" -vf "scale=1280:720" -c:v libwebp -quality 82 "assets/processed/courts/molino2.webp"
"$FFMPEG" -y -loglevel error -i "assets/raw/Court/bg-barangay2.jpg" -vf "scale=1280:720" -c:v libwebp -quality 82 "assets/processed/courts/dulongbayan.webp"
"$FFMPEG" -y -loglevel error -i "assets/raw/Court/Creating_pickleball_court_backgr…_0fb1cb17.jpg" -vf "scale=1280:720" -c:v libwebp -quality 82 "assets/processed/courts/arena_early.webp"
"$FFMPEG" -y -loglevel error -i "assets/raw/Court/Creating_pickleball_court_backgr…_2acd36b6.jpg" -vf "scale=1280:720" -c:v libwebp -quality 82 "assets/processed/courts/arena_finals.webp"

echo "Done! Asset sizes:"
du -sh assets/characters assets/processed/characters assets/processed/courts
