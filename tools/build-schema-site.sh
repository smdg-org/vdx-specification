#!/usr/bin/env bash
# Builds the GitHub Pages site that serves every released schema at its $id
# (spec/04-versioning.md §4.3):
#
#   https://smdg-org.github.io/vdx-specification/schema/<MAJOR>.<MINOR>/<path>
#
# For each released MAJOR.MINOR, the schemas come from its highest patch tag
# (vMAJOR.MINOR.PATCH), so a patch release replaces descriptions only and an
# untagged change on main is never published. Fails if a schema's $id does not
# match the URL it is published at.
#
#   tools/build-schema-site.sh [out-dir]    (default: _site)
set -euo pipefail

out="${1:-_site}"
base="https://smdg-org.github.io/vdx-specification/schema"
rm -rf "$out"
mkdir -p "$out/schema"

tags=$(git tag --list 'v[0-9]*.[0-9]*.[0-9]*' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V || true)
if [ -z "$tags" ]; then
  echo "no release tags (vMAJOR.MINOR.PATCH); nothing to publish" >&2
  exit 1
fi

# Highest patch per MAJOR.MINOR (tags are sorted ascending, so the last one wins).
declare -A latest
for t in $tags; do
  v="${t#v}"
  latest["${v%.*}"]="$t"
done

for minor in $(printf '%s\n' "${!latest[@]}" | sort -V); do
  tag="${latest[$minor]}"
  dest="$out/schema/$minor"
  mkdir -p "$dest"
  git archive "$tag" schema | tar -x -C "$dest" --strip-components=1
  while IFS= read -r f; do
    rel="${f#"$dest"/}"
    id=$(node -e 'process.stdout.write(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).$id ?? "")' "$f")
    if [ "$id" != "$base/$minor/$rel" ]; then
      echo "$tag schema/$rel: \$id is \"$id\", expected \"$base/$minor/$rel\"" >&2
      exit 1
    fi
  done < <(find "$dest" -name '*.json' | sort)
  echo "schema/$minor <- $tag ($(find "$dest" -name '*.json' | wc -l) schemas)"
done

touch "$out/.nojekyll"
