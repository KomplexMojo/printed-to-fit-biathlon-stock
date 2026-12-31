#!/usr/bin/env bash
# Optional private deploy to your own server over SSH, served with `tailscale serve`.
# The public site is GitHub Pages (.github/workflows/pages.yml); this script is only for a private copy.
#
# Settings come from deploy.env (gitignored), for example:
#   DEPLOY_HOST=my-ssh-host
#   PUBLIC_URL=https://my-box.my-tailnet.ts.net:8443/
#   HTTPS_PORT=8443
#
# HTTPS_PORT is where to start looking: if another app has that port, the next open one is used.
# Once the site has a port it keeps it, because the port is part of its address.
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
echo "==> port"
FOLDER="$(ssh "$HOST" 'printf %s "$HOME"')/$REMOTE_DIR/current"
STATUS="$(ssh "$HOST" "tailscale serve status --json")"
LISTENING="$(ssh "$HOST" "ss -Hltn" | awk '{ sub(/.*:/, "", $4); print $4 }' | sort -un | paste -sd, -)"
PICK="$(node tools/serve-port.mjs "$FOLDER" "$HTTPS_PORT" "$LISTENING" <<<"$STATUS")"
PORT="${PICK#* }"
if [[ "$PICK" == new* ]]; then
  ssh "$HOST" "tailscale serve --bg --https=$PORT --set-path / \$HOME/$REMOTE_DIR/current"
fi
# The address with the port the site really has.
SITE_URL="$(node -e 'const u = new URL(process.argv[1]); u.port = process.argv[2]; console.log(u.href.replace(/\/?$/, "/"))' "$PUBLIC_URL" "$PORT")"
echo "    $PICK"
[[ "$PORT" == "$HTTPS_PORT" ]] || echo "    port $HTTPS_PORT is not this site's: it is on $PORT. Set HTTPS_PORT and PUBLIC_URL in deploy.env to match."

echo "==> check"
# Checked from this machine: the box cannot reach its own Tailscale HTTPS name.
code="$(curl -s -o /dev/null -w '%{http_code}' "${SITE_URL}sw.js")"
served="$(curl -s "${SITE_URL}sw.js" | grep -o 'const BUILD = "[a-z0-9]*"' || true)"
echo "    sw.js HTTP $code, $served"
[[ "$code" == 200 && "$served" == *"$HASH"* ]] || { echo "deploy check failed" >&2; exit 1; }
echo "Deployed $HASH to $SITE_URL"
