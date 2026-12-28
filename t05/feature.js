"use strict";
/* ============================================================
   T05 개선 기능: T04 대시보드 '일별 기록' → 요약 + CSV 내보내기
   - 두 AI가 이어달리기(인수인계)로 완성하는 모듈.
   - [AI A] summarize() 구현  → 검사 S01~S05 통과
   - [AI B] toCSV()   구현    → 검사 S06~S10 통과
   입력 readings: [{ record_date:"YYYY-MM-DD", normalized_value:number, unit:string }, ...]
   ============================================================ */

function round2(n){ return Math.round(n * 100) / 100; }

/* [AI A / 구현 완료] 일별 기록 요약 */
function summarize(readings){
  const rows = Array.isArray(readings) ? readings.slice() : [];
  rows.sort((a, b) => String(a.record_date).localeCompare(String(b.record_date)));
  if (rows.length === 0) {
    return { count:0, min:null, max:null, avg:null, first:null, last:null, firstDate:null, lastDate:null, totalChange:null };
  }
  const vals = rows.map(r => Number(r.normalized_value));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const avg = round2(vals.reduce((s, v) => s + v, 0) / vals.length);
  const first = vals[0];
  const last = vals[vals.length - 1];
  const totalChange = rows.length >= 2 ? round2(last - first) : null;
  return { count:rows.length, min, max, avg, first, last,
    firstDate:rows[0].record_date, lastDate:rows[rows.length - 1].record_date, totalChange };
}

/* [AI B / 미구현 스텁] 일별 기록 → CSV 문자열 */
function toCSV(readings){
  throw new Error("TODO(AI B): toCSV 구현 — 검사 S06~S10 참고");
}

if (typeof module !== "undefined" && module.exports) module.exports = { summarize, toCSV, round2 };
if (typeof window !== "undefined") window.__t05 = { summarize, toCSV, round2 };
