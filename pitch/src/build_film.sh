#!/usr/bin/env bash
# Renders the film in all four languages, with sound and silent.
# Run from the repo root:  bash pitch/src/build_film.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
FFMPEG="${FFMPEG:-$(python -c 'import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())')}"
export FFMPEG
TMP="pitch/src/.build"
mkdir -p "$TMP"
python pitch/src/audio.py "$TMP/soundtrack.wav"

for lang in ru kk en tr; do
  # Russian is the main file, named as in the brief
  suffix=""
  [ "$lang" = ru ] || suffix="-$lang"
  silent="pitch/qoldau-film-30s${suffix}-silent.mp4"
  node pitch/src/render.cjs video "$lang" "$silent"
  "$FFMPEG" -y -loglevel error -i "$silent" -i "$TMP/soundtrack.wav" \
    -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "pitch/qoldau-film-30s${suffix}.mp4"
done
rm -rf "$TMP"
