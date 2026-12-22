#!/usr/bin/env bash
# Prints the e2e specs (paths relative to app/) to run for a push, or:
#   empty string  -> run the whole suite (unknown or non-content change, no usable base commit)
#   __none__      -> only chapter content changed and no matching spec exists; skip e2e
set -euo pipefail

event="${1:-}"
before="${2:-}"
after="${3:-HEAD}"

if [ "$event" != push ] || printf '%s' "$before" | grep -Eq '^0*$' || ! git cat-file -e "$before^{commit}" 2>/dev/null; then
  exit 0
fi

specs=''
add() { case " $specs " in *" $1 "*) ;; *) specs="$specs $1" ;; esac; }

while IFS= read -r f; do
  [ -n "$f" ] || continue
  case "$f" in
    app/tests/*.spec.ts)
      if [ -f "$f" ]; then add "${f#app/}"; fi
      ;;
    app/scripts/speed-reading-plugin.ts|app/src/lib/speedAssets.ts)
      ;;
    content/translations/*/*/*.md|content/books/*/chapters/*.md)
      book=$(printf '%s' "$f" | cut -d/ -f3)
      n=$(basename "$f" | sed -E 's/^0*([0-9]+)-.*/\1/')
      case "$n" in ''|*[!0-9]*) exit 0 ;; esac
      if [ "$book" = la-fille-de-fantomas ]; then glob="app/tests/fille-chapter${n}-*.spec.ts"; else glob="app/tests/chapter${n}-*.spec.ts"; fi
      for spec in $(compgen -G "$glob" || true); do add "${spec#app/}"; done
      ;;
    *)
      exit 0
      ;;
  esac
done < <(git diff --name-only --diff-filter=AMRD "$before" "$after")

specs=$(printf '%s' "$specs" | sed 's/^ *//')
if [ -z "$specs" ]; then echo '__none__'; else echo "$specs"; fi
