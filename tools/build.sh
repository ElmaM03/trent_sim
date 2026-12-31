#!/bin/sh
# Collects the files the game needs into dist/, and nothing else. Cloudflare runs this before every deploy.
set -e
cd "$(dirname "$0")/.."
rm -rf dist
mkdir dist
cp -R index.html src data LICENSE-toolkit.txt dist/
echo "dist is ready"
