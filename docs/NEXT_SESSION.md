# 다음 세션 안내 (NEXT_SESSION)

> 이 파일은 작업이 끝날 때마다 덮어씁니다. 작업 목록은 [TASKS.md](TASKS.md), 과거 기록은 [WORK_HISTORY.md](WORK_HISTORY.md)에 있습니다.

마지막 갱신: 2026-11-29 · 기준 브랜치 develop(master와 같음) · 버전 **v1.26.0**

## 시작하는 법

- 먼저 [PROJECT_MAP.md](PROJECT_MAP.md) → 이 파일 → [TASKS.md](TASKS.md)
- 실행: `npm run dev` → http://localhost:5173 (영어: `?lang=en` 또는 홈의 언어 버튼)
- 검증: `npm run verify`, `npm run e2e`, `npm run e2e:prod`
- 다른 PC에서 이어 갈 때: [RESUME_ELSEWHERE.md](RESUME_ELSEWHERE.md)

## 현재 상태

- **1~12단원 전 과정 완성**(v1.0.0 순서·반복 … v1.6.0 논리 · v1.7.0 매개변수 · v1.8.0 반환값 · v1.9.0 이벤트 · v1.10.0 리스트 · v1.11.0 탐색 · v1.12.0 종합·전체 완주). 정규 퍼즐 45개 + 보너스 2개. 단원별 설계는 `docs/design/unit*.md`
- 영어 전체, 저장 v2(v1 원본 보존), 데스크톱 맵 확대(T64 1차), E2E 워커 6(T62)
- 작업 방식(사용자, 2026-11-26): 12월 초까지 GPT(Codex) 최대 활용 — 기획·교차 검토는 GPT 읽기 전용, 구현 Codex(작업 폴더 git worktree로 두 개까지 병렬), Claude는 지시·E2E·QC·화면 수정·기록. 2026-11-26 밤~27 아침은 Claude 주간 사용량 리셋 전이라 Claude가 직접 구현도 함
- develop·master·release·태그 push는 Claude가 직접(사용자 허용 2026-11-26, `.claude/settings.json`)
- 시작할 때 반드시 `git fetch origin --prune` → 원격 브랜치·이 파일 확인(두 PC가 같은 작업을 동시에 한 적 있음)

## 마지막 검증 결과 (2026-11-28, 집 PC WSL, Claude 실행)

| 항목 | 결과 |
|---|---|
| `npm run verify` | 통과(테스트 534개) |
| `npm run e2e` | 705개 통과(23.2분) |
| `npm run e2e:prod` | 4개 통과 |
| GitHub Actions | 확인 못 함(`gh` 없음) |
| 알려진 제한 | 실제 모바일 기기·사파리·파이어폭스 미검증 |

## 병합·태그

- 태그 `v0.1.0`~`v1.26.0` 원격. develop·master·release/1.26.0 원격 반영(Claude push)
- 작업 폴더: `Lealnspire`(기준), `Lealnspire-review`(v1.12.3 사본, UI/UX 리뷰용 — `npx vite --port 5180`). 병합 끝난 작업 폴더는 2026-11-27 정리. 다음 작업부터 develop에서 `feature/<ID>-<이름>` 새 브랜치로(기준 폴더의 `feature/T60-parameters`는 develop과 같은 옛 이름)

## 다음 작업

### 지금 상태 (2026-11-29, 집 PC)
- 배포 버전 **v1.26.0**(develop·master·태그 원격). T84 학습자 히스토리·대시보드(사용자 방향 2026-11-28) 1~7단계 완료:
  - v1.21.0 학습 기록·내 배움(진행 v3) · v1.22.0 교사·보호자 화면 · v1.23.0 완료 도장·선택 도전(진행 v4) · v1.24.0 규칙 분류 공장(큐 벨트·스택 더미, 30블록) · v1.25.0 공장 작품 저장(`projects.v1`) · v1.26.0 공장 활동 이력·대시보드(이력 v3)
  - 설계: `docs/design/learning-history.md`, `stars-and-projects.md`, `server.md`
- **진행 중(GPT)**: T84-8-가·나 — 서버 계약 문서(`docs/design/server-contract.md`)와 가상 자료 동기화 모형(`src/model/sync/`, 순수 TS·서버/의존성 없음). 지시서 `docs/handoff/T84-8a.md`, 브랜치 `feature/T84-8-sync-model`. **Claude 검증은 월요일 다른 PC에서**(사용자 결정 2026-11-29). 아직 develop에 넣지 않음.

### 월요일 검증 목록 (다른 PC, KST)
1. `git fetch && git switch feature/T84-8-sync-model && git pull` → 작업 트리에 GPT 산출물이 있는지 확인(없으면 집 PC에서 커밋·push가 안 된 것 — 집 PC `git status` 확인 필요)
2. `npm run verify` → `npm run e2e` → `npm run e2e:prod`(전체 약 20~30분). 실패 줄을 그대로 기록
3. GPT 읽기 전용 교차 검토: 지시서 `docs/handoff/T84-8a.md` 완료 조건 대비(필수 수정만)
4. 통과하면 커밋 정리 → develop ff → (화면 변화 없으므로) 릴리스는 선택, CHANGELOG·WORK_HISTORY·TASKS 기록
5. `docs/design/server.md` "사용자 결정" 표를 사용자와 확정 → T84-8-다(라즈베리파이 시험 서버) 착수 여부 결정(새 의존성·배포 승인 필요)

### 사용자 결정 대기
- 서버(T84-8): 계정 모델(권장: 어른 계정 + 학습자 카드), 첫 시험 대상(가상부터), 공개 범위(내부망부터), 교사 열람 범위, 계정 복구, 보존 기간(상세 90일·백업 30일), 라즈베리파이 사양·고정 주소, 법정대리인 동의 절차·처리 주체
- 그 밖: 실제 기기 확인, 아동 관찰(T76, 보류), 기록 백업 방식(T75), T65 PixiJS(연출용 — 학습 기능 뒤로 권장), 선택 도전 확장 범위(지금 샘플 3개, `src/model/challenges.ts`)

### 작업 방식 (사용자)
- 토큰 최소, 구현은 GPT(Codex), 검증·교차 검토도 GPT 적극 활용. develop·master·태그 push는 전체 검증 통과 버전만(CLAUDE.md 5절)
- 알려진 사항: 전체 e2e 20~32분(점점 늘어남), Codex 샌드박스는 개발 서버를 못 띄워 E2E·화면 QC는 Claude 담당
