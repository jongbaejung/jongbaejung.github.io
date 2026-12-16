#!/bin/bash
# 폰스윙 골프 배포 원샷 스크립트 (워치 클럽·에임 명령 + 안내문구)
cd "$HOME" || exit 1
echo "== 1) 현재 public 파일 수"; ls "$HOME/public" | wc -l
echo "== 2) firebase 로그인"; firebase login:list 2>&1 | head -5
echo "== 3) 번들 받기"
for i in 1 2 3; do
  curl -sL -o p1216.tgz https://jongbaejung.github.io/p1216.tgz && [ -s p1216.tgz ] && break
  sleep 2
done
md5sum p1216.tgz
echo "== 4) 풀어서 public 에 덮어쓰기"
tar xzf p1216.tgz -C "$HOME/public" || exit 1
md5sum "$HOME/public/golf-game.html" "$HOME/public/hub.html" "$HOME/public/sw.js"
echo "== 5) firebase 배포"
firebase deploy --only hosting --project golf-score-1905 --non-interactive 2>&1 | tail -25
echo "== 6) 정리"
rm -f p1216.tgz
md5sum "$HOME/public/golf-game.html" "$HOME/public/sw.js"
echo "== ALL DONE"
