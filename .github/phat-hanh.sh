#!/bin/bash
# Chốt một bản phát hành trên main: tính số phiên bản từ git log, ghi commit tổng, gắn thẻ.
# Số mới = thẻ gần nhất tăng số giữa nếu có commit "feat" hoặc "Thêm …", không thì tăng số cuối.
# package.json đã được ai đó nâng cao hơn thế thì giữ số trong package.json.
#   bash .github/phat-hanh.sh <commit main trước lần gộp>
set -euo pipefail
truoc=$1

the=$(git tag --list 'v[0-9]*' --sort=-v:refname | head -1)
[ -z "$the" ] || truoc=$the
log=$(git log --no-merges --format=%s "$truoc..HEAD" | grep -vE '^(Gộp|Merge|Phiên bản) ' || true)
if [ -z "$log" ]; then echo "Không có gì mới để phát hành." >&2; exit 0; fi

so=$(node -p 'require("./package.json").version')
if [ -n "$the" ]; then
  IFS=. read -r a b c <<< "${the#v}"
  if grep -qiE '^(feat|thêm)' <<< "$log"; then moi="$a.$((b + 1)).0"; else moi="$a.$b.$((c + 1))"; fi
  so=$(printf '%s\n%s\n' "$so" "$moi" | sort -V | tail -1)
fi

npm version "$so" --no-git-tag-version --allow-same-version > /dev/null
printf 'Phiên bản %s\n\n%s\n' "$so" "$(sed 's/^/- /' <<< "$log")" > .git/loi-nhan
git commit -q --allow-empty -a -F .git/loi-nhan
git tag -a "v$so" -F .git/loi-nhan
echo "$so"
