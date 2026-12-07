# CLAUDE.md — 작업 규칙

이 저장소에서 작업하는 사람과 AI 에이전트(Claude Code)가 따르는 규칙입니다.
Claude Code는 세션마다 이 파일을 자동으로 읽습니다.

## 0. 문서 지도

먼저 [docs/PROJECT_MAP.md](docs/PROJECT_MAP.md)를 읽고 착수합니다.

| 문서 | 역할 |
|---|---|
| [docs/PROJECT_MAP.md](docs/PROJECT_MAP.md) | **가장 먼저 읽는 문서.** 소스 지도, MVC 경계, 실행·검증, 변경 위치 |
| [docs/NEXT_SESSION.md](docs/NEXT_SESSION.md) | 현재 상태, 마지막 검증 결과, 다음 작업, 사용자 결정 대기 항목 |
| [AGENTS.md](AGENTS.md) | Codex(GPT) 등 다른 AI용 안내. 규칙은 이 파일을 따르게 함 |
| [docs/handoff/](docs/handoff/) | 다른 AI에게 주는 작업 지시서 |
| [docs/TASKS.md](docs/TASKS.md) | 작업 목록(우선순위, 완료 조건, 상태)의 단일 출처 |
| [docs/RELEASE.md](docs/RELEASE.md) | 버전·태그·롤백 절차 (변경 내용은 CHANGELOG.md) |
| [docs/DEPLOY.md](docs/DEPLOY.md) | 정적 배포 절차·체크리스트(실제 배포는 사용자 승인) |
| [docs/GUIDE.md](docs/GUIDE.md) | 교사·보호자 안내(실제 동작 기준) |
| [docs/ROADMAP.md](docs/ROADMAP.md) | 2단계 로드맵(Claude+GPT 교차 기획, 동향 근거, 채택·보류 이유) |
| [docs/WORK_HISTORY.md](docs/WORK_HISTORY.md) | 완료한 작업과 결정의 기록(위에 추가) |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | 대상 사용자, 게임 루프, 실행 규칙, MVP 범위 |
| [docs/CURRICULUM.md](docs/CURRICULUM.md) | 학습 목표, 스테이지 초안 |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 기술 구성, 폴더 구조, 데이터 구조, 주요 결정 |

문서의 표시: **[확정]** 사용자가 승인함 · **[제안]** 검토 대기 · **[미결정]** 결정 필요.

## 1. 작업 시작

1. `git status`, `git branch --show-current`로 작업 트리와 브랜치를 확인합니다. 작업 브랜치는 5절 규칙을 따릅니다. 커밋되지 않은 변경이 있으면 내용부터 파악하고, 남의 변경을 덮어쓰지 않습니다.
2. NEXT_SESSION.md → TASKS.md 순서로 읽습니다.
3. 사용자가 작업을 지정하지 않았으면 TASKS.md에서 **상태가 `대기`이고 선행 작업과 사용자 결정이 모두 끝난 가장 높은 우선순위 작업 하나**를 고릅니다.
4. 고른 작업에 [미결정] 항목이 걸려 있으면 구현하지 말고 사용자에게 질문합니다.
5. 작업을 시작하면 TASKS.md의 상태를 `진행 중`으로 바꿉니다.

## 2. 구현

- **한 번에 작업 하나.** 완료 조건에 없는 기능은 임의로 넣지 않습니다. 필요해 보이면 TASKS.md에 새 작업으로 제안만 추가합니다.
- MVP 제외 목록(GAME_DESIGN.md 5절)에 있는 기능은 사용자 요청 없이 만들지 않습니다.
- `src/model/`(게임 규칙, 실행기)은 React와 DOM에 의존하지 않는 순수 TypeScript로 작성하고 단위 테스트를 붙입니다.
- 화면 문구는 한국어입니다. 문구가 늘어나면 `src/i18n/locales/ko.json`로 모읍니다.
- localStorage의 읽기·쓰기는 `src/model/ProgressRepository.ts`에서 주입받은 storage로만 수행합니다. 브라우저 저장소 선택은 `src/main.tsx`에서 합니다. 저장 구조를 바꾸면 버전 번호를 올립니다.
- 새 의존성은 꼭 필요할 때만 추가하고, 이유를 ARCHITECTURE.md에 기록합니다.
- 잠정안으로 진행해야 하면 문서에 "잠정"으로 표시하고 보고에 적습니다.

