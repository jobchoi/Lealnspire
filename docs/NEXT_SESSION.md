# 다음 세션 안내 (NEXT_SESSION)

> 이 파일은 작업이 끝날 때마다 덮어씁니다. 작업 목록은 [TASKS.md](TASKS.md), 과거 기록은 [WORK_HISTORY.md](WORK_HISTORY.md)에 있습니다.

마지막 갱신: 2026-12-04 (회사 PC) · 기준 브랜치 develop(master보다 T84-8-가·나 + **T7 끌어 놓기**만큼 앞섬) · 배포 버전 **v1.26.0**

## 시작하는 법

- 먼저 [PROJECT_MAP.md](PROJECT_MAP.md) → 이 파일 → [TASKS.md](TASKS.md)
- 실행: `npm run dev` → http://localhost:5173 (영어: `?lang=en` 또는 홈의 언어 버튼)
- 검증: `npm run verify`, `npm run e2e`, `npm run e2e:prod` (회사 PC는 `E2E_WORKERS=3 npm run e2e`, 무거운 작업은 하나씩)
- 다른 PC에서 이어 갈 때: [RESUME_ELSEWHERE.md](RESUME_ELSEWHERE.md)
- 시작할 때 반드시 `git fetch origin --prune` → 원격 브랜치·이 파일 확인(두 PC가 같은 작업을 동시에 한 적 있음)

## 현재 상태

- **T7 블록 끌어 놓기 + T89 1차 완료(2026-12-03, develop 병합, 릴리스·파이 배포는 사용자 확인 후)**: dnd-kit 6.3.1, 빈 반복 '여기에 넣기' 48px 버튼. 기록은 WORK_HISTORY 2026-12-03
- **1~12단원 전 과정 완성**(정규 퍼즐 45개 + 보너스 2개), 영어 전체, T84 학습자 히스토리·대시보드 1~7단계(v1.21.0~v1.26.0)
- **T84-8-가·나 완료(2026-12-02, develop 병합, 릴리스 없음)**: 서버 계약 문서 `docs/design/server-contract.md` + 가상 자료 동기화 모형 `src/model/sync/`(순수 TS, 서버·의존성 없음). GPT 검토 3회(마지막: 병합 가능, 필수 0). 기록은 WORK_HISTORY 2026-12-02
- 작업 방식(사용자): 구현 Codex, 기획·교차 검토 GPT 읽기 전용, Claude는 지시·E2E·QC·화면 수정·기록. develop·master·release·태그 push는 Claude가 전체 검증 통과 버전만
- **라즈베리파이 배포(2026-12-02)**: v1.26.0을 **https://lealnspire.tail1a38c1.ts.net** 에 게시 — **공개(Funnel)**, 앱 설치 없이 접속. 서버 API를 붙일 땐 공개 범위 재결정(DEPLOY.md 마지막 절). 새 버전은 `deploy/pi/deploy.sh <태그>`, 절차·되돌리기는 `docs/DEPLOY.md` 마지막 절. 기기 키 만료 해제 완료(사용자)
- **Codex 실행**: 회사 PC에 Codex CLI 0.172.0 설치(conda `lealnspire` 환경 bin, 브라우저 로그인 완료). **T84-8 관련 Codex 실행은 사용자 사전 승인(2026-12-02)** — 그 밖의 작업은 기존대로 작업마다 승인. 읽기 전용 검토는 `codex exec -s read-only -C <저장소> -o <결과파일> "<지시>" < /dev/null`(이 샌드박스에서는 vitest가 EROFS로 못 돎 → 테스트는 Claude가 실행). 로그인 확인은 `codex login status`만(로그인 명령을 시작했다 끊으면 기존 로그인이 지워짐)

## 마지막 검증 결과 (2026-12-03, 회사 PC WSL, Claude 실행, T7)

| 항목 | 결과 |
|---|---|
| `npm run verify` | 통과(테스트 560개, lint 0) |
| `E2E_WORKERS=3 npm run e2e` | 715 통과 · 5 실패(`ERR_NETWORK_CHANGED`·시간 초과, PC 네트워크 변동) → 실패 4개 파일 단독 재실행 50/50 통과. 1.1시간 |
| `npm run e2e:prod` | 이번엔 미실행(릴리스 때 실행) |
| GitHub Actions | 확인 못 함(`gh` 없음) |
| 알려진 제한 | 실제 모바일 기기·사파리·파이어폭스 미검증 |

## 다음 작업

### 사용자 결정 대기 (T84-8-다 라즈베리파이 시험 서버 착수 조건)
- `docs/design/server.md` ⑨ 결정표 10개(권장안 그대로 갈지 확인): 계정 모델(성인 계정＋학습자 카드), 첫 시험 대상(가상부터), 공개 범위(내부망부터), 교사 열람 범위, 계정 복구, 보존 기간(상세 90일·백업 30일), 법정대리인 동의 절차·처리 주체 등
- **라즈베리파이 사양**: 기종·메모리·SSD 여부·고정 주소·회선 외부 접속 가능 여부
- **새 의존성 승인**: Fastify, SQLite 드라이버(+Caddy). 서버 배포 승인
- 결정되면: GPT 읽기 전용으로 T84-8-다 지시서 초안 → Claude 확정 → Codex 구현(사전 승인 범위)

### 그 밖
- **T7 릴리스·배포**: v1.27.0 태그 → `deploy/pi/deploy.sh v1.27.0` (사용자 확인 후). 실제 휴대폰 손맛 확인 요청
- **T85 진행 중(브랜치 `feature/T85-icons`, develop 미병합)**: F8 Tabler robot·R5/R6 Lucide rotate-ccw/cw·L4 Lucide repeat-2(확정). Codex 구현 완료(기호 등록부 `src/view/theme/iconRegistry.ts`, THIRD_PARTY_NOTICES, 홈 '오픈소스 출처'), verify 565·credits.e2e 6/6. **사용자 결정 대기**: 기본 테마 기호는 학습 화면에 안 보임 → (가) 고른 아이콘을 스케치북·기차·게임기에 그대로 적용(추천) / (나) 월드 기호 유지. (가)면 Codex 수정 지시(T85 승인 범위) → 화면 QC → 전체 e2e → develop
- **T91(사용자 결정 2026-12-03)**: 기차 월드를 우주(로켓)·바다(돛단배) 두 월드로 나눔 → GPT 기획안 먼저
- **T90**: 기호 바꾸기 놀이터는 기획 문서 뒤 반영(관리 대시보드·편집 창 필요). 지금은 등록부 구조만
- 빌드 경고: JS 묶음 633kB(500kB 초과) — 코드 분할 후보
- **T89**: 사용자 반복 체험 의견 받으면 반복 사용 단계 수정. T86·T88은 Codex 승인 필요
- 후속 권장(GPT): `src/model/sync/merge.ts` 저장본 봉투 검사와 `ProgressRepository` 검사 공통화(리팩터링 범위 허용 시)
- 실제 기기 확인, 아동 관찰(T76, 보류), 기록 백업 방식(T75), T65 PixiJS(연출용 — 학습 기능 뒤로 권장), 선택 도전 확장 범위(지금 샘플 3개, `src/model/challenges.ts`)
- develop이 master보다 앞섬(화면 변화 없는 모형·문서). 다음 화면 기능 릴리스 때 함께 내보내도 됨

### 작업 폴더
- `Lealnspire`(기준), `Lealnspire-blog`(feature/BLOG1-series, 별도). 새 작업은 develop에서 `feature/<ID>-<이름>`
