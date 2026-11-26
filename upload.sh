#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

if [[ ! -d .git ]]; then
    git init -b main
fi

if ! git remote get-url origin >/dev/null 2>&1; then
    read -r -p "Paste the URL of your empty GitHub repository: " REPO_URL
    [[ "$REPO_URL" == https://github.com/*/*.git ]] || {
        echo "Use a GitHub HTTPS URL ending in .git" >&2
        exit 1
    }
    git remote add origin "$REPO_URL"
fi

# Cache the token in memory for a day; never save it in this project.
git config --local credential.helper 'cache --timeout=86400'

if [[ -z "$(git config user.name || true)" ]]; then
    read -r -p "Git commit name: " AUTHOR_NAME
    git config user.name "$AUTHOR_NAME"
fi
if [[ -z "$(git config user.email || true)" ]]; then
    read -r -p "Git commit email: " AUTHOR_EMAIL
    git config user.email "$AUTHOR_EMAIL"
fi

git add -A
if ! git diff --cached --quiet; then
    git commit -m "Add Star Skip arcade game"
fi

echo "Pushing Star Skip to GitHub..."
git push -u origin main
echo "Upload complete. Import this repository into Vercel or enable GitHub Pages to play online."
