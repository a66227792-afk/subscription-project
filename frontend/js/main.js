// =====================================================
// main.js : 대시보드 화면
// 요청: 2번 summary, 1번 ?status=active
// =====================================================

// 카테고리 순서와 색 (고정)
const CHART_COLORS = {
  "영상": "#3B5BDB",
  "음악": "#F59F00",
  "쇼핑": "#12B886",
  "기타": "#868E96",
};

async function loadMain() {
  try {
    const summary = await api.summary();
    const activeList = await api.list("active");

    document.getElementById("monthly-average").textContent = formatWon(summary.monthly_average);
    document.getElementById("yearly-total").textContent = formatWon(summary.yearly_total);

    // 카테고리별로 이용 중인 구독 이름 묶기
    const namesByCategory = groupByCategory(activeList);

    drawChart(summary, namesByCategory);
    drawCategoryDetail(summary, namesByCategory);
    drawSoonList(activeList);
  } catch (err) {
    showError(err.message);
  }
}

// { "영상": [구독, 구독], "음악": [구독], ... } 모양으로 묶기
function groupByCategory(activeList) {
  const groups = {};
  Object.keys(CHART_COLORS).forEach((category) => { groups[category] = []; });
  activeList.forEach((s) => {
    if (groups[s.category]) groups[s.category].push(s);
  });
  return groups;
}

// 카테고리별 도넛 그래프 (0원인 카테고리는 뺀다)
function drawChart(summary, namesByCategory) {
  if (summary.active_count === 0) {
    document.getElementById("chart-area").hidden = true;
    document.getElementById("chart-empty").hidden = false;
    return;
  }

  const labels = [];
  const values = [];
  const colors = [];
  Object.keys(CHART_COLORS).forEach((category) => {
    const amount = summary.by_category[category] || 0;
    if (amount > 0) {
      labels.push(category);
      values.push(amount);
      colors.push(CHART_COLORS[category]);
    }
  });

  new Chart(document.getElementById("chart"), {
    type: "doughnut",
    data: { labels: labels, datasets: [{ data: values, backgroundColor: colors }] },
    options: {
      plugins: {
        legend: { position: "bottom" },
        tooltip: {
          callbacks: {
            label: (ctx) => ctx.label + ": " + formatWon(ctx.raw),
            // 마우스를 올리면 그 카테고리에 속한 구독 이름도 보여준다
            afterLabel: (ctx) => namesByCategory[ctx.label].map((s) => "· " + s.name),
          },
        },
      },
    },
  });
}

// 그래프 옆: 카테고리별 합계와 그 안의 구독 이름
function drawCategoryDetail(summary, namesByCategory) {
  const box = document.getElementById("category-detail");
  const rows = [];

  Object.keys(CHART_COLORS).forEach((category) => {
    const amount = summary.by_category[category] || 0;
    if (amount === 0) return;

    const items = namesByCategory[category]
      .map((s) =>
        '<div class="cat-item">' +
          "<span>" + escapeHtml(s.name) + "</span>" +
          "<span>" + formatWon(s.price) + '<span class="cycle">' + (s.cycle === "yearly" ? "/년" : "/월") + "</span></span>" +
        "</div>"
      )
      .join("");

    rows.push(
      '<div class="cat-row">' +
        '<div class="cat-head">' +
          '<span class="cat-dot" style="background:' + CHART_COLORS[category] + '"></span>' +
          category +
          '<span class="cat-total">' + formatWon(amount) + "</span>" +
        "</div>" +
        '<div class="cat-items">' + items + "</div>" +
      "</div>"
    );
  });

  box.innerHTML = rows.join("");
}

// D-day가 0~7일인 구독을 결제일 순으로 최대 5개
function drawSoonList(activeList) {
  const box = document.getElementById("soon-list");
  const soon = activeList
    .filter((s) => {
      const n = daysLeft(s.next_payment_date);
      return n >= 0 && n <= 7;
    })
    .slice(0, 5);

  if (soon.length === 0) {
    box.innerHTML = '<div class="empty">7일 안에 결제될 구독이 없습니다</div>';
    return;
  }

  box.innerHTML = soon.map((s) => {
    const d = ddayInfo(s.next_payment_date);
    return (
      '<div class="soon-row">' +
        '<span class="badge ' + (d.soon ? "red" : "") + '">' + d.text + "</span>" +
        '<span class="name">' + escapeHtml(s.name) + "</span>" +
        "<span>" + formatWon(s.price) + "</span>" +
      "</div>"
    );
  }).join("");
}

loadMain();