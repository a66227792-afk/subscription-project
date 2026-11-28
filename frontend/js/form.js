// =====================================================
// form.js : 등록·수정 화면
// 주소에 ?id=번호가 없으면 등록(4번), 있으면 수정(3번으로 불러오고 5번으로 저장)
// =====================================================

const params = new URLSearchParams(location.search);
const editId = params.has("id") ? Number(params.get("id")) : null;
const submitButton = document.getElementById("submit-button");

// 수정 모드: 제목, 버튼 글자 바꾸고 기존 값 채우기
async function setupEditMode() {
  if (editId === null) return;

  document.title = "구독 수정 - 구독 관리";
  document.getElementById("page-title").textContent = "구독 수정";
  document.getElementById("nav-form").classList.remove("current");
  submitButton.textContent = "저장하기";
  submitButton.disabled = true;

  try {
    const s = await api.get(editId);
    document.getElementById("name").value = s.name;
    document.getElementById("price").value = s.price;
    document.querySelector('input[name="cycle"][value="' + s.cycle + '"]').checked = true;
    document.getElementById("next-payment-date").value = s.next_payment_date;
    document.getElementById("category").value = s.category;
    submitButton.disabled = false;
  } catch (err) {
    // 404 등: 에러 보여주고 저장 버튼은 막아 둔다
    showError(err.message);
  }
}

// 입력값을 명세서 4.2 모양으로 묶기
function readForm() {
  return {
    name: document.getElementById("name").value.trim(),
    price: Number(document.getElementById("price").value),
    cycle: document.querySelector('input[name="cycle"]:checked').value,
    next_payment_date: document.getElementById("next-payment-date").value,
    category: document.getElementById("category").value,
  };
}

document.getElementById("sub-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  hideError();
  submitButton.disabled = true;

  try {
    const data = readForm();
    if (editId === null) {
      await api.create(data);
    } else {
      await api.update(editId, data);
    }
    location.href = "list.html";
  } catch (err) {
    // 실패하면 입력값은 그대로 두고 에러만 보여준다
    showError(err.message);
    submitButton.disabled = false;
  }
});

setupEditMode();