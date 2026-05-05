// Data
const tickerItems = [
  { l: "SAVDO HAJMI", v: "+8.9%", up: true },
  { l: "ISHSIZLIK", v: "5.2%", up: false },
  { l: "KMK SOTUVI", v: "+15.3%", up: true },
  { l: "GDP O'SISH", v: "+5.7%", up: true },
  { l: "INFLATSIYA", v: "9.8%", up: false },
  { l: "EXPORT", v: "+12.4%", up: true },
  { l: "IMPORT", v: "-2.1%", up: false },
  { l: "USD/UZS", v: "12,540", up: true },
];

const features = [
  { n:"01", t:"GPT-5.2 tahlili", d:"OpenAI ning eng so'nggi modeli ma'lumotingizdagi naqshlarni topadi va o'zbek tilida tushuntiradi." },
  { n:"02", t:"Avtomatik bashorat", d:"Vaqt qatorlari asosida keyingi 6 davr uchun o'sish/pasayish bashoratini yaratadi." },
  { n:"03", t:"CSV va Excel", d:".csv, .xlsx, .xls fayllarni qo'llab-quvvatlaydi. Tizim ustunlarni o'zi aniqlaydi." },
  { n:"04", t:"O'zbek tilida", d:"Hisobotlar, xulosalar va tavsiyalar to'liq o'zbek tilida — tarjima talab qilinmaydi." },
  { n:"05", t:"30 soniyadan tez", d:"Yuklash, tahlil, vizualizatsiya va AI xulosa — barchasi yarim daqiqada tayyor bo'ladi." },
  { n:"06", t:"Xavfsiz", d:"Ma'lumotlar shifrlangan ulanish orqali jo'natiladi va faqat sizning tahlilingiz uchun ishlatiladi." },
];

const steps = [
  { n:"01", t:"Faylni yuklang", d:"CSV yoki Excel — drag & drop bilan yoki tanlash orqali. Cheklov: 10MB." },
  { n:"02", t:"Avtomatik aniqlash", d:"Tizim vaqt va qiymat ustunlarini o'zi tanlaydi, statistikani hisoblaydi." },
  { n:"03", t:"AI xulosasi", d:"GPT-5.2 trend, bashorat va biznes tavsiyalarni o'zbek tilida tayyorlaydi." },
  { n:"04", t:"Hisobotni saqlang", d:"Markdown formatda yuklab oling yoki tarixda qoldiring — istalgan vaqtda qayta oching." },
];

// Ticker
const ticker = document.getElementById("ticker");
const tickerHTML = tickerItems.concat(tickerItems, tickerItems).map(it =>
  `<div class="ticker-item"><span class="lbl">${it.l}</span><span class="${it.up?'up':'down'}">${it.v}</span></div>`
).join("");
ticker.innerHTML = tickerHTML;

// Features
document.getElementById("features-grid").innerHTML = features.map(f =>
  `<div class="feature"><div class="num">${f.n}</div><h3>${f.t}</h3><p>${f.d}</p></div>`
).join("");

// Steps
document.getElementById("steps-grid").innerHTML = steps.map(s =>
  `<div class="step"><div class="ghost">${s.n}</div><div class="num">${s.n}</div><h3>${s.t}</h3><p>${s.d}</p></div>`
).join("");

// Chart
(function(){
  const points=[10,18,14,26,22,34,30,42,38,52,48,64];
  const w=420,h=180,p=8,max=Math.max(...points);
  const coords=points.map((v,i)=>{
    const x=p+i*(w-p*2)/(points.length-1);
    const y=h-p-(v/max)*(h-p*2);
    return [x,y];
  });
  const line=coords.map((c,i)=>(i?'L':'M')+c[0].toFixed(1)+','+c[1].toFixed(1)).join(' ');
  const area=line+` L${w-p},${h-p} L${p},${h-p} Z`;
  document.getElementById("line").setAttribute("d",line);
  document.getElementById("area").setAttribute("d",area);
})();

// Year
document.getElementById("y").textContent = new Date().getFullYear();

// Dropzone + analysis
const dz = document.getElementById("dropzone");
const file = document.getElementById("file");
const dzTitle = document.getElementById("dz-title");
const dzSub = document.getElementById("dz-sub");
const statusBox = document.getElementById("status");
const results = document.getElementById("results");

// Configurable backend URL. Defaults to same origin (works when backend serves the static files).
const API_BASE = window.API_BASE || "";

let chart;

function setStatus(msg, kind) {
  if (!msg) { statusBox.hidden = true; return; }
  statusBox.hidden = false;
  statusBox.textContent = msg;
  statusBox.className = "status-box " + (kind || "");
}

function fmt(n) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  if (Math.abs(n) >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return Number(n.toFixed(4)).toString();
}