## 3. 검증

- 커밋 전에 `npm run verify`(lint → test → build)를 실행합니다. 하나라도 실패하면 완료로 처리하지 않습니다.
- `node`/`npm`을 찾지 못하면 검증을 건너뛰지 말고 "미검증(Node 없음)"으로 보고합니다. PC별 Node 경로는 `.claude/settings.local.json`(커밋 안 함)의 `env.PATH`로 지정합니다(README 참고).
- 완료 조건에 적힌 검증을 모두 실행합니다. 화면 변경은 브라우저에서 확인합니다(개발 서버 또는 헤드리스 브라우저).
- **화면이 바뀌는 작업은 [테스트 안내](docs/TESTING.md)에 따른 사용자 시나리오 E2E를 통과해야 완료입니다.** "오류가 없으니 통과"가 아니라 실제 사용자를 가정합니다(사용자 요청 2026-11-20).
  - 시나리오: 처음 온 아이(기호만으로 1~8 완주), 실수 많은 사용자(연타·실행 중 조작·새로고침·상한), 터치·작은 화면(375×667, 360×560), 키보드만, 배치 점검(스크롤 없이 맵·실행 버튼 보임, 겹침·잘림·44px 미만 버튼 없음)
  - 새 기능에는 그 기능을 실제로 쓰는 시나리오를 `e2e/`에 추가합니다. 화면 조작은 `e2e/helpers.ts`의 행동 단위(add, select, build 등)로 씁니다.
  - `e2e-results/screens/`의 스크린샷을 **직접 열어 보고** 어색한 점(정렬, 크기, 읽기 어려움)을 기록합니다. 자동 검사만으로 통과 처리하지 않습니다.
- 필요하면 `reviewer` 서브에이전트에게 변경 검토를 맡깁니다(8절).
- **실행하지 않은 검증은 성공으로 기록하지 않습니다.** 실행하지 못한 항목은 "미검증"과 이유를, 실패는 출력 요약과 함께 그대로 기록합니다.
- 테스트를 통과시키려고 테스트를 건너뛰거나 지우거나 기대값을 근거 없이 바꾸지 않습니다.
- CI 결과는 GitHub에서 실제로 확인한 경우에만 "통과"로 적습니다.

## 3-1. MCP 도구 사용 규칙

프로젝트 MCP 서버는 `.mcp.json`에 있습니다: `context7`(라이브러리 문서), `playwright`(브라우저 검증).

- **라이브러리 사용 전 반드시 Context7 문서를 먼저 참고합니다.** 새 라이브러리를 쓰거나, 이미 쓰는 라이브러리(React, Vite, Vitest, oxlint, TypeScript 등)의 API를 처음 쓰거나 설정을 바꿀 때 `resolve-library-id` → 문서 조회 순서로 확인하고, `package.json`의 설치 버전에 맞는 내용인지 봅니다.
  - Context7을 쓸 수 없거나(연결 실패, 보안 정책으로 차단, 라이브러리 미등록) 내용이 설치 버전과 다르면, **후순위로 공식 문서**(react.dev, vite.dev, vitest.dev, oxc.rs, typescriptlang.org, 각 패키지의 GitHub 저장소)를 직접 읽습니다.
  - 어느 출처를 참고했는지 작업 보고에 적습니다. 기억에만 의존해 API를 쓰지 않습니다.
  - Context7에 보내는 질의에는 라이브러리 이름과 일반적인 질문만 넣고, 코드나 비밀 정보는 넣지 않습니다.
