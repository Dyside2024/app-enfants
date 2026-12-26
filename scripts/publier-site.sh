#!/usr/bin/env bash
# Prépare le dossier site/ publié sur GitHub Pages (lancé par .github/workflows/deploy.yml) :
#   site/        l'app des enfants, au dernier commit qui a modifié version-enfants.txt
#   site/essai/  la version d'essai, au dernier commit
#
# L'app des enfants n'est construite qu'une fois par version, puis gardée dans la « release »
# version-enfants de GitHub. La reconstruire à chaque push pourrait changer le nom de quelques
# fichiers, et l'iPad se mettrait à jour pour rien.
# À la moindre erreur, tout s'arrête et le site en ligne ne change pas.
set -euo pipefail
cd "$(dirname "$0")/.."

RELEASE=version-enfants
version=$(git log -1 --format=%H -- version-enfants.txt)
[ -n "$version" ] || { echo "version-enfants.txt introuvable dans l'historique"; exit 1; }
archive="site-$version.tar.gz"
tmp=$(mktemp -d)

echo "== Version d'essai : $(git rev-parse --short HEAD)"
npm ci
npm run build:essai

echo "== App des enfants : ${version:0:7}"
# La liste doit répondre : une panne de GitHub ne doit pas être prise pour une archive absente.
gh api "repos/$GITHUB_REPOSITORY/releases?per_page=100" --jq '.[].tag_name' > "$tmp/releases"
if ! grep -qx "$RELEASE" "$tmp/releases"; then
  gh release create "$RELEASE" --target "$version" --title "App des enfants" \
    --notes "Versions publiées de l'app des enfants. Fichiers utilisés par scripts/publier-site.sh : ne pas supprimer."
fi
gh release view "$RELEASE" --json assets --jq '.assets[].name' > "$tmp/archives"

rm -rf site
mkdir site
if grep -qx "$archive" "$tmp/archives"; then
  echo "Déjà construite : on la remet telle quelle."
  gh release download "$RELEASE" --pattern "$archive" --dir "$tmp"
else
  echo "Nouvelle version : construction."
  git worktree add --detach "$tmp/enfants" "$version"
  (cd "$tmp/enfants" && npm ci && npm run build)
  tar czf "$tmp/$archive" -C "$tmp/enfants/dist" .
  gh release upload "$RELEASE" "$tmp/$archive"
fi
tar xzf "$tmp/$archive" -C site
cp -r dist-essai site/essai
test -f site/index.html && test -f site/sw.js && test -f site/essai/index.html
