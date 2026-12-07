# 다음 세션 안내 (NEXT_SESSION)

> 이 파일은 작업이 끝날 때마다 덮어씁니다. 작업 목록은 [TASKS.md](TASKS.md), 과거 기록은 [WORK_HISTORY.md](WORK_HISTORY.md)에 있습니다.

마지막 갱신: 2026-12-08 새벽 (집 PC) · 기준 develop(= master v1.28.0) · 진행 중 브랜치 **`feature/T88-4-play-buttons`**(T91-4 + T88-4, 미병합) · 배포 버전 v1.27.0(파이 — v1.28.0은 GitHub 태그까지, pull 대기)

## 시작하는 법

- 먼저 [PROJECT_MAP.md](PROJECT_MAP.md) → 이 파일 → [TASKS.md](TASKS.md)
- 실행: `npm run dev` → http://localhost:5173 (영어: `?lang=en` 또는 홈의 언어 버튼)
- 검증: `npm run verify`, `npm run e2e`, `npm run e2e:prod` (회사 PC는 `E2E_WORKERS=3 npm run e2e`, 무거운 작업은 하나씩)
- 다른 PC에서 이어 갈 때: [RESUME_ELSEWHERE.md](RESUME_ELSEWHERE.md)
- 시작할 때 반드시 `git fetch origin --prune` → 원격 브랜치·이 파일 확인(두 PC가 같은 작업을 동시에 한 적 있음)

## 현재 상태

- **v1.27.0 릴리스·파이 배포(2026-12-04)**: T7 블록 끌어 놓기(dnd-kit 6.3.1), T89 1차(빈 반복 '여기에 넣기' 버튼), T85 이동 블록 기호 교체(Tabler robot·Lucide rotate-ccw/cw·repeat-2, 3월드, 등록부 `src/view/theme/iconRegistry.ts`), 홈 '오픈소스 출처'. 기록은 WORK_HISTORY 2026-12-04
- **블로그 연계(사용자 결정 2026-12-04)**: 배포 확인 후 `docs/blog-inbox/v<버전>.md`를 `status: ready`로 develop에 push → '블로그 자동화' 세션(같은 PC)에 신호. 블로그 프로젝트는 `~/workspace/blog-lealnspire`(별도, Lealnspire 읽기만). 초안까지 자동, 발행은 사용자 승인
- **1~12단원 전 과정 완성**(정규 퍼즐 45개 + 보너스 2개), 영어 전체, T84 학습자 히스토리·대시보드 1~7단계(v1.21.0~v1.26.0)
- **T84-8-가·나 완료(2026-12-02, develop 병합, 릴리스 없음)**: 서버 계약 문서 `docs/design/server-contract.md` + 가상 자료 동기화 모형 `src/model/sync/`(순수 TS, 서버·의존성 없음). GPT 검토 3회(마지막: 병합 가능, 필수 0). 기록은 WORK_HISTORY 2026-12-02
- 작업 방식(사용자): 구현 Codex, 기획·교차 검토 GPT 읽기 전용, Claude는 지시·E2E·QC·화면 수정·기록. develop·master·release·태그 push는 Claude가 전체 검증 통과 버전만
- **라즈베리파이 배포(2026-12-02)**: v1.26.0을 **https://lealnspire.tail1a38c1.ts.net** 에 게시 — **공개(Funnel)**, 앱 설치 없이 접속. 서버 API를 붙일 땐 공개 범위 재결정(DEPLOY.md 마지막 절). 새 버전은 `deploy/pi/deploy.sh <태그>`, 절차·되돌리기는 `docs/DEPLOY.md` 마지막 절. 기기 키 만료 해제 완료(사용자)
- **Codex 실행**: 회사 PC에 Codex CLI 0.172.0 설치(conda `lealnspire` 환경 bin, 브라우저 로그인 완료). **T84-8 관련 Codex 실행은 사용자 사전 승인(2026-12-02)** — 그 밖의 작업은 기존대로 작업마다 승인. 읽기 전용 검토는 `codex exec -s read-only -C <저장소> -o <결과파일> "<지시>" < /dev/null`(이 샌드박스에서는 vitest가 EROFS로 못 돎 → 테스트는 Claude가 실행). 로그인 확인은 `codex login status`만(로그인 명령을 시작했다 끊으면 기존 로그인이 지워짐)

## 마지막 검증 결과 (2026-12-08, 집 PC WSL, Claude 실행, v1.28.0)

| 항목 | 결과 |
|---|---|
| `npm run verify` | 통과(테스트 583개) |
| `npm run e2e` | **839/839 통과**(작업자 2개, 1.0시간) |
| `npm run e2e:prod` | 4개 통과 |
| 미검증 | 실제 휴대폰 터치 끌기(사용자), 사파리·파이어폭스, 파이 배포(v1.28.0) |