- **UI 수정 후 Playwright로 검증합니다.** 화면(`src/` 컴포넌트, CSS)을 바꾸면 `npm run dev`를 띄우고 Playwright MCP로 해당 화면을 열어 확인합니다.
  - 최소 확인: 페이지 렌더링, 변경한 요소의 동작(클릭 등), 콘솔 오류 0건. 반응형이 걸린 작업은 폭 375px도 확인합니다.
  - 확인한 내용(어떤 화면, 어떤 동작, 결과)을 보고와 WORK_HISTORY.md에 적습니다. Playwright를 쓸 수 없으면 "미검증(Playwright 없음)"으로 기록하고 완료로 처리하지 않습니다.
  - Playwright 출력(`.playwright-mcp/`)은 커밋하지 않습니다. 확인이 끝나면 개발 서버를 종료합니다.

## 4. 문서 갱신

변경과 **같은 커밋**에서 관련 문서를 갱신합니다.

| 이런 변경이 있으면 | 이 문서를 갱신 |
|---|---|
| 작업 시작·완료, 완료 조건 변경, 새 작업 제안 | docs/TASKS.md |
| 작업 종료(완료든 중단이든) | docs/NEXT_SESSION.md, docs/WORK_HISTORY.md |
| 실행·검증 명령, 필요 환경 변경 | README.md |
| 게임 규칙, 루프, MVP 범위 변경 | docs/GAME_DESIGN.md |
| 스테이지, 학습 목표 변경 | docs/CURRICULUM.md |
| 폴더·파일 추가·이동 | docs/PROJECT_MAP.md |
| 폴더 구조, 의존성, 데이터 구조, 기술 결정 변경 | docs/ARCHITECTURE.md |
| 작업 규칙, 스킬, 서브에이전트 변경 | CLAUDE.md |

- 사용자가 승인한 것만 [확정]으로 바꿉니다.
- 결정을 바꿀 때는 이전 내용을 조용히 지우지 말고 WORK_HISTORY.md에 이유를 남깁니다.
- NEXT_SESSION.md는 항상 "지금 이 저장소를 처음 보는 사람"이 다음 행동을 알 수 있게 덮어씁니다.

## 5. 브랜치 규칙 (git flow)

사용자가 `git flow init -d`(기본값)로 구성한 규칙을 따릅니다. 이 설정은 각 PC의 `.git/config`에만 있으므로 여기에 적어 둡니다.

| 브랜치 | 용도 | 만드는 곳 → 합치는 곳 |
|---|---|---|
| `master` | 배포·릴리스 | `release/*`, `hotfix/*`만 합침 |
| `develop` | 개발 통합(기본 브랜치) | `feature/*`, `bugfix/*`를 PR로 합침 |
| `feature/<작업 ID>-<이름>` | TASKS.md 작업 하나 (예: `feature/T1-engine`) | `develop` → `develop` |
| `bugfix/<이름>` | `develop`에 있는 버그 수정 | `develop` → `develop` |
| `release/<버전>` | 릴리스 준비 (예: `release/0.1.0`) | `develop` → `master`와 `develop` |
| `hotfix/<버전>` | 배포본 긴급 수정 | `master` → `master`와 `develop` |

- 작업 하나당 `feature/*` 브랜치 하나를 `develop` 최신 상태에서 만듭니다. 작업 브랜치에는 push해도 됩니다.
- push는 항상 브랜치를 명시합니다: `git push origin feature/<이름>` (처음은 `-u`). 맨 `git push`는 쓰지 않습니다. `.claude/settings.json`이 `feature/*`·`bugfix/*`·`develop`·`master`·`release/*`·태그(`v*`) push를 허용하고, force push·삭제는 거부합니다.
- **develop·master 반영과 버전 태그·release 브랜치 push는 Claude가 직접 해도 됩니다(사용자 결정 2026-11-26).** 단, 전체 검증(verify·e2e·e2e:prod)을 통과한 버전만 반영하고 CHANGELOG·RELEASE에 기록합니다.
- 원격은 SSH(`git@github.com:jobchoi/Lealnspire.git`)이며 인증은 각 PC의 `~/.ssh` 키를 씁니다. 키나 토큰은 저장소에 두지 않습니다.
- 작업이 끝나면 `develop`으로 가는 PR을 만들 수 있지만, **병합은 사용자가 하거나 요청할 때만** 합니다.
- `release/*` 생성·`master` 반영·버전 태그는 검증을 통과한 버전에 한해 Claude가 진행합니다(사용자 결정 2026-11-26). `hotfix/*`, `support/*`는 사용자 요청이 있을 때만 합니다.
- 클라우드 세션이 다른 이름의 브랜치(예: `claude/...`)를 지정했더라도 위 이름 규칙을 우선하고, 어떤 브랜치를 썼는지 보고에 적습니다.

