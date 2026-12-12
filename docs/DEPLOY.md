# 정적 배포 준비

T27은 배포 산출물과 절차를 준비합니다. 실제 게시, 호스트·도메인·원격 설정은 사용자 승인 후 담당자가 진행합니다.

## 빌드와 업로드

1. 의존성을 설치한 작업 트리에서 `npm run verify`를 실행합니다.
2. 루트 배포는 `npm run build`, 하위 경로는 `npm run build -- --base=/경로/`로 빌드합니다. 예: `npm run build -- --base=/lealnspire/`. 시작·끝 슬래시를 포함하고 실제 게시 경로와 일치시킵니다. 기본 base는 `/`입니다.
3. 현재 배포본의 `dist` 전체와 빌드에 사용한 base·버전·게시 날짜를 별도로 보관합니다. 다음 빌드는 dist를 덮어씁니다.
4. 새 `dist`의 **내용 전체**를 해당 호스트의 게시 루트 또는 지정 하위 디렉터리에 업로드합니다. `assets/`, `index.html`, `guide.html`, favicon을 함께 게시합니다. 앱에는 서버 API가 필요하지 않습니다.
5. `/lealnspire/`처럼 끝 슬래시가 있는 앱 주소, `/lealnspire/guide.html`, 안내 페이지의 `./` 복귀 링크를 확인합니다. `/lealnspire` 요청은 끝 슬래시 주소로 리다이렉트하도록 호스트에서 설정합니다.

Vite는 HTML 자산 참조·import한 자산·CSS URL을 base에 맞게 바꿉니다. 동적으로 만든 안내 링크는 `import.meta.env.BASE_URL`을 사용합니다. 정적 안내 페이지는 외부 자원을 요청하지 않습니다.

## 게시 전 체크리스트

아래는 실행해야 할 항목이며, 이 문서 자체가 통과 기록은 아닙니다.

- [ ] `npm run verify` 통과
- [ ] `npm run e2e` 사용자 시나리오 통과 및 스크린샷 육안 확인
- [ ] Claude가 구성하는 `e2e:prod`로 루트(`/`) production build 검증
- [ ] `e2e:prod`로 하위 경로(`/lealnspire/`) production build 검증
- [ ] 각 경로에서 홈 → 내 기록 안내 → 교사·보호자 안내 → 앱으로 돌아가기 확인
- [ ] 안내 링크 키보드 접근·포커스 순환, 44px 이상 터치 영역, 375px 화면 및 안내 인쇄 미리보기 확인
- [ ] 게임·안내 페이지 모두 외부 요청 0건, 콘솔 오류 0건, 자산 404 없음
- [ ] 기존 기록 유지·새로고침·삭제 확인
- [ ] 이전 dist 보관 및 실제 게시 경로와 base 일치 확인

지시서에 따라 `e2e:prod` 스크립트와 E2E 설정의 구성·검증은 Claude 담당입니다. 실제로 실행하지 못한 항목은 미검증으로 남깁니다. 수동 확인은 각 base로 빌드한 후 `npm run preview -- --base=/lealnspire/`(루트는 `npm run preview`)로 시작해 표시된 주소를 엽니다. preview는 로컬 검증용입니다.

## 캐시와 업데이트

HTML(`index.html`, `guide.html`)은 `Cache-Control: no-cache`로 재검증하도록 설정합니다. 해시가 붙은 `assets/`는 장기 캐시할 수 있습니다. 새 HTML이 이전 자산을 참조하거나 이전 HTML이 삭제된 자산을 참조하지 않도록 전체 산출물을 함께 교체하고, 가능하면 이전 해시 자산도 전환 기간 보존합니다. CDN을 쓰는 호스트라면 HTML 캐시도 무효화합니다. 호스트별 실제 설정은 게시 승인 후 확인합니다.

## 기록의 저장 범위

현재 저장 키는 `lealnspire.progress`이며 경로 접두사는 없습니다. localStorage는 **출처(프로토콜·도메인·포트)마다 따로 저장**됩니다. 도메인·프로토콜·포트가 바뀌면 이전 사용자 기록이 보이지 않습니다. 브라우저·프로필·기기가 달라도 기록은 공유되지 않습니다.

