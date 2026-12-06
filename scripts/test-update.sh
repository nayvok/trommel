#!/bin/bash
# Exercise `trommel update` against a local release mirror.
#
# No GitHub access, no D-Bus and no display: the script serves a SHA256SUMS and
# a fake .deb on 127.0.0.1 and points the test-only TROMMEL_RELEASES_BASE hook at
# it. It checks the JSON contract, the verified download, the digest mismatch
# path and the malformed-manifest path.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
WORK="$(mktemp -d)"
SERVER_PID=""
FAILS=0

pass() { printf '\033[1;32m  \u2713 %s\033[0m\n' "$*"; }
fail() { printf '\033[1;31m  \u2717 %s\033[0m\n' "$*"; FAILS=$((FAILS + 1)); }

cleanup() {
    status=$?
    [ -n "$SERVER_PID" ] && kill "$SERVER_PID" 2>/dev/null || true
    if [ "$status" -eq 0 ] && [ "$FAILS" -eq 0 ]; then
        rm -rf "$WORK"
    else
        echo "work directory kept: $WORK" >&2
    fi
}
trap cleanup EXIT

json_field() {
    python3 -c 'import json,sys; print(json.load(sys.stdin)[sys.argv[1]])' "$1"
}

expect_eq() {
    local expected="$1" actual="$2" what="$3"
    if [ "$expected" = "$actual" ]; then
        pass "$what"
    else
        fail "$what (expected '$expected', got '$actual')"
    fi
}

step() { printf '\n\033[1;34m== %s ==\033[0m\n' "$*"; }

step "Build the CLI"
cargo build -q -p trommel
BIN="$ROOT/target/debug/trommel"
[ -x "$BIN" ] || { echo "missing $BIN" >&2; exit 1; }
VERSION="$("$BIN" --version | awk '{print $2}')"
[ -n "$VERSION" ] || { echo "cannot read the CLI version" >&2; exit 1; }
pass "CLI built ($VERSION)"

step "Prepare the release mirror"
SERVER="$WORK/server"
mkdir -p "$SERVER/latest/download" "$SERVER/download/v99.0.0" \
         "$WORK/config" "$WORK/state" "$WORK/cache" "$WORK/data"
printf '!<arch>\ndebian-binary\n' > "$SERVER/download/v99.0.0/trommel_99.0.0_amd64.deb"
DEB_SHA="$(sha256sum "$SERVER/download/v99.0.0/trommel_99.0.0_amd64.deb" | awk '{print $1}')"
ZERO_SHA="0000000000000000000000000000000000000000000000000000000000000000"
cat > "$SERVER/latest/download/SHA256SUMS" <<EOF
$DEB_SHA  trommel_99.0.0_amd64.deb
$DEB_SHA  trommel_amd64.deb
$ZERO_SHA  trommel-install.sh
EOF

python3 - "$SERVER" > "$WORK/port" 2> "$WORK/server.log" <<'PY' &
import functools
import http.server
import socketserver
import sys

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=sys.argv[1])


class Server(socketserver.TCPServer):
    allow_reuse_address = True


with Server(("127.0.0.1", 0), handler) as httpd:
    print(httpd.server_address[1], flush=True)
    httpd.serve_forever()
PY
SERVER_PID=$!
for _ in $(seq 1 50); do
    [ -s "$WORK/port" ] && break
    sleep 0.1
done
PORT="$(cat "$WORK/port" 2>/dev/null || true)"
if [ -z "$PORT" ]; then
    cat "$WORK/server.log" >&2
    echo "the loopback server did not start" >&2
    exit 1
fi
pass "release mirror on 127.0.0.1:$PORT"

export XDG_CONFIG_HOME="$WORK/config"
export XDG_STATE_HOME="$WORK/state"
export XDG_CACHE_HOME="$WORK/cache"
export XDG_DATA_HOME="$WORK/data"
export TROMMEL_RELEASES_BASE="http://127.0.0.1:$PORT"
unset TROMMEL_UPDATE_MANIFEST