## 다음 작업

### 사용자 결정 대기 (T84-8-다 라즈베리파이 시험 서버 착수 조건)
- `docs/design/server.md` ⑨ 결정표 10개(권장안 그대로 갈지 확인): 계정 모델(성인 계정＋학습자 카드), 첫 시험 대상(가상부터), 공개 범위(내부망부터), 교사 열람 범위, 계정 복구, 보존 기간(상세 90일·백업 30일), 법정대리인 동의 절차·처리 주체 등
- **라즈베리파이 사양**: 기종·메모리·SSD 여부·고정 주소·회선 외부 접속 가능 여부
- **새 의존성 승인**: Fastify, SQLite 드라이버(+Caddy). 서버 배포 승인
- 결정되면: GPT 읽기 전용으로 T84-8-다 지시서 초안 → Claude 확정 → Codex 구현(사전 승인 범위)

### 2026-12-08 완료와 다음 할 일
- **v1.28.0 릴리스(GitHub: develop·master·release/1.28.0·태그)**: 우주 탐험·바다 항해 월드(T91-2·3), 버튼 통일 1차(T88-3), 끌어 놓기 다듬기(T95 — 놓은 직후 클릭 무시 간헐 오류 포함), 코드 분할(T96), 테스트 제한 정리(T97). 기록은 WORK_HISTORY 2026-12-07~08
- **사용자 할 일**: ① 라즈베리파이에서 pull 후 `deploy/pi/deploy.sh v1.28.0`(절차 `docs/DEPLOY.md` 마지막 절) ② 휴대폰으로 터치 끌기·우주/바다 월드 확인
- **블로그**: `docs/blog-inbox/v1.28.0.md`(status: ready) push됨 → 블로그 자동화 세션이 초안 작성(비공개). 브리프에 "파이 배포 전이라 '배포했다' 쓰지 말 것" 명시 — 배포 뒤 revision 올려 고쳐도 됨
- **다음 PC에서 이어 할 일 (순서대로)**
  1. `git fetch origin --prune && git switch feature/T88-4-play-buttons && git pull --ff-only` (T91-4 정리 + T88-4 놀이 화면 버튼이 쌓여 있음)
  2. `npm ci`(새 PC면) → `npm run verify` → `npm run e2e:quick`(기본 작업자 2개). T88-4는 화면 변경이라 **스크린샷 직접 확인**(플레이 상단·하단 버튼, 예측 도전, 공장 — 네 월드 × 1280/375/360). 지난번 회귀 유형: 게임 화면 높이(1280 세로 스크롤·360 작업 공간), 켜진 버튼 대비(not·신호)
  3. 실패하면 오류 원문과 "함께 깨질 곳"을 `docs/handoff/T88-4-qc1.md`로 Codex에 넘김(CLAUDE.md 7-1)
  4. 통과하면 전체 `npm run e2e` + `npm run e2e:prod` → develop 병합 → v1.29.0 릴리스(CHANGELOG·RELEASE·블로그 브리프 `docs/blog-inbox/v1.29.0.md`)

### 그 밖
- **사용자 확인 요청**: 실제 휴대폰으로 끌어 놓기 손맛·새 기호 확인
- **T91(사용자 결정 2026-12-03)**: 기차 월드를 우주(로켓)·바다(돛단배) 두 월드로 나눔 → GPT 기획안 먼저
- **T90**: 기호 바꾸기 놀이터는 기획 문서 뒤 반영(관리 대시보드·편집 창 필요). 지금은 등록부 구조만
- 빌드 경고: JS 묶음 633kB(500kB 초과) — 코드 분할 후보
- T7 후속: 게임기 테마 '여기에 넣기' 글자 대비, 터치 끌기 미리 보기가 놓일 자리를 가림
- 블로그 프로젝트 GitHub 비공개 저장소 여부: 사용자 결정 대기
- **T89**: 사용자 반복 체험 의견 받으면 반복 사용 단계 수정. T86·T88은 Codex 승인 필요
- 후속 권장(GPT): `src/model/sync/merge.ts` 저장본 봉투 검사와 `ProgressRepository` 검사 공통화(리팩터링 범위 허용 시)
- 실제 기기 확인, 아동 관찰(T76, 보류), 기록 백업 방식(T75), T65 PixiJS(연출용 — 학습 기능 뒤로 권장), 선택 도전 확장 범위(지금 샘플 3개, `src/model/challenges.ts`)
- develop이 master보다 앞섬(화면 변화 없는 모형·문서). 다음 화면 기능 릴리스 때 함께 내보내도 됨

### 작업 폴더
- `Lealnspire`(기준), `Lealnspire-blog`(feature/BLOG1-series, 별도). 새 작업은 develop에서 `feature/<ID>-<이름>`