function renderMeta(meta) {
  const el = document.getElementById("r-meta");
  document.getElementById("r-file").textContent = meta.fileName;
  el.innerHTML = `
    <div><small>QATORLAR</small><strong>${meta.rowCount}</strong></div>
    <div><small>USTUNLAR</small><strong>${meta.columns.length}</strong></div>
    <div><small>VAQT USTUNI</small><strong>${meta.timeColumn || "—"}</strong></div>
    <div><small>SONLI USTUNLAR</small><strong>${meta.numericColumns.length}</strong></div>
  `;
}

function renderStats(analysis) {
  const t = document.getElementById("r-stats");
  const cols = Object.keys(analysis);
  let head = `<thead><tr><th>Ustun</th><th>Soni</th><th>Yig'indi</th><th>O'rtacha</th><th>Median</th><th>Min</th><th>Max</th><th>STD</th><th>O'zgarish %</th></tr></thead><tbody>`;
  let body = "";
  for (const c of cols) {
    const s = analysis[c].stats || {};
    const tr = analysis[c].trend || {};
    body += `<tr>
      <td><strong>${c}</strong></td>
      <td>${s.count ?? "—"}</td>
      <td>${fmt(s.sum)}</td>
      <td>${fmt(s.mean)}</td>
      <td>${fmt(s.median)}</td>
      <td>${fmt(s.min)}</td>
      <td>${fmt(s.max)}</td>
      <td>${fmt(s.std)}</td>
      <td class="${tr.changePct >= 0 ? "pos" : "neg"}">${tr.changePct == null ? "—" : (tr.changePct >= 0 ? "+" : "") + tr.changePct.toFixed(1) + "%"}</td>
    </tr>`;
  }
  t.innerHTML = head + body + "</tbody>";
}

function renderPreview(rows) {
  const t = document.getElementById("r-preview");
  if (!rows.length) { t.innerHTML = ""; return; }
  const cols = Object.keys(rows[0]);
  let html = "<thead><tr>" + cols.map(c => `<th>${c}</th>`).join("") + "</tr></thead><tbody>";
  for (const r of rows) {
    html += "<tr>" + cols.map(c => `<td>${r[c] ?? ""}</td>`).join("") + "</tr>";
  }
  t.innerHTML = html + "</tbody>";
}

function renderChart(chartData, trendInfo) {
  document.getElementById("r-col").textContent = chartData.column;
  const ctx = document.getElementById("r-chart").getContext("2d");
  if (chart) chart.destroy();

  const labels = [...chartData.labels];
  const data = [...chartData.values];

  // append forecast (dashed)
  const forecast = trendInfo?.forecast || [];
  const forecastData = new Array(data.length).fill(null);
  for (let i = 0; i < forecast.length; i++) {
    labels.push("F+" + (i + 1));
    forecastData.push(forecast[i]);
    data.push(null);
  }

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: chartData.column,
          data,
          borderColor: "#1f4dff",
          backgroundColor: "rgba(31,77,255,0.12)",
          fill: true,
          tension: 0.3,
          spanGaps: true,
        },
        {
          label: "Bashorat",
          data: forecastData,
          borderColor: "#1f4dff",
          borderDash: [6, 4],
          backgroundColor: "transparent",
          tension: 0.3,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "bottom" } },
      scales: { x: { ticks: { maxTicksLimit: 12 } } },
    },
  });
}

async function handleFile(f) {
  if (!f) return;
  if (f.size > 10 * 1024 * 1024) {
    setStatus("Fayl 10 MB dan oshmasligi kerak.", "err");
    return;
  }
  dzTitle.textContent = f.name;
  dzSub.textContent = "Yuklanmoqda…";
  setStatus("Tahlil qilinmoqda…", "info");
  results.hidden = true;

  const fd = new FormData();
  fd.append("file", f);

  try {
    const res = await fetch(API_BASE + "/api/analyze", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || "Xatolik");

    renderMeta(json.meta);
    renderStats(json.analysis);
    renderPreview(json.preview);
    const primaryTrend = json.analysis[json.chart.column]?.trend;
    renderChart(json.chart, primaryTrend);

    results.hidden = false;
    setStatus("Tayyor — " + json.meta.rowCount + " qator tahlil qilindi.", "ok");
    dzSub.textContent = "Boshqa fayl yuklash uchun bosing";
  } catch (e) {
    setStatus("Xato: " + e.message, "err");
    dzSub.textContent = "Qayta urinib ko'ring";
  }
}

dz.addEventListener("click", () => file.click());
file.addEventListener("change", e => handleFile(e.target.files[0]));
dz.addEventListener("dragover", e => { e.preventDefault(); dz.classList.add("drag"); });
dz.addEventListener("dragleave", () => dz.classList.remove("drag"));
dz.addEventListener("drop", e => {
  e.preventDefault();
  dz.classList.remove("drag");
  handleFile(e.dataTransfer.files[0]);
});

