#!/usr/bin/env bash
# Optional private deploy to your own server over SSH, served with `tailscale serve`.
# The public site is GitHub Pages (.github/workflows/pages.yml); this script is only for a private copy.
#
# Settings come from deploy.env (gitignored), for example:
#   DEPLOY_HOST=my-ssh-host
#   PUBLIC_URL=https://my-box.my-tailnet.ts.net:8443/
#   HTTPS_PORT=8443
#
# What it does: runs the tests, builds a copy with a content-hashed sw.js, rsyncs it to
# ~/$REMOTE_DIR/releases/<stamp> on the host, swaps the `current` symlink and checks it is served.
set -euo pipefail

cd "$(dirname "$0")"
[[ -f deploy.env ]] && source deploy.env
: "${DEPLOY_HOST:?set DEPLOY_HOST in deploy.env}" "${PUBLIC_URL:?set PUBLIC_URL in deploy.env}"
HOST="$DEPLOY_HOST"
REMOTE_DIR="${REMOTE_DIR:-www/biathlon-fit}"      # relative to the remote home
HTTPS_PORT="${HTTPS_PORT:-8443}"

echo "==> tests and schema"
node tools/build-schema.mjs
npm test --silent

echo "==> build"
BUILD_DIR="$(mktemp -d)"
trap 'rm -rf "$BUILD_DIR"' EXIT
FILES=(index.html licences.html print-services.html manifest.webmanifest sw.js css js img icons schema samples)
cp -R "${FILES[@]}" "$BUILD_DIR/"
HASH="$(cd "$BUILD_DIR" && find . -type f -print0 | sort -z | xargs -0 shasum | shasum | cut -c1-10)"
sed -i '' "s/const BUILD = \"dev\";/const BUILD = \"$HASH\";/" "$BUILD_DIR/sw.js"
grep -q "const BUILD = \"$HASH\";" "$BUILD_DIR/sw.js" || { echo "could not stamp sw.js" >&2; exit 1; }
echo "    build $HASH"

echo "==> upload to $HOST:~/$REMOTE_DIR"
RELEASE="releases/$(date +%Y%m%d-%H%M%S)-$HASH"
ssh "$HOST" "mkdir -p ~/$REMOTE_DIR/releases"
rsync -az --delete "$BUILD_DIR/" "$HOST:~/$REMOTE_DIR/$RELEASE/"
# Swap the "current" symlink in one step, keep the last 5 releases.
ssh "$HOST" "cd ~/$REMOTE_DIR && chmod -R a+rX $RELEASE && ln -sfn $RELEASE current.tmp && mv -Tf current.tmp current \
  && ls -1dt releases/* | tail -n +6 | xargs -r rm -rf"

# Own HTTPS port = own browser origin, so no other app's service worker on that host can capture it.
echo "==> tailscale serve :$HTTPS_PORT"
ssh "$HOST" "tailscale serve status --json | grep -q ':$HTTPS_PORT\"' || tailscale serve --bg --https=$HTTPS_PORT --set-path / \$HOME/$REMOTE_DIR/current"

echo "==> check"
# Checked from this machine: the box cannot reach its own Tailscale HTTPS name.
code="$(curl -s -o /dev/null -w '%{http_code}' "${PUBLIC_URL}sw.js")"
served="$(curl -s "${PUBLIC_URL}sw.js" | grep -o 'const BUILD = "[a-z0-9]*"' || true)"
echo "    sw.js HTTP $code, $served"
[[ "$code" == 200 && "$served" == *"$HASH"* ]] || { echo "deploy check failed" >&2; exit 1; }
echo "Deployed $HASH to $PUBLIC_URL"
