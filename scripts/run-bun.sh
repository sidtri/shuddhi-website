#!/usr/bin/env sh
# Runs Bun from PATH (CI / normal shells) or ~/.bun/bin (fresh local shells).
if command -v bun >/dev/null 2>&1; then
  exec bun "$@"
fi
exec "$HOME/.bun/bin/bun" "$@"
