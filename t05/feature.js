"use strict";
/* ============================================================
   T05 개선 기능: T04 대시보드 '일별 기록' → 요약 + CSV 내보내기
   - 두 AI가 이어달리기(인수인계)로 완성하는 모듈. (시작 스캐폴드)
   - [AI A] summarize() 구현  → 검사 S01~S05 통과
   - [AI B] toCSV()   구현    → 검사 S06~S10 통과
   입력 readings: [{ record_date:"YYYY-MM-DD", normalized_value:number, unit:string }, ...]
   ============================================================ */

function round2(n){ return Math.round(n * 100) / 100; }

/* [AI A / 미구현 스텁] 일별 기록 요약 */
function summarize(readings){
  throw new Error("TODO(AI A): summarize 구현 — 검사 S01~S05 참고");
}

/* [AI B / 미구현 스텁] 일별 기록 → CSV 문자열 */
function toCSV(readings){
  throw new Error("TODO(AI B): toCSV 구현 — 검사 S06~S10 참고");
}

if (typeof module !== "undefined" && module.exports) module.exports = { summarize, toCSV, round2 };
if (typeof window !== "undefined") window.__t05 = { summarize, toCSV, round2 };
