// =====================================================
// common.js : 여러 화면에서 같이 쓰는 함수 모음
// =====================================================

// 17000 → "17,000원"
function formatWon(amount) {
  return Number(amount).toLocaleString("ko-KR") + "원";
}

// "monthly" → "월간", "yearly" → "연간"
function cycleText(cycle) {
  return cycle === "yearly" ? "연간" : "월간";
}

// "2026-12-15" → "12월 15일"
function prettyDate(dateText) {
  const parts = dateText.split("-");
  return Number(parts[1]) + "월 " + Number(parts[2]) + "일";
}

// "2026-12-15" → 내 컴퓨터 기준 2026년 12월 15일 0시
// new Date("2026-12-15")는 UTC 기준이라 쓰지 않는다
function toLocalDate(dateText) {
  const parts = dateText.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// 오늘 0시
function todayStart() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

// 결제일까지 남은 날 (오늘이면 0, 지났으면 음수)
function daysLeft(dateText) {
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round((toLocalDate(dateText) - todayStart()) / oneDay);
}

// D-day 글자와 빨간색 여부
function ddayInfo(dateText) {
  const n = daysLeft(dateText);
  if (n < 0) return { text: "결제일 지남", soon: false };
  if (n === 0) return { text: "D-Day", soon: true };
  return { text: "D-" + n, soon: n <= 7 };
}

// 사용자가 입력한 글자를 화면에 안전하게 넣기
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 화면 맨 위 빨간 상자에 에러 문구 보여주기
function showError(message) {
  const box = document.getElementById("error-box");
  box.textContent = message;
  box.hidden = false;
  window.scrollTo(0, 0);
}

function hideError() {
  document.getElementById("error-box").hidden = true;
}