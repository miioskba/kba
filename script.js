const MONTHS = ["Jan", "Feb", "Mrz", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const MONTH_RANGE_LABEL = { Jan: "Jan", Feb: "Jan–Feb", Mrz: "Jan–Mrz", Apr: "Jan–Apr", Mai: "Jan–Mai", Jun: "Jan–Jun", Jul: "Jan–Jul", Aug: "Jan–Aug", Sep: "Jan–Sep", Okt: "Jan–Okt", Nov: "Jan–Nov", Dez: "Jan–Dez" };

const FALLBACK_MONTHS = [
  { monat: "Jan", wert_2025: 3582, wert_2026: 4005 },
  { monat: "Feb", wert_2025: 4716, wert_2026: 8228 },
  { monat: "Mrz", wert_2025: 7919, wert_2026: 8872 },
  { monat: "Apr", wert_2025: 10065, wert_2026: 7726 },
  { monat: "Mai", wert_2025: 8573, wert_2026: 7030 },
  { monat: "Jun", wert_2025: null, wert_2026: null },
  { monat: "Jul", wert_2025: null, wert_2026: null },
  { monat: "Aug", wert_2025: null, wert_2026: null },
  { monat: "Sep", wert_2025: null, wert_2026: null },
  { monat: "Okt", wert_2025: null, wert_2026: null },
  { monat: "Nov", wert_2025: null, wert_2026: null },
  { monat: "Dez", wert_2025: null, wert_2026: null }
];
const FALLBACK_TREND = [
  { label: "2020", wert: 76228 },
  { label: "2021", wert: 79594 },
  { label: "2022", wert: 65600 },
  { label: "2023", wert: 67451 },
  { label: "2024", wert: 73496 },
  { label: "2025", wert: 71575 },
  { label: "12M", wert: 72581 }
];

init();

async function init() {
  const months = await loadCsv("monate.csv", FALLBACK_MONTHS, row => ({
    monat: row.monat,
    wert_2025: toNumber(row.wert_2025),
    wert_2026: toNumber(row.wert_2026)
  }));
  const trend = await loadCsv("trend.csv", FALLBACK_TREND, row => ({
    label: row.label,
    wert: toNumber(row.wert)
  }));

  const latestIndex = getLatestIndex(months);
  const latest = months[latestIndex];
  const previous = Number(latest.wert_2025);
  const current = Number(latest.wert_2026);
  const monthChange = pctChange(current, previous);
  const cum2026 = sumUntil(months, "wert_2026", latestIndex);
  const cum2025 = sumUntil(months, "wert_2025", latestIndex);
  const cumChange = pctChange(cum2026, cum2025);

  updateKpis({ latest, latestIndex, current, previous, monthChange, cum2026, cum2025, cumChange });
  drawMonthlyChart("monthlyChart", months.slice(0, latestIndex + 1));
  drawTrendChart("trendChart", trend);
}

async function loadCsv(path, fallback, mapRow) {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (!response.ok) throw new Error("CSV nicht gefunden");
    const text = await response.text();
    return parseCsv(text).map(mapRow);
  } catch (e) {
    return fallback;
  }
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  const headers = lines.shift().split(",").map(h => h.trim());
  return lines.map(line => {
    const values = line.split(",").map(v => v.trim());
    return Object.fromEntries(headers.map((h, i) => [h, values[i] ?? ""]));
  });
}

function toNumber(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const normalized = String(value).replace(/\./g, "").replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function getLatestIndex(months) {
  for (let i = months.length - 1; i >= 0; i--) {
    if (Number.isFinite(months[i].wert_2026)) return i;
  }
  return 0;
}

function sumUntil(rows, key, index) {
  return rows.slice(0, index + 1).reduce((sum, row) => sum + (Number(row[key]) || 0), 0);
}

function pctChange(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

function updateKpis(data) {
  const range = MONTH_RANGE_LABEL[data.latest.monat] || `Jan–${data.latest.monat}`;
  setText("currentPeriod", `${data.latest.monat} 2026`);
  setText("currentValue", formatNumber(data.current));
  setPill("monthChange", data.monthChange, "gegenüber Vorjahresmonat");
  setText("monthCompare", `${data.latest.monat} 2025: ${formatNumber(data.previous)}`);
  setText("cumLabel2026", `${range} 2026`);
  setText("cumLabel2025", `${range} 2025`);
  setText("cum2026", formatNumber(data.cum2026));
  setText("cum2025", formatNumber(data.cum2025));
  setPill("cumChange", data.cumChange, "gegenüber Vorjahreszeitraum");
  setText("monthlySubtitle", `Januar bis ${data.latest.monat}: 2025 vs. 2026`);
  const max = Math.max(data.cum2026, data.cum2025);
  document.getElementById("bar2026").style.width = `${(data.cum2026 / max) * 100}%`;
  document.getElementById("bar2025").style.width = `${(data.cum2025 / max) * 100}%`;
}

function setText(id, value) { document.getElementById(id).textContent = value; }

function setPill(id, pct, suffix) {
  const el = document.getElementById(id);
  const positive = pct >= 0;
  const sign = positive ? "+" : "";
  el.textContent = `${sign}${formatPct(pct)} ${suffix}`;
  el.classList.toggle("negative", !positive);
}

function formatNumber(n) {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 }).format(n || 0);
}

