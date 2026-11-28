// =====================================================
// list.js : 구독 목록 화면
// 요청: 1번 목록, 6번 삭제, 7번 해지, 8번 해지 취소
// =====================================================

let currentStatus = "all"; // 지금 선택된 필터

async function loadList() {
  try {
    const list = await api.list(currentStatus);
    drawCards(list);
  } catch (err) {
    showError(err.message);
  }
}

function drawCards(list) {
  const box = document.getElementById("card-list");

  if (list.length === 0) {
    box.innerHTML = '<div class="card empty">등록된 구독이 없습니다</div>';
    return;
  }

  box.innerHTML = list.map((s) => (s.canceled ? canceledCard(s) : activeCard(s))).join("");
}

// 이용 중 카드: 수정 / 해지 / 삭제
function activeCard(s) {
  const d = ddayInfo(s.next_payment_date);
  return (
    '<div class="card sub-card">' +
      '<div class="top">' +
        '<span class="title">' + escapeHtml(s.name) + "</span>" +
        '<span class="badge ' + (d.soon ? "red" : "") + '">' + d.text + "</span>" +
      "</div>" +
      '<div class="price">' + formatWon(s.price) + "</div>" +
      '<div class="info">' + cycleText(s.cycle) + " · " + escapeHtml(s.category) + "</div>" +
      '<div class="info">다음 결제일 ' + prettyDate(s.next_payment_date) + "</div>" +
      '<div class="buttons">' +
        '<a class="button" href="form.html?id=' + s.id + '">수정</a>' +
        '<button onclick="onCancel(' + s.id + ', this)">해지</button>' +
        '<button class="danger" onclick="onDelete(' + s.id + ', this)">삭제</button>' +
      "</div>" +
    "</div>"
  );
}

// 해지 카드: 흐리게, "해지됨", D-day 숨김, 해지 취소 / 삭제
function canceledCard(s) {
  return (
    '<div class="card sub-card canceled">' +
      '<div class="top">' +
        '<span class="title">' + escapeHtml(s.name) + "</span>" +
        '<span class="badge">해지됨</span>' +
      "</div>" +
      '<div class="price">' + formatWon(s.price) + "</div>" +
      '<div class="info">' + cycleText(s.cycle) + " · " + escapeHtml(s.category) + "</div>" +
      '<div class="info">다음 결제일 ' + prettyDate(s.next_payment_date) + "</div>" +
      '<div class="buttons">' +
        '<button onclick="openRestore(' + s.id + ')">해지 취소</button>' +
        '<button class="danger" onclick="onDelete(' + s.id + ', this)">삭제</button>' +
      "</div>" +
      '<div class="restore-box" id="restore-' + s.id + '" hidden>' +
        '<input type="date" id="restore-date-' + s.id + '" value="' + s.next_payment_date + '">' +
        '<button class="primary" onclick="onRestore(' + s.id + ', this)">확인</button>' +
        '<button onclick="closeRestore(' + s.id + ')">닫기</button>' +
      "</div>" +
    "</div>"
  );
}

// 해지 → 7번
async function onCancel(id, button) {
  hideError();
  button.disabled = true;
  try {
    await api.cancel(id);
    await loadList();
  } catch (err) {
    showError(err.message);
    button.disabled = false;
  }
}

// 삭제 → 6번
async function onDelete(id, button) {
  if (!confirm("정말 삭제할까요? 삭제하면 되돌릴 수 없습니다.")) return;
  hideError();
  button.disabled = true;
  try {
    await api.remove(id);
    await loadList();
  } catch (err) {
    showError(err.message);
    button.disabled = false;
  }
}

// 해지 취소 날짜 칸 열기/닫기
function openRestore(id) {
  document.getElementById("restore-" + id).hidden = false;
}
function closeRestore(id) {
  document.getElementById("restore-" + id).hidden = true;
}

// 해지 취소 확인 → 8번
async function onRestore(id, button) {
  const date = document.getElementById("restore-date-" + id).value;
  if (!date) {
    showError("결제일을 입력해 주세요.");
    return;
  }
  hideError();
  button.disabled = true;
  try {
    await api.restore(id, date);
    await loadList();
  } catch (err) {
    showError(err.message);
    button.disabled = false;
  }
}

// 필터 버튼
document.getElementById("filters").addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  currentStatus = button.dataset.status;
  document.querySelectorAll("#filters button").forEach((b) => {
    b.classList.toggle("selected", b === button);
  });
  hideError();
  loadList();
});

loadList();