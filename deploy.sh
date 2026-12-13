#!/usr/bin/env bash
# Build the plugin and install it into an Obsidian vault's plugins folder.
# Usage: ./deploy.sh [vault-plugin-dir]
#   Default target: $OBSIDIAN_PLUGIN_DIR or the dev-01 vault.
set -euo pipefail

cd "$(dirname "$0")"

TARGET="${1:-${OBSIDIAN_PLUGIN_DIR:-$HOME/Repos/obsidian-vaults/dev-01/.obsidian/plugins/lm-studio-connect}}"

echo "Building..."
npm run build

echo "Deploying to: $TARGET"
mkdir -p "$TARGET"
cp main.js manifest.json styles.css "$TARGET/"

echo "Done. Reload Obsidian (or toggle the plugin) to pick up the new build."
