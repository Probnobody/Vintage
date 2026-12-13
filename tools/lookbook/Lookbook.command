#!/bin/zsh
set -eu
here="${0:A:h}"
pick_photo() {
  osascript - "$1" <<'APPLESCRIPT'
on run argv
  return POSIX path of (choose file with prompt (item 1 of argv) of type {"public.image"})
end run
APPLESCRIPT
}
action=$(osascript -e 'button returned of (display dialog "Holliewood & Vine" & return & "Make a private outfit preview or check an existing portrait against a real garment." buttons {"Cancel","Review","Style"} default button "Style")')
dest="$HOME/Downloads/Holliewood and Vine - Private previews"
mkdir -p "$dest"
cd "$dest"
if [[ "$action" == Style ]]; then
  model=$(pick_photo "Choose the approved adult model portrait")
  garment=$(pick_photo "Choose the genuine garment photo")
  direction=$(osascript -e 'text returned of (display dialog "What should change?" default answer "Replace the top with the one in image 2. Preserve the rest of the outfit and the setting.")')
  "$here/style.zsh" "$direction" "$model" "$garment"
else
  detail=$(pick_photo "Choose the genuine garment detail")
  export HWV_DETAIL=$(osascript -e 'text returned of (display dialog "Which verified detail should I check? (optional)" default answer "")')
  portrait=$(pick_photo "Choose the AI-styled portrait to check")
  "$here/review.zsh" "$detail" "$portrait"
fi
open "$dest"
