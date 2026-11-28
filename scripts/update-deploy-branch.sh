#!/usr/bin/env bash
# Perbarui branch `deploy/backend`: berisi HANYA folder backend/ dari branch main.
# Dipakai STB, supaya kode app (src/, assets/, docs/) tidak ikut terunduh.
#
# Pemakaian (dari root repo, di Git Bash):
#   bash scripts/update-deploy-branch.sh          # perbarui branch lokal saja
#   bash scripts/update-deploy-branch.sh --push   # perbarui lalu push ke GitHub
#
# Cara kerja: mengambil "tree" folder backend/ milik main, membungkusnya lagi dalam folder
# backend/, lalu membuat commit baru di atas deploy/backend. Riwayat deploy/backend selalu
# maju (fast-forward), jadi di STB cukup `git pull`.
set -euo pipefail

SOURCE="${SOURCE_BRANCH:-main}"
TARGET="deploy/backend"

backend_tree=$(git rev-parse "${SOURCE}:backend")
# Tree baru yang isinya hanya satu folder: backend/
new_tree=$(printf '040000 tree %s\tbackend\n' "$backend_tree" | git mktree)

parent=$(git rev-parse -q --verify "refs/heads/${TARGET}" || true)
if [ -n "$parent" ] && [ "$(git rev-parse "${parent}^{tree}")" = "$new_tree" ]; then
  echo "${TARGET} sudah sama dengan backend/ di ${SOURCE}. Tidak ada yang berubah."
else
  message="deploy: backend dari ${SOURCE} $(git rev-parse --short "$SOURCE")"
  commit=$(git commit-tree "$new_tree" ${parent:+-p "$parent"} -m "$message")
  git branch -f "$TARGET" "$commit"
  echo "${TARGET} → $(git rev-parse --short "$commit") (${message})"
fi

if [ "${1:-}" = "--push" ]; then
  git push origin "${TARGET}:${TARGET}"
fi
