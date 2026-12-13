# 다음 세션 안내 (NEXT_SESSION)

> 이 파일은 작업이 끝날 때마다 덮어씁니다. 작업 목록은 [TASKS.md](TASKS.md), 과거 기록은 [WORK_HISTORY.md](WORK_HISTORY.md)에 있습니다.

마지막 갱신: 2026-12-13 20:40 KST (클라우드 세션, 사용자 요청으로 여기서 멈춤 — 내일 새 PC에서 GPT 연동 후 이어 감)

### 지금 공장 미션 작업 (브랜치 `feature/T101c-mission-redesign`)

| 버전 | 내용 | 어디에 |
|---|---|---|
| v1.33.1 (T101b, `feature/T101b-mission-hints` 978498e) | 미션 ①②③ 안내 | **시험 주소(:8443) staging = releases/feature_T101b-mission-hints-978498e** |
| v1.34.0 (T101c, 624b44e) | 미션 화면 새 구조 A+B(한 화면, 점선 목표, 1~2 빈칸·3~5 자유 쌓기) | 파이 `~/lealnspire/site/releases/feature_T101c-mission-redesign-624b44e`에 빌드만, 시험 주소 미전환(공개 Funnel이라 사용자 직접 승인 필요) |
| v1.35.0 (T101d, 이 커밋) | 공장 이야기 3줄, 레일 위 집게 이동(든 상자는 집게 아래), 한 단계씩 0.8초·지금 블록 강조, 다른 더미 빨간 표시 | 커밋·push만, 파이 빌드 안 함 |

- 공개(current)는 v1.31.0 그대로. 시험 주소 :8443은 Funnel로 인터넷 공개 중(닫기: 프로젝트 메모 참고)
- **열린 사용자 의견(v1.34.0 화면 기준)**: "집게 옆에는 왜 있으며, 잎·달·해 더미는 왜 있으며, 과정이 있는 것도 아니고 실행하면 집게 옆에 위치해 있다 보니 모르는 사람이 보기에 불편". v1.35.0이 이에 대한 첫 답 — 사용자가 아직 못 봄
- **다음 할 일**: ① v1.35.0을 파이에서 빌드 → 사용자 "시험 주소 바꿔줘" 승인 받고 staging 전환 ② 아이패드 확인 의견 반영 ③ 더 필요하면 첫 진입 때 30초 '공장 둘러보기'(집게가 한 번 시범) 검토 ④ `e2e:quick` 전체는 이번엔 미실행(공장 E2E만 통과) → 병합 전 전체 실행
- 검증(클라우드): `npm run verify` 624 통과, E2E `factory-missions`·`factory` 29건 통과, 스크린샷 직접 확인(아이패드 세로·가로, 폰, 데스크톱, 실행 중)

이전 기록: **T101d 공장 미션 이야기·집게 이동·한 단계씩 v1.35.0** (T101c v1.34.0 위, 같은 브랜치) · **T101c 공장 미션 화면 새 구조 v1.34.0**(`feature/T101c-mission-redesign` = `feature/T101b-mission-hints` 위 = ALG1 통합판 위) 시험 주소 배포 → 사용자 아이패드 확인 대기, 공개는 v1.31.0 그대로(공개 전 v1.31.0 태그 있음 확인됨). 이전 기록: **T101 공장 미션 v1.32.0**(`feature/T101-factory-missions`, T100 위) 시험 주소 배포 예정, 공개는 v1.31.0. **T100 홈 월드 카드 바로 시작·테스트용 전체 개방 v1.31.0 공개 배포**(`feature/T100-home-world-start`, `feature/T99-turn-preview` v1.30.0 위). v1.31.1(잠긴 카드 화면 읽기 이름 정리)은 미배포 — 다음 배포 때 함께

**태그**: v1.29.3·v1.30.0·v1.31.0 있음(2026-12-13, 파이 배포 키 — 클라우드 세션은 여전히 403).

**사용자 할 일**: 홈 월드 카드 흔들림·바로 시작, 교사·보호자 화면 '모든 단계 열기' 실제 기기 확인

**다음 정리 작업**: `bugfix/ipad-touch` → `feature/T99-turn-preview` → `feature/T100-home-world-start`를 develop·master에 병합(사용자 확인 후). T100의 '마스터=관리자 화면 스위치'는 잠정 — 서버 계정(T84-8) 생기면 계정 권한으로 옮김

**ALG1 알고리즘 퍼즐 v1.33.0**(2026-12-13, `feature/ALG1-euler-maze` = T101 공장 미션 v1.32.0 위, PM 순서 결정): 한붓그리기 6개(손) + 벽 따라가기 미로 3개(블록, u6-4 뒤). verify 614·새 E2E 7개 통과. 시험 주소(:8443) 배포 → 사용자 아이패드 확인 → 공개 전 현재 공개 태그(v1.31.0) 확인 후 공개. 다음 묶음 후보는 TASKS ALG1

## 시작하는 법

- 먼저 [PROJECT_MAP.md](PROJECT_MAP.md) → 이 파일 → [TASKS.md](TASKS.md)
- 실행: `npm run dev` → http://localhost:5173 (영어: `?lang=en` 또는 홈의 언어 버튼)
- 검증: 평소 `npm run verify` + `npm run e2e:quick`, 릴리스 전 `npm run e2e` 전체 + `npm run e2e:prod` ([TESTING.md](TESTING.md)). 회사 PC는 무거운 작업 하나씩, 실패하면 그 파일만 단독 재실행
- 다른 PC에서 이어 갈 때: [RESUME_ELSEWHERE.md](RESUME_ELSEWHERE.md)
- 시작할 때 반드시 `git fetch origin --prune` → 원격 브랜치·이 파일 확인(두 PC가 같은 작업을 동시에 한 적 있음)

