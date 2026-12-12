#!/usr/bin/env bash
# 사용: deploy/pi/deploy.sh <git 참조> [current|staging]
#   공개:  deploy/pi/deploy.sh v1.29.1            → https://lealnspire.<tailnet>.ts.net (Funnel 공개)
#   시험:  deploy/pi/deploy.sh feature/x staging  → https://lealnspire.<tailnet>.ts.net:8443 (tailnet 전용)
#   시험에서 확인한 빌드를 그대로 공개:  deploy/pi/deploy.sh --promote  (staging이 가리키는 폴더로 current 전환, 다시 빌드 안 함)
# 1) 참조를 임시 작업 트리로 꺼내 루트(/) base로 빌드 2) 파이 ~/lealnspire/site/releases/<이름>에 업로드 3) 링크 원자 전환
# PI_HOST=local 이면 파이 위에서 직접 실행(ssh·rsync 원격 없이 로컬 복사)
set -euo pipefail
HOST=${PI_HOST:-raspberry-posting}
SITE='~/lealnspire/site'
run() { if [ "$HOST" = local ]; then bash -c "$1"; else ssh "$HOST" "$1"; fi; }

if [ "${1:-}" = --promote ]; then
  run "cd $SITE && T=\$(readlink staging) && test -n \"\$T\" && ln -sfn \"\$T\" current.new && mv -T current.new current && echo current=\$(readlink current)"
  exit 0
fi

REF=${1:?git 참조(태그·브랜치·커밋) 필요}; TARGET=${2:-current}
case "$TARGET" in current|staging) ;; *) echo "대상은 current 또는 staging" >&2; exit 1;; esac
REPO=$(git rev-parse --show-toplevel)
SHA=$(git -C "$REPO" rev-parse --short "$REF^{commit}")
# 태그면 태그 이름, 아니면 <참조>-<커밋> (슬래시는 _로)
if git -C "$REPO" show-ref --verify -q "refs/tags/$REF"; then NAME=$REF; else NAME="${REF//\//_}-$SHA"; fi
WT=$(mktemp -d)/lealnspire-$SHA
git -C "$REPO" worktree add --detach "$WT" "$REF" >/dev/null
trap 'git -C "$REPO" worktree remove --force "$WT"' EXIT
ln -s "$REPO/node_modules" "$WT/node_modules"
(cd "$WT" && npx vite build --base=/ --logLevel warn)
run "mkdir -p $SITE/releases/$NAME"
if [ "$HOST" = local ]; then rsync -a --delete "$WT/dist/" "$HOME/lealnspire/site/releases/$NAME/"
else rsync -a --delete "$WT/dist/" "$HOST:lealnspire/site/releases/$NAME/"; fi
run "cd $SITE && ln -sfn releases/$NAME $TARGET.new && mv -T $TARGET.new $TARGET && echo $TARGET=\$(readlink $TARGET)"
