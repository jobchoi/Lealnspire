#!/usr/bin/env bash
# 사용: scripts 밖에서 실행 — deploy/pi/deploy.sh <버전태그>  예: deploy/pi/deploy.sh v1.26.0
# 1) 태그를 임시 작업 트리로 꺼내 루트(/) base로 빌드 2) 파이 ~/lealnspire/site/releases/<태그>에 업로드 3) current 링크 전환
set -euo pipefail
TAG=${1:?버전 태그 필요}; HOST=${PI_HOST:-raspberry-posting}; REPO=$(git rev-parse --show-toplevel)
WT=$(mktemp -d)/lealnspire-$TAG
git -C "$REPO" worktree add --detach "$WT" "$TAG" >/dev/null
trap 'git -C "$REPO" worktree remove --force "$WT"' EXIT
ln -s "$REPO/node_modules" "$WT/node_modules"
(cd "$WT" && npx vite build --base=/ --logLevel warn)
ssh "$HOST" "mkdir -p ~/lealnspire/site/releases/$TAG"
rsync -a --delete "$WT/dist/" "$HOST:lealnspire/site/releases/$TAG/"
ssh "$HOST" "cd ~/lealnspire/site && ln -sfn releases/$TAG current.new && mv -T current.new current && readlink current"