step "Check an available release"
CHECK_JSON="$("$BIN" update --json)"
expect_eq "available" "$(printf '%s' "$CHECK_JSON" | json_field status)" "status is available"
expect_eq "99.0.0" "$(printf '%s' "$CHECK_JSON" | json_field latest)" "latest version is 99.0.0"
expect_eq "trommel_99.0.0_amd64.deb" "$(printf '%s' "$CHECK_JSON" | json_field deb_name)" "versioned package is named"
expect_eq "$DEB_SHA" "$(printf '%s' "$CHECK_JSON" | json_field sha256)" "manifest digest is reported"
expect_eq "$VERSION" "$(printf '%s' "$CHECK_JSON" | json_field current)" "current version is reported"

step "Download and verify the package"
DOWNLOAD_JSON="$("$BIN" update --download --json)"
DOWNLOAD_PATH="$(printf '%s' "$DOWNLOAD_JSON" | json_field download_path)"
if [ -f "$DOWNLOAD_PATH" ]; then
    pass "package downloaded to $DOWNLOAD_PATH"
else
    fail "download_path does not name a file: $DOWNLOAD_PATH"
fi
case "$DOWNLOAD_PATH" in
    "$WORK"/cache/trommel/updates/*) pass "package is in the XDG cache" ;;
    *) fail "package is outside the XDG cache: $DOWNLOAD_PATH" ;;
esac
if [ "$(sha256sum "$DOWNLOAD_PATH" | awk '{print $1}')" = "$DEB_SHA" ]; then
    pass "SHA-256 matches the manifest"
else
    fail "SHA-256 does not match the manifest"
fi
if [ "$(head -c 8 "$DOWNLOAD_PATH")" = '!<arch>' ]; then
    pass "download kept the Debian archive header"
else
    fail "download does not look like a Debian package"
fi

step "Up-to-date manifest"
cat > "$SERVER/latest/download/SHA256SUMS" <<EOF
$DEB_SHA  trommel_0.0.1_amd64.deb
EOF
UP_JSON="$("$BIN" update --json)"
expect_eq "up_to_date" "$(printf '%s' "$UP_JSON" | json_field status)" "status is up_to_date"
expect_eq "0.0.1" "$(printf '%s' "$UP_JSON" | json_field latest)" "latest version is 0.0.1"
UP_DOWNLOAD="$("$BIN" update --download --json)"
if printf '%s' "$UP_DOWNLOAD" | python3 -c 'import json,sys; sys.exit(0 if json.load(sys.stdin)["download_path"] is None else 1)'; then
    pass "--download on up_to_date writes nothing"
else
    fail "--download on up_to_date reported a file"
fi

step "Bad digest is rejected"
cat > "$SERVER/latest/download/SHA256SUMS" <<EOF
$ZERO_SHA  trommel_99.0.0_amd64.deb
EOF
rm -f "$WORK/cache/trommel/updates/trommel_99.0.0_amd64.deb"
if "$BIN" update --download --json > "$WORK/bad.json" 2> "$WORK/bad.err"; then
    fail "download accepted a manifest with the wrong digest"
else
    pass "wrong digest exits non-zero"
fi
if [ ! -f "$WORK/cache/trommel/updates/trommel_99.0.0_amd64.deb" ]; then
    pass "no final package was left behind"
else
    fail "a package survived the digest failure"
fi

step "Malformed manifest is rejected"
printf 'not a release manifest\n' > "$SERVER/latest/download/SHA256SUMS"
if "$BIN" update --json > /dev/null 2> "$WORK/malformed.err"; then
    fail "a malformed manifest was accepted"
else
    pass "malformed manifest exits non-zero"
fi

echo
if [ "$FAILS" -eq 0 ]; then
    printf '\033[1;32mUPDATE CHECK: ALL GREEN\033[0m\n'
else
    printf '\033[1;31mUPDATE CHECK FAILURES: %s\033[0m\n' "$FAILS"
    exit 1
fi
