// =====================================================
// api.js : 서버(백엔드)와 데이터를 주고받는 파일
// =====================================================
// true  : 서버 없이 가짜 데이터로 동작 (연결 전)
// false : 진짜 서버에 요청 (연결 후, GitHub에는 false로 올린다)
const USE_MOCK = false;

// 화면과 API가 같은 서버에서 나오므로 비워 둔다
const API_BASE = "";

// -----------------------------------------------------
// 진짜 서버에 요청 보내기
// -----------------------------------------------------
async function request(method, path, body, readBody = true) {
  const options = { method: method, headers: {} };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(API_BASE + path, options);
  } catch (e) {
    throw new Error("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
  }

  // 200번대면 성공
  if (res.ok) {
    return readBody ? res.json() : null;
  }

  // 실패: 응답 코드에 따라 문구 정하기
  let detail = null;
  try {
    detail = (await res.json()).detail;
  } catch (e) {}

  if (res.status === 422) {
    throw new Error("입력값을 다시 확인해 주세요.");
  }
  if ((res.status === 400 || res.status === 404) && typeof detail === "string") {
    throw new Error(detail);
  }
  throw new Error("요청을 처리하지 못했습니다. (오류 코드 " + res.status + ")");
}

// -----------------------------------------------------
// 가짜 데이터 (서버와 똑같은 모양, 똑같은 규칙)
// -----------------------------------------------------
const MOCK_KEY = "subscription_mock_data";
const CATEGORIES = ["영상", "음악", "쇼핑", "기타"];
let mockMemory = null;