## 6. 커밋과 보고

- 커밋은 작업 단위로 하고, 메시지는 한국어로 "무엇을, 왜"를 적습니다.
- 작업이 끝나면 사용자에게 다음을 보고합니다.
  1. 수행한 작업(TASKS.md의 ID)과 완료 조건 충족 여부
  2. 변경한 파일
  3. 실행 방법
  4. 실제로 실행한 검증과 결과(미검증 항목 포함)
  5. 사용자 결정이 필요한 것, 다음 작업

## 6-1. PC 이동 루틴 (자리 뜨기 전·새 PC에서)

사용자는 장소마다 다른 PC에서 작업합니다. Claude 대화 기록과 메모리는 PC마다 따로 저장되어 옮겨지지 않으므로, **이어 갈 맥락은 대화가 아니라 저장소 문서에 남기고 push합니다.**

**자리 뜨기 전** — 사용자가 이렇게 말하면 아래를 수행합니다.

> "NEXT_SESSION.md 갱신하고 지금 작업 브랜치에 커밋, push해 줘"

1. `git status`로 커밋 안 된 변경과 새 파일을 모두 확인합니다(`docs/handoff/` 지시서, GPT·Codex 산출물 포함). 작업 폴더가 여러 개(git worktree)면 폴더마다 확인합니다.
2. `npm run verify`를 실행합니다. 실패하면 실패 내용을 NEXT_SESSION.md에 적고, 커밋할지 사용자에게 확인받습니다.
3. 덜 끝난 작업은 TASKS.md 상태를 `진행 중`으로 두고 남은 일(예: "QC 전", "E2E 미실행")을 적습니다. 완료로 표시하지 않습니다.
4. NEXT_SESSION.md를 덮어씁니다: 지금 작업 브랜치, 하던 작업과 남은 단계, 마지막 검증 결과(어느 PC에서 실행했는지), 다음에 할 일.
5. WORK_HISTORY.md 맨 위에 짧은 기록을 추가합니다.
6. 작업 브랜치(`feature/*`)에 커밋하고 push합니다. 미완성 작업은 `develop`에 병합하지 않습니다.
7. push 뒤 `git log --branches --not --remotes`로 올라가지 않은 커밋이 없는지 확인하고 보고합니다.

**새 PC에서**

1. `git fetch origin --prune` → NEXT_SESSION.md의 작업 브랜치로 `git switch` → `git pull --ff-only`
2. 이 PC에 커밋 안 된 옛 변경이 남아 있으면 원격 최신과 겹치는지 먼저 확인합니다. 이미 다른 PC에서 대체됐으면 지우지 말고 `git stash push -u -m "<이유>"`로 보관한 뒤 사용자에게 알립니다.
3. 처음 쓰는 PC면 [docs/RESUME_ELSEWHERE.md](docs/RESUME_ELSEWHERE.md)의 환경 구성(`scripts/setup.sh`)을 따릅니다.
4. NEXT_SESSION.md → TASKS.md를 읽고 이어 갑니다(`/next-task`).

## 7. 하지 않는 것(사용자 요청 없이)