**지시서의 “기록은 도메인·경로마다 따로 저장됨”은 현재 구현과 다릅니다.** 같은 출처에서 `/`를 `/lealnspire/`로 옮기기만 하면 기록은 공유됩니다. 같은 출처에 여러 사본을 두어도 같은 저장 키를 사용하므로 기록이 섞일 수 있습니다. 경로별 격리가 필요하면 별도의 저장 정책 작업으로 결정해야 합니다.

## 되돌리기

1. 문제가 생긴 배포본도 별도로 보관합니다.
2. 이전에 보관한 dist 전체를 원래와 같은 도메인·경로에 재업로드하거나 호스트의 이전 배포본으로 전환합니다. 다른 base로 빌드한 파일을 그대로 쓰지 않습니다.
3. HTML 캐시를 무효화하고 새 탭에서 앱·자산·guide.html·복귀 링크·기록을 확인합니다.
4. 정적 파일 복원은 브라우저 기록을 복원하지 않습니다. 장애 대응 중 사용자 기록을 삭제하지 않습니다. 향후 저장 형식이 바뀌면 이전 버전과의 호환성을 별도로 검증합니다.

근거: [Vite production build·Public Base Path·캐시 안내](https://vite.dev/guide/build.html). 로컬 설치 버전은 package-lock.json을 기준으로 합니다(T27 검증 시 Vite 8.3.8).

## 공개 배포 전 규칙 — 지금 버전에 태그 먼저 (사용자 2026-12-12)

> 사용자: "지금 현재 버전은 github에 태그로 걸어서 추후에 롤백하게 되면 바로 참고할 수 있도록… 이건 이번만 그런게 아니고 추후에도 필요"

공개 주소에 새 버전을 올리기 **전에** 매번:

1. 지금 공개 중인 버전 확인: 파이 `readlink ~/lealnspire/site/current` → `releases/<버전>`
2. 그 버전에 GitHub 태그(`v<버전>`, 주석 태그)가 있는지 `git ls-remote origin refs/tags/v<버전>`으로 확인. 없으면 그 배포본의 커밋에 태그를 먼저 만들고, 가능하면 GitHub Release(바뀐 점·저장 형식 변화·롤백 방법)도 남깁니다.
3. 새로 올릴 버전도 태그를 붙인 커밋으로 빌드합니다(`deploy/pi/deploy.sh <태그>`).
4. 파이의 `releases/<이전 버전>` 폴더는 지우지 않습니다. 링크만 바꾸면 빌드 없이 즉시 되돌아갑니다.

**태그를 만들 수 없는 환경**(2026-12-12 확인): 클라우드 Claude 세션은 태그·Release 쓰기가 막혀 있고(HTTP 403), 파이의 GitHub 키는 다른 저장소 전용이라 push 불가. 이때는 사용자 PC에서 `git push origin v<버전>` 하거나, GitHub 웹의 **Releases → Draft a new release**에서 태그 이름과 대상 커밋을 넣고 Publish하면 태그와 Release가 함께 생깁니다. 그 전까지는 RELEASE.md 표에 커밋 SHA와 "태그 대기"를 적고, 파이 releases 폴더를 롤백 수단으로 씁니다.

## 라즈베리파이 메모 (준비만, 실제 배포는 사용자 결정 후)

사용자 계획(2026-11-25): 배포 서버는 사용자의 라즈베리파이. 아직 배포하지 않습니다.

- 앱은 정적 파일뿐이라 nginx·Caddy 같은 웹 서버가 `dist` 폴더를 내주기만 하면 됩니다(Node 실행 불필요).
- 버전별 보관과 즉시 롤백 예시: `/srv/lealnspire/releases/v1.0.0/`(각 버전의 dist), `/srv/lealnspire/current` → 사용할 버전 폴더를 가리키는 심볼릭 링크, 웹 서버는 `current`를 루트로. 되돌릴 때는 링크만 이전 버전으로 바꿉니다.
- 하위 경로(예: `http://<파이>/lealnspire/`)로 내면 빌드 때 `--base=/lealnspire/`를 꼭 맞춥니다.
- 기록은 출처(주소·포트)마다 따로 저장되므로, 파이의 주소나 포트를 바꾸면 아이들 기록이 안 보입니다. 처음 정한 주소를 유지하세요.
- 같은 집·교실 네트워크 안에서만 쓰면 오프라인(PWA)은 필요 없습니다(T32 보류).

## 배포 기록 (최근)

| 때(UTC) | 주소 | 버전 | 비고 |
|---|---|---|---|
| 2026-12-12 22:3x | 시험 :8443 | v1.31.0 `7bb2a05` | 파이에 Node가 없어 임시 컨테이너로 빌드, 나머지는 deploy.sh 순서대로 수동. 되돌리기 `ln -sfn releases/v1.29.3 staging` |
| 2026-12-12 22:4x | 공개 | v1.31.0 `7bb2a05` | 사용자 선택(시험판을 공개로). `releases/v1.31.0`(시험판 폴더 복사). 되돌리기 `ln -sfn releases/v1.30.0 current`. 태그 v1.29.3·v1.30.0·v1.31.0은 2026-12-13 파이 배포 키로 push 완료 |
| 2026-12-12 | 파이 허브 | — | `~/web-server/hub/modules/lealnspire.json` 카드 추가(공개·시험판 링크). 허브 저장소 파이 로컬 커밋 b547792 |

## 라즈베리파이 실제 배포 (2026-12-02, DEPLOY1)

- 주소: **https://lealnspire.tail1a38c1.ts.net** — **공개(Funnel, 2026-12-02 사용자 승인: 정적 앱·서버 개인정보 없음·상시 운영 아님)**. 처음엔 tailnet only였음. 되돌리기: `serve.json`의 `AllowFunnel`을 false → `docker compose restart ts`. 이 주소가 기록 저장 출처이므로 바꾸지 않습니다(위 "기록의 저장 범위")
- 파이: `raspberry-m5`(Pi 5 8GB, Debian 13 aarch64, microSD 32GB, Docker 29). SSH 별칭 `raspberry-posting`(계정 `jobchoi`, 키 로그인)
- 분리: DuctTape(`raspberry-m5.…ts.net`, Funnel)·블로그 자동화와 폴더·컨테이너·Tailscale 기기를 나눔. 호스트 포트를 열지 않음
- 구성(`deploy/pi/`): `ts`(tailscale/tailscale v1.104.7, 별도 기기 `lealnspire`, 사용자 공간 모드) + `web`(nginx 1.29-alpine, ts 네트워크 공유). `serve.json`이 443 → 127.0.0.1:80. HTML no-cache, `assets/` 1년 캐시
- 파이 폴더 `~/lealnspire/`: `compose.yaml`·`serve.json`·`nginx.conf`·`.env`(600, 키는 등록 후 비움)·`ts-state/`(기기 인증 상태 — 지우면 재등록 필요)·`site/releases/<태그>/`·`site/current` → 사용할 버전
- 새 버전 배포: `deploy/pi/deploy.sh v1.xx.y` (태그를 임시 작업 트리로 빌드 → rsync → `current` 링크 원자 전환, 컨테이너 재시작 불필요). 되돌리기: `ssh raspberry-posting 'cd ~/lealnspire/site && ln -sfn releases/<이전태그> current'`
- 설정 변경 반영: 파일을 `~/lealnspire/`에 복사 → `docker compose up -d`. `ts`가 다시 시작되면 `web`도 따라 재시작(`depends_on.restart`) — 없으면 네트워크 공유가 끊겨 502(실제로 겪음)
- Tailscale(무료 Personal: 사용자 6명·사용자 기기 무제한·비상업). 인증 키는 첫 등록에만 쓰임(일회용·1일 권장). **관리 화면 Machines → lealnspire → Disable key expiry**를 해 두면 180일 재인증 불필요
- 미검증: 파이 재부팅 후 자동 기동(DuctTape 등 다른 서비스가 있어 재부팅 시험 안 함), 실제 휴대폰·태블릿 접속
- 공개 확인(2026-12-02): DNS-over-HTTPS로 받은 공개 중계 IP(103.84.155.x 2곳)로 `/`·`/guide.html` 200. 이 PC는 Tailscale이 DNS를 가로채 일반 nslookup은 100.x를 돌려줌 — 공개 경로 시험은 DoH 또는 휴대폰 LTE(Tailscale 끔)로
- **T84-8 서버(`/api`)를 붙일 때 주의**: 아이 기록이 서버에 저장되므로 API는 별도 포트(tailnet only)에 두거나, 인증·동의 절차를 갖춘 뒤 공개. Funnel은 포트 단위(443·8443·10000)로 켜짐
