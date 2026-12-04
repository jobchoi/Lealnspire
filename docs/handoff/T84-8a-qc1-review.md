# T84-8a QC 1차 반영 확인 — GPT 읽기 전용 재검토 지시서

**읽기 전용.** 파일 수정·커밋·브랜치 변경·패키지 설치 금지. 테스트 실행이 가능하면 결과를 원문 요약으로, 불가능하면 "미실행"으로 적습니다.

- 저장소: `/home/mormot/workspace/Lealnspire`, 브랜치 `feature/T84-8-sync-model`
- 대상 커밋: `6f3a9fb`(QC 1차 반영). 비교: `git diff efd496c 6f3a9fb`
- 기준 문서: 원 지시서 [T84-8a.md](T84-8a.md), 수정 요청 [T84-8a-qc1.md](T84-8a-qc1.md), 1차 검토 [../design/T84-8a-review-gpt.md](../design/T84-8a-review-gpt.md)
- 사실(Claude 확인, 2026-12-02 회사 PC): `npm run verify` 통과(lint 0, 테스트 파일 48개, 빌드 성공)

## 확인할 것 (필수 수정 여부만 판단)

1. **필수 1 해결 여부** — `fromSequence` 선택화와 `from`/`to` 보존이 상세가 정리된 실제 v3 요약(`parseHistory` 결과)을 중복·이중 합산 없이 옮기는가. 같은 방문에 `fromSequence`가 있는 요약과 없는 요약이 섞일 때 처리(현재 `inconsistent` 거부)가 계약 문서와 일치하는가.
2. **필수 2 해결 여부** — 코드 개정은 `validStageDocument`, 저장본은 projects.v1(판본 1)만 수신하는가. 손상·미래 판본 거부 시 상태 불변인가. 기존 검사를 중복 구현하지 않았는가.
3. **범위 위반** — `src/model/sync/`, `docs/design/server-contract.md` 밖 변경은 `ProgressRepository.ts`의 export 추가뿐인가(동작 변경 없음).
4. **새로 생긴 문제** — 특히 `sync.test.ts`의 크기 상한 테스트: 예전에는 정확히 256KiB 묶음을 "수신"했으나 지금은 긴 id로 만들어 `invalid`를 기대함. 상한 경계(같으면 허용, 1바이트 초과면 `tooLarge`)를 여전히 증명하는가, 유효한 큰 묶음으로 되돌려야 하는가.
5. 권장 항목(작품 이름 원문 전송 안내)이 계약 문서에 들어갔는가.

## 보고 형식

1) 결론(병합 가능 / 수정 필요) 2) 필수 수정(파일:줄, 근거, 고칠 방향) 3) 권장 4) 위 1~5 판정표. 추측과 확인한 사실을 구분합니다.