function mockDate(daysFromToday) {
  const d = todayStart();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function mockInitial() {
  return [
    { id: 1, name: "넷플릭스", price: 17000, cycle: "monthly", next_payment_date: mockDate(2), category: "영상", canceled: false },
    { id: 2, name: "유튜브 프리미엄", price: 14900, cycle: "monthly", next_payment_date: mockDate(12), category: "영상", canceled: false },
    { id: 3, name: "멜론", price: 10900, cycle: "monthly", next_payment_date: mockDate(0), category: "음악", canceled: false },
    { id: 4, name: "쿠팡 와우", price: 7890, cycle: "monthly", next_payment_date: mockDate(5), category: "쇼핑", canceled: false },
    { id: 5, name: "노션", price: 120000, cycle: "yearly", next_payment_date: mockDate(40), category: "기타", canceled: false },
    { id: 6, name: "왓챠", price: 7900, cycle: "monthly", next_payment_date: mockDate(-3), category: "영상", canceled: true },
  ];
}

function mockLoad() {
  try {
    const saved = localStorage.getItem(MOCK_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  if (!mockMemory) mockMemory = mockInitial();
  return mockMemory;
}

function mockSave(list) {
  mockMemory = list;
  try {
    localStorage.setItem(MOCK_KEY, JSON.stringify(list));
  } catch (e) {}
}

// 새 번호: 지금까지 쓴 번호 중 가장 큰 것 + 1 (삭제된 번호는 다시 쓰지 않음)
function mockNextId(list) {
  let next = list.reduce((max, s) => Math.max(max, s.id), 0) + 1;
  try {
    next = Math.max(next, Number(localStorage.getItem(MOCK_KEY + "_next_id")) || 0);
    localStorage.setItem(MOCK_KEY + "_next_id", next + 1);
  } catch (e) {}
  return next;
}

function mockFind(list, id) {
  const item = list.find((s) => s.id === id);
  if (!item) throw new Error("구독을 찾을 수 없습니다");
  return item;
}

function mockIsValidDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = toLocalDate(text);
  const p = text.split("-").map(Number);
  return d.getFullYear() === p[0] && d.getMonth() + 1 === p[1] && d.getDate() === p[2];
}

// 서버의 입력값 검사(422)를 흉내 냄. 서버처럼 422 → 404 → 400 순서로 검사한다
function mockValidate(data) {
  const ok =
    typeof data.name === "string" && data.name.length >= 1 && data.name.length <= 30 &&
    Number.isInteger(data.price) && data.price >= 1 && data.price <= 1000000 &&
    (data.cycle === "monthly" || data.cycle === "yearly") &&
    typeof data.next_payment_date === "string" && mockIsValidDate(data.next_payment_date) &&
    CATEGORIES.includes(data.category);
  if (!ok) throw new Error("입력값을 다시 확인해 주세요.");
}

// 서버 정렬 규칙: 이용 중 먼저 → 결제일 빠른 순 → id 작은 순
function mockSort(list) {
  return list.slice().sort((a, b) =>
    (a.canceled - b.canceled) ||
    a.next_payment_date.localeCompare(b.next_payment_date) ||
    (a.id - b.id)
  );
}

// 서버 통계 규칙
function mockSummary(list) {
  const byCategory = {};
  let monthlySum = 0;
  let yearlySum = 0;
  CATEGORIES.forEach((c) => {
    const active = list.filter((s) => !s.canceled && s.category === c);
    const m = active.filter((s) => s.cycle === "monthly").reduce((t, s) => t + s.price, 0);
    const y = active.filter((s) => s.cycle === "yearly").reduce((t, s) => t + s.price, 0);
    byCategory[c] = Math.floor(m + y / 12);
    monthlySum += m;
    yearlySum += y;
  });
  return {
    monthly_average: CATEGORIES.reduce((t, c) => t + byCategory[c], 0),
    yearly_total: monthlySum * 12 + yearlySum,
    active_count: list.filter((s) => !s.canceled).length,
    by_category: byCategory,
  };
}

function copy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// -----------------------------------------------------
// 화면에서 쓰는 함수 (명세서 4.1의 1~8번)
// -----------------------------------------------------
const api = {
  // 1. GET /subscriptions?status=all|active|canceled
  async list(status) {
    if (USE_MOCK) {
      let list = mockLoad();
      if (status === "active") list = list.filter((s) => !s.canceled);
      if (status === "canceled") list = list.filter((s) => s.canceled);
      return copy(mockSort(list));
    }
    return request("GET", "/subscriptions?status=" + status);
  },

  // 2. GET /subscriptions/summary
  async summary() {
    if (USE_MOCK) return mockSummary(mockLoad());
    return request("GET", "/subscriptions/summary");
  },

  // 3. GET /subscriptions/{id}
  async get(id) {
    if (USE_MOCK) return copy(mockFind(mockLoad(), id));
    return request("GET", "/subscriptions/" + id);
  },

  // 4. POST /subscriptions
  async create(data) {
    if (USE_MOCK) {
      mockValidate(data);
      const list = mockLoad();
      const newId = mockNextId(list);
      const item = { id: newId, ...data, canceled: false };
      list.push(item);
      mockSave(list);
      return copy(item);
    }
    return request("POST", "/subscriptions", data);
  },

  // 5. PUT /subscriptions/{id}
  async update(id, data) {
    if (USE_MOCK) {
      mockValidate(data);
      const list = mockLoad();
      const item = mockFind(list, id);
      Object.assign(item, data);
      mockSave(list);
      return copy(item);
    }
    return request("PUT", "/subscriptions/" + id, data);
  },

  // 6. DELETE /subscriptions/{id}  (응답 본문은 읽지 않음)
  async remove(id) {
    if (USE_MOCK) {
      const list = mockLoad();
      mockFind(list, id);
      mockSave(list.filter((s) => s.id !== id));
      return null;
    }
    return request("DELETE", "/subscriptions/" + id, undefined, false);
  },

  // 7. PATCH /subscriptions/{id}/cancel
  async cancel(id) {
    if (USE_MOCK) {
      const list = mockLoad();
      const item = mockFind(list, id);
      if (item.canceled) throw new Error("이미 해지된 구독입니다");
      item.canceled = true;
      mockSave(list);
      return copy(item);
    }
    return request("PATCH", "/subscriptions/" + id + "/cancel");
  },

  // 8. PATCH /subscriptions/{id}/restore  본문: { next_payment_date }
  async restore(id, nextPaymentDate) {
    if (USE_MOCK) {
      if (!mockIsValidDate(nextPaymentDate)) throw new Error("입력값을 다시 확인해 주세요.");
      const list = mockLoad();
      const item = mockFind(list, id);
      if (!item.canceled) throw new Error("해지된 구독이 아닙니다");
      item.canceled = false;
      item.next_payment_date = nextPaymentDate;
      mockSave(list);
      return copy(item);
    }
    return request("PATCH", "/subscriptions/" + id + "/restore", { next_payment_date: nextPaymentDate });
  },
};