- pull request 병합, `hotfix/*` 브랜치 생성(develop·master 반영, release 브랜치, 버전 태그는 2026-11-26부터 허용 — 5절)
- 배포(GitHub Pages 등), 블로그나 외부 서비스 발행
- API 키, 토큰, 비밀번호 등 비밀 정보를 저장소·문서·커밋에 기록(`.env*`는 gitignore 대상)
- 유료 API 호출이나 자동 실행(예약 작업, AI를 호출하는 CI)을 추가. 필요하면 **방식과 예상 비용을 먼저 설명하고 승인**을 받습니다.
- 히스토리 재작성(force push, rebase로 공개 커밋 변경)

## 7-1. 다른 AI(Codex/GPT)에게 작업 맡기기

Claude가 오케스트레이터, Codex(GPT)가 구현 담당인 작업은 TASKS.md에 "구현 Codex"로 표시합니다. Codex용 안내는 [AGENTS.md](AGENTS.md)에 있습니다.

1. **지시서 작성(Claude)**: `docs/handoff/<작업 ID>.md`에 목적, 만들 파일, 완료 조건, 하지 말 것, 검증, 보고 형식을 적고, 작업 브랜치를 만들어 둡니다.
2. **실행**: 사용자가 정한 방식으로 Codex를 실행합니다.
   - (A) 사용자가 VS Code의 Codex 창에 "docs/handoff/<작업 ID>.md 지시서대로 작업해줘"라고 입력
   - (B) Claude가 `codex exec`로 실행. **Codex 사용량(사용자의 ChatGPT 요금제 또는 OpenAI API 과금)이 들기 때문에 작업마다 사용자 승인을 받습니다.** 샌드박스는 `workspace-write`, 네트워크 없음
3. **QC 테스트(Claude)**: Claude는 코드를 고치지 않고 **테스트만** 합니다. 완료 조건을 직접 실행하고, Codex 보고를 그대로 믿지 않습니다(Claude가 실행하지 않았으면 미검증).
4. **QC 보고 → Codex 수정**: 실패하면 Claude가 Codex에게 다음을 보냅니다. Codex가 고치고 Claude가 다시 테스트합니다.
   - 실행한 명령과 **오류 메시지 원문**
   - 같은 원인으로 **함께 깨질 것으로 예상되는 다른 부분**(다른 OS 분기, 같은 함수를 쓰는 곳, 경계 조건 등)을 "확인해 볼 것" 목록으로
   - 사용자 토큰 방침상 `reviewer` 서브에이전트 검토는 생략하고, 필요하면 Codex에 읽기 전용 검토를 맡깁니다
5. **기록과 커밋(Claude)**: TASKS.md, WORK_HISTORY.md에 누가 무엇을 했는지(구현 Codex, 검증·수정 Claude)와 검토 결과를 남기고 커밋·push합니다.

## 8. 스킬과 서브에이전트

| 이름 | 종류 | 위치 | 용도 |
|---|---|---|---|
| `/next-task` | 스킬 | `.claude/skills/next-task/SKILL.md` | 1~6절 절차로 다음 작업 하나를 수행 |
| `reviewer` | 서브에이전트 | `.claude/agents/reviewer.md` | 읽기 전용 검토: 변경이 완료 조건, 이 규칙, 문서 갱신 기준을 지키는지 확인 |
| `task-pipeline` | 워크플로 | `.claude/workflows/task-pipeline.js` | 작업 하나를 계획 → 구현 → `reviewer` 2개(범위/정확성) 독립 검토 → 필수 지적 1회 수정·재검토 → 문서·커밋·push. 에이전트 최대 7개 |

**어느 것을 쓸지**

- 작은 작업, 문서 수정: `/next-task` (에이전트 1개, 토큰 적게 씀)
- 규칙이 많은 로직(T1 엔진 등)이나 검토가 중요한 작업: `task-pipeline` 워크플로. 사용자가 "워크플로로"라고 요청할 때만 실행합니다.
- 워크플로는 Claude 구독 사용량을 단일 세션보다 몇 배 더 씁니다(에이전트마다 문맥을 새로 읽음). 유료 API 키나 외부 서비스는 쓰지 않습니다.

역할은 필요가 확인될 때만 늘립니다. 새 역할을 만들면 이 표와 WORK_HISTORY.md에 이유를 적습니다.
