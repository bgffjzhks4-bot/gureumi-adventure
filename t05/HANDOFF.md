# 인수인계 문서 (AI A → AI B)

> 이 문서 **하나만** 보고도(이전 대화 없이) 작업을 이어받을 수 있도록 작성했습니다.
> 프로젝트: T04 비트코인 대시보드의 '일별 기록' 개선 — **요약 + CSV 내보내기** 기능.

---

## 1. 목표 (Goal)
`t05/feature.js` 모듈에 두 함수를 완성한다.
- `summarize(readings)` — 일별 기록 요약 **[AI A 완료]**
- `toCSV(readings)` — 일별 기록을 CSV 문자열로 변환 **[AI B가 할 일]**
완료 기준: `t05/tests.html`의 고정 검사 **10개 전부 통과(10/10)**.

## 2. 현재 상태 (Current state)
- `summarize()` 구현 완료 → 검사 **S01~S05 통과**.
- `toCSV()` 는 아직 미구현 스텁(호출 시 Error를 던짐) → 검사 **S06~S10 실패**.
- 현재 통과: **5 / 10**.
- 버전 ID(저장소 상태): `19ba3bdc6be736b450153f8278c6d7db5f1d5777`  ← 이 커밋 기준으로 작업을 이어받는다.

## 3. 실행 명령 (How to run)
서버 없이 브라우저만 있으면 된다.
- 저장소를 받는다: `git clone https://github.com/bgffjzhks4-bot/gureumi-adventure.git`
- 해당 버전으로 맞춘다: `git checkout 19ba3bdc6be736b450153f8278c6d7db5f1d5777`
- 검사 실행: 브라우저로 `t05/tests.html` 파일을 연다 → 표에 S01~S10 PASS/FAIL이 표시됨.
- (편한 방법) 저장소 폴더에서 `python3 -m http.server 8000` 후 `http://localhost:8000/t05/tests.html` 접속.

## 4. 통과 검사 (Passing tests) — 지금 통과 중
- S01 summarize([]) → count 0, min/max/avg/totalChange 모두 null
- S02 summarize(1건 값100) → count1, min/max/avg/first/last 100, totalChange null
- S03 summarize(100,120) → count2, min100, max120, avg110, totalChange 20
- S04 summarize(100,90,120) → min90, max120, avg103.33, totalChange 20
- S05 summarize(100,105,111) → avg 105.33 (소수 2자리 반올림)

## 5. 남은 문제 (Remaining) — AI B가 해결
`toCSV(readings)` 미구현. 아래 검사가 실패 중:
- S06 toCSV([]) 기대 `"record_date,normalized_value,unit"` (헤더 한 줄만)
- S07 toCSV(1건) 기대 `"record_date,normalized_value,unit\n2026-12-28,100,USD"`
- S08 toCSV(2건) → `split("\n").length === 3`
- S09 toCSV(…) 첫 줄 === `"record_date,normalized_value,unit"`
- S10 toCSV(값 48335.5) → 두 번째 줄 === `"2026-12-28,48335.5,USD"`

## 6. 다음 작업 (Next — AI B 지시사항)
`t05/feature.js`의 `toCSV(readings)` 스텁을 아래 규칙대로 구현한다.
- 1번째 줄(헤더): `record_date,normalized_value,unit`
- 그 뒤 각 기록을 한 줄씩: `<record_date>,<normalized_value>,<unit>`
- 줄 구분자는 `"\n"`. 빈 배열이면 **헤더 한 줄만** 반환(뒤에 빈 줄 없음).
- 숫자 값은 그대로 보존(예: 48335.5 → `48335.5`).
구현 후 `t05/tests.html`을 다시 열어 **10/10**인지 확인한다.

## 7. 변경 금지 범위 (Do NOT change)
- `summarize()` 구현부 — 이미 통과 중이므로 수정 금지.
- `t05/tests.html`의 **검사 ID(S01~S10)·입력값·기대값** — 삭제·완화·변경 금지.
- `function round2`, 모듈 내보내기부(`module.exports`, `window.__t05`).
- `toCSV` 함수의 이름·인자(`readings`)·반환 타입(string) — 시그니처 유지.

---

## 공통 사용량 상한 (AI A·B 동일 적용)
- 시간 상한: **40분**
- 요청/호출 상한: **15회**
AI B도 이 상한 안에서 작업하고, 실제 사용한 시간·요청 수를 기록한다.
