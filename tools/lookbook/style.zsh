#!/bin/zsh
set -eu
if (( $# < 3 || $# > 6 )); then
  echo "Usage: style.zsh 'styling direction' model.jpg garment.jpg [more photos...]" >&2
  exit 2
fi
studio="${HWV_STUDIO:-${0:A:h:h:h}/.hwv-studio}"
export HF_HUB_OFFLINE=1
export HF_HUB_DISABLE_TELEMETRY=1
direction="$1"
shift
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
typeset -a refs
for src in "$@"; do
  ref="$work/ref-${#refs}.jpg"
  sips -Z 544 -s format jpeg "${src:A}" --out "$ref" >/dev/null
  refs+=("$ref")
done
out=$(mktemp -d "$PWD/AI-styled lookbook $(date +%Y%m%d-%H%M%S)-XXXXXX")
"$studio/bin/mflux-generate-flux2-edit" --no-exif --low-ram --base-model flux2-klein-4b --model "$studio/klein" \
  --image-paths "${refs[@]}" --steps 4 --seed 76 --width 640 --height 800 \
  --prompt "A candid full-length photograph for Holliewood & Vine. Keep the exact adult woman, face, body proportions, natural skin texture and hair of image 1. Show her full head and both shoes, relaxed hands and an easy expression. Match garment details and colors from the reference photographs. $direction" \
  --output "$out/Preview.png"
echo "$out"