## 현재 상태

- **T98 아이패드 터치(2026-12-12)**: 사파리 길게 누르기 글자 선택·메뉴가 끌기를 끊는 것으로 추정해 수정(WORK_HISTORY 2026-12-12). 아이패드에서 여전히 안 되면 iPadOS 버전·증상부터 확인
- **v1.29.0 릴리스·파이 배포(2026-12-10)**: 놀이 화면 버튼 통일(T88-4), 기차 잔재 정리(T91-4), 우주·바다 한글 글꼴 복원. v1.28.0 내용(우주·바다 월드 등)도 이번에 함께 파이에 올라감. 기록은 WORK_HISTORY 2026-12-10
- **블로그 연계**: 배포 확인 → `docs/blog-inbox/v<버전>.md`(status: ready) push → '블로그 자동화' 세션에 신호 → 블로그 세션이 편집 → Claude가 사실 검토("검토 통과"/"수정 필요") → Blogger 발행(사용자 승인)
- **1~12단원 전 과정 완성**(정규 퍼즐 45개 + 보너스 2개), 영어 전체, T84 학습자 히스토리·대시보드
- 작업 방식(사용자): 구현 Codex, 기획·교차 검토 GPT 읽기 전용, Claude는 지시·E2E·QC·화면 수정·배포·기록. develop·master·release·태그 push는 전체 검증 통과 버전만. GPT 사용 기한이 얼마 남지 않아 Codex 작업을 앞당겨 쌓는 중(2026-12-10)
- **라즈베리파이**: https://lealnspire.tail1a38c1.ts.net (공개 Funnel). 새 버전은 `deploy/pi/deploy.sh <태그>`(이 PC에서 `ssh raspberry-posting` 됨, 2026-12-10). 확인은 파이 안에서 `docker compose exec -T web wget -qO- http://127.0.0.1:80/` + 외부 주소의 `index-*.js` 비교
- **Codex**: `codex exec -s workspace-write -C <작업 사본> -o <보고> "<지시>" < /dev/null`. 작업 사본(worktree)에 `node_modules` 심볼릭 링크. 로그인 확인은 `codex login status`만

## 마지막 검증 결과 (2026-12-10, 회사 PC WSL, Claude 실행, v1.29.0)

| 항목 | 결과 |
|---|---|
| `npm run verify` | 통과(테스트 587개) |
| `npm run e2e` | 834 통과·5 실패·5 건너뜀(1.7시간) → 실패 3개 파일 단독 재실행 23/23 통과(PC 부하로 인한 시간 초과) |
| `npm run e2e:prod` | 4개 통과 |
| 배포 확인 | 파이 컨테이너·외부 주소 모두 `index-D9jZJv2b.js`, 외부 200 |
| 미검증 | 실제 휴대폰 터치(사용자), 사파리·파이어폭스 |

## 다음 작업 (순서대로)

1. **`feature/T83-2-6-cleanup` 검증** (작업 사본 `~/workspace/Lealnspire-t83s`, GitHub에는 아직 안 올림). 커밋이 쌓인 순서:
   - T83-1 신호 대응표(`eventSignals.ts`)
   - **T86 '멈춘 장면 보기'**(사용자 결정 2026-12-10: 추천안 A + 짧은 관찰 문구, 고치기 퍼즐 13개, '고치기' 주 버튼·'멈춘 장면 보기' 보조). 지시서 `docs/handoff/T86.md`, 기획 `docs/design/T86-plan.md`
   - T83-2~7(실행 버튼 조건, `VariantCards`, `SignalStatusPanel`, `ListSearchPanel`, 실패 제목 함수, `FactoryPicture`). 지시서 `docs/handoff/T83-steps.md`, 기획 `docs/design/T83-plan.md`
   - 모두 Codex가 타입 검사만 함 → `npm run verify` → `npm run e2e:quick` → `fix.e2e.ts`·9~12단원·공장 화면 스크린샷 직접 확인
   - 알려진 QC 항목: '멈춘 장면 보기' 버튼만 아이콘 없이 글자 → 다른 결과 창 버튼처럼 아이콘+작은 글자로 맞출 것
   - 실패하면 커밋 단위로 원인 단계를 가른 뒤 `docs/handoff/<ID>-qc1.md`로 Codex 재요청
2. 통과하면 develop 병합 → v1.30.0 릴리스(사용자: "후속 작업들도 연이어서", 2026-12-10)·배포·블로그 브리프
3. 병합 뒤 작업 사본 `Lealnspire-t83`·`Lealnspire-t86`·`Lealnspire-t83s` 정리

### 사용자 결정 대기
- T92 전자 공방·T94 동화책 퀘스트 기획 문서 검토(`docs/design/`)
- T89 반복 블록 체험 의견, T84-8-다 시험 서버 결정표(`docs/design/server.md`)
- 블로그 프로젝트 GitHub 업로드(블로그 세션 진행), PM 세션 시작(안내 작성됨)

### 그 밖
- T90 기호 바꾸기 놀이터(기획 문서 뒤), T75 기록 백업, T76 아동 관찰(보류), T65 PixiJS
- T83 후보 7·8·10·11·12(Editor 긴 줄, BlockTiles, 공장 버전 교체 UI, 실패색 CSS, Symbols)는 후속 기능에서 필요할 때

### 작업 폴더
- `Lealnspire`(기준), `Lealnspire-t83s`(T83·T86 검증 대상), `Lealnspire-blog`(별도). 새 작업은 develop에서 `feature/<ID>-<이름>`
