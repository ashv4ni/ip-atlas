#!/usr/bin/env bash
# Publish the existing static site using the authenticated GitHub CLI account.
set -euo pipefail

site_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd -- "$site_dir"

repo_name="${1:-ip-atlas}"
if [[ ! "$repo_name" =~ ^[A-Za-z0-9][A-Za-z0-9._-]*$ ]]; then
  printf '%s\n' 'Tên repository không hợp lệ. Ví dụ: bash deploy-github.sh ip-atlas'
  exit 1
fi

for program in gh git node npm; do
  if ! command -v "$program" >/dev/null 2>&1; then
    printf 'Cần cài %s trước khi triển khai.\n' "$program" >&2
    exit 1
  fi
done

if [[ ! -e "$site_dir/.git" ]]; then
  git init
  git symbolic-ref HEAD refs/heads/main
fi
if [[ "$(git rev-parse --show-toplevel)" != "$site_dir" ]]; then
  printf '%s\n' 'Thư mục IP Atlas cần là repository Git riêng.' >&2
  exit 1
fi
if [[ "$(git branch --show-current)" != main ]]; then
  printf '%s\n' 'Hãy chuyển về nhánh main trước khi triển khai.' >&2
  exit 1
fi

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  printf '%s\n' 'Đăng nhập GitHub qua trình duyệt; không cần dán token vào script.'
  gh auth login --hostname github.com --git-protocol https --web --scopes workflow
fi

profile="$(gh api user --jq '[.login, (.id|tostring), (.name // .login)] | @tsv')"
IFS=$'\t' read -r account account_id author_name <<< "$profile"
repo="$account/$repo_name"
repo_url="https://github.com/$repo"
origin="$(git remote get-url origin 2>/dev/null || true)"

if [[ -n "$origin" ]]; then
  case "$origin" in
    "$repo_url"|"$repo_url.git"|"git@github.com:$repo"|"git@github.com:$repo.git") ;;
    *)
      printf '%s\n' 'Remote origin đang trỏ tới repository khác. Script đã dừng.' >&2
      exit 1
      ;;
  esac
  gh repo view "$repo" --json nameWithOwner --jq .nameWithOwner
elif gh repo view "$repo" --json nameWithOwner >/dev/null 2>&1; then
  printf 'Repository %s đã tồn tại và chưa được liên kết với mã nguồn này.\n' "$repo" >&2
  printf '%s\n' 'Chọn tên khác, ví dụ: bash deploy-github.sh ip-atlas-report' >&2
  exit 1
fi

npm run check

# Set identity only for this checkout, preserving existing Git identity settings.
if ! git config user.name >/dev/null; then
  git config --local user.name "$author_name"
fi
if ! git config user.email >/dev/null; then
  git config --local user.email "$account_id+$account@users.noreply.github.com"
fi

# Use gh's credential helper for this checkout without storing a token in Git.
git config --local credential.https://github.com.helper ''
git config --local --add credential.https://github.com.helper '!gh auth git-credential'

git add -- .gitignore .github dist README.md DESIGN.md REVIEW-CHANGES.md compose.yaml package.json \
  verify.mjs tests/test_browser.py deploy-github.sh
if ! git diff --cached --quiet; then
  git commit -m 'Publish IP Atlas with GitHub Pages'
fi

if [[ -z "$origin" ]]; then
  gh repo create "$repo" --public --source "$site_dir" --remote origin \
    --description 'Phân tích kỹ thuật IPv4: web tương tác, mô phỏng và 15 slide báo cáo.'
fi
git push --set-upstream origin main

# An initial push creates main. Enable Pages, then explicitly dispatch a fresh run.
if gh api "repos/$repo/pages" >/dev/null 2>&1; then
  gh api --method PUT "repos/$repo/pages" -f build_type=workflow >/dev/null
else
  gh api --method POST "repos/$repo/pages" -f build_type=workflow >/dev/null
fi

previous_run="$(gh run list --repo "$repo" --workflow deploy-pages.yml \
  --branch main --event workflow_dispatch --limit 1 --json databaseId \
  --jq '.[0].databaseId // empty')"
gh workflow run deploy-pages.yml --repo "$repo" --ref main

run_id=''
for ((attempt=1; attempt<=24; attempt++)); do
  candidate="$(gh run list --repo "$repo" --workflow deploy-pages.yml \
    --branch main --event workflow_dispatch --limit 1 --json databaseId \
    --jq '.[0].databaseId // empty')"
  if [[ -n "$candidate" && "$candidate" != "$previous_run" ]]; then
    run_id="$candidate"
    break
  fi
  sleep 5
done
if [[ -z "$run_id" ]]; then
  printf 'Chưa tìm thấy lượt triển khai mới. Kiểm tra: %s/actions\n' "$repo_url" >&2
  exit 1
fi

gh run watch "$run_id" --repo "$repo" --exit-status
site_url="$(gh api "repos/$repo/pages" --jq .html_url)"
printf '\nĐã triển khai thành công.\nWebsite: %s\nMã nguồn: %s\n' "$site_url" "$repo_url"