function formatPct(n) {
  if (n === null || !Number.isFinite(n)) return "–";
  const rounded = Math.abs(n) < 10 ? n.toFixed(1) : n.toFixed(0);
  return `${rounded.replace(".", ",")}%`;
}

function drawMonthlyChart(svgId, rows) {
  const svg = document.getElementById(svgId);
  const W = 760, H = 390;
  // Mehr Luft rechts und oben, damit Beschriftungen nicht in die Legende rutschen
  // und der letzte 2025-Wert nicht abgeschnitten wird.
  const m = { top: 64, right: 86, bottom: 46, left: 58 };
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = "";
  const values = rows.flatMap(r => [r.wert_2025, r.wert_2026]).filter(Number.isFinite);
  const maxY = Math.ceil(Math.max(...values) / 1000) * 1000 + 1000;
  const minY = 0;
  const x = i => m.left + i * ((W - m.left - m.right) / Math.max(rows.length - 1, 1));
  const y = v => H - m.bottom - ((v - minY) / (maxY - minY)) * (H - m.top - m.bottom);

  [0, maxY * .25, maxY * .5, maxY * .75, maxY].forEach(t => {
    line(svg, m.left, y(t), W - m.right, y(t), "grid-line");
    text(svg, m.left - 12, y(t) + 4, compact(t), "tick-label", "end");
  });
  rows.forEach((r, i) => text(svg, x(i), H - 16, r.monat, "tick-label", "middle"));

  drawLine(svg, rows.map((r, i) => [x(i), y(r.wert_2025)]), "#aeb8c8", 3);
  drawLine(svg, rows.map((r, i) => [x(i), y(r.wert_2026)]), "#1f5eff", 4);

  rows.forEach((r, i) => {
    const xi = x(i);
    const y25 = y(r.wert_2025);
    const y26 = y(r.wert_2026);

    point(svg, xi, y25, 4, "#aeb8c8", "#fff", 2);
    point(svg, xi, y26, 5, "#1f5eff", "#fff", 2);

    // Standard-Positionen
    let label25 = { x: xi, y: y25 + 22, anchor: "middle" };
    let label26 = { x: xi, y: y26 - 14, anchor: "middle" };

    // Am rechten Rand die Labels nach innen ziehen. Sonst wird vor allem Mai 2025
    // schnell unlesbar oder abgeschnitten.
    if (i === rows.length - 1) {
      label25 = { x: xi - 12, y: y25 - 10, anchor: "end" };
      label26 = { x: xi + 10, y: y26 - 10, anchor: "start" };
    }

    // Wenn beide Linien sehr nah beieinander liegen, Labels auseinanderziehen.
    if (Math.abs(y25 - y26) < 30) {
      label25.y = y25 + 24;
      label26.y = y26 - 18;
    }

    text(svg, label25.x, label25.y, formatNumber(r.wert_2025), "value-label soft", label25.anchor);
    text(svg, label26.x, label26.y, formatNumber(r.wert_2026), "value-label", label26.anchor);
  });
}

function drawTrendChart(svgId, rows) {
  const svg = document.getElementById(svgId);
  const W = 760, H = 205;
  const m = { top: 24, right: 30, bottom: 34, left: 42 };
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = "";
  const values = rows.map(r => r.wert).filter(Number.isFinite);
  const minY = Math.floor((Math.min(...values) - 3000) / 5000) * 5000;
  const maxY = Math.ceil((Math.max(...values) + 3000) / 5000) * 5000;
  const x = i => m.left + i * ((W - m.left - m.right) / Math.max(rows.length - 1, 1));
  const y = v => H - m.bottom - ((v - minY) / (maxY - minY)) * (H - m.top - m.bottom);

  [minY, (minY + maxY) / 2, maxY].forEach(t => line(svg, m.left, y(t), W - m.right, y(t), "grid-line"));
  rows.forEach((r, i) => text(svg, x(i), H - 10, r.label, "tick-label", "middle"));
  drawLine(svg, rows.map((r, i) => [x(i), y(r.wert)]), "#1f5eff", 3);
  rows.forEach((r, i) => {
    point(svg, x(i), y(r.wert), 4, "#1f5eff", "#fff", 2);
    text(svg, x(i), y(r.wert) - 10, compact(r.wert), "value-label", "middle");
  });
}

function drawLine(svg, points, color, width) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", points.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" "));
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", color);
  path.setAttribute("stroke-width", width);
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
}
function line(svg, x1, y1, x2, y2, cls) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "line");
  el.setAttribute("x1", x1); el.setAttribute("y1", y1); el.setAttribute("x2", x2); el.setAttribute("y2", y2);
  el.setAttribute("class", cls);
  svg.appendChild(el);
}
function point(svg, cx, cy, r, fill, stroke, sw) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  el.setAttribute("cx", cx); el.setAttribute("cy", cy); el.setAttribute("r", r);
  el.setAttribute("fill", fill); el.setAttribute("stroke", stroke); el.setAttribute("stroke-width", sw);
  svg.appendChild(el);
}
function text(svg, x, y, content, cls, anchor = "start") {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "text");
  el.setAttribute("x", x); el.setAttribute("y", y); el.setAttribute("class", cls);
  el.setAttribute("text-anchor", anchor);
  el.textContent = content;
  svg.appendChild(el);
}
function compact(n) {
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return formatNumber(n);
}
