// IqtisodAI backend — parses CSV/XLSX/XLS, computes statistics + trend
import express from "express";
import cors from "cors";
import multer from "multer";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

app.use(cors());
app.use(express.json());

// Serve the static frontend from ../  (so one server runs everything)
app.use(express.static(path.join(__dirname, "..")));

// ---------- helpers ----------
const DATE_RE =
  /^\d{4}[-/.]\d{1,2}([-/.]\d{1,2})?$|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/;

function toNumber(v) {
  if (v === null || v === undefined || v === "") return NaN;
  if (typeof v === "number") return v;
  const s = String(v).replace(/\s/g, "").replace(/,/g, ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function isDateLike(v) {
  if (v instanceof Date) return true;
  if (typeof v === "number") return false;
  if (typeof v !== "string") return false;
  if (DATE_RE.test(v.trim())) return true;
  const d = Date.parse(v);
  return !Number.isNaN(d);
}

function detectColumns(rows) {
  if (!rows.length) return { time: null, numeric: [] };
  const cols = Object.keys(rows[0]);
  const numeric = [];
  let time = null;

  for (const c of cols) {
    const sample = rows.slice(0, Math.min(rows.length, 30)).map((r) => r[c]);
    const numCount = sample.filter((v) => Number.isFinite(toNumber(v))).length;
    const dateCount = sample.filter(isDateLike).length;
    if (!time && dateCount >= sample.length * 0.6) time = c;
    if (numCount >= sample.length * 0.6) numeric.push(c);
  }
  // remove time col from numeric
  return { time, numeric: numeric.filter((c) => c !== time) };
}

function stats(values) {
  const v = values.filter((x) => Number.isFinite(x));
  if (!v.length) return null;
  const sum = v.reduce((a, b) => a + b, 0);
  const mean = sum / v.length;
  const min = Math.min(...v);
  const max = Math.max(...v);
  const sorted = [...v].sort((a, b) => a - b);
  const median =
    sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
  const variance =
    v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length;
  const std = Math.sqrt(variance);
  return {
    count: v.length,
    sum,
    mean,
    median,
    min,
    max,
    std,
  };
}

function trend(values) {
  const v = values.filter((x) => Number.isFinite(x));
  if (v.length < 2) return null;
  // simple linear regression on index
  const n = v.length;
  const xs = v.map((_, i) => i);
  const xMean = (n - 1) / 2;
  const yMean = v.reduce((a, b) => a + b, 0) / n;
  let num = 0,
    den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xMean) * (v[i] - yMean);
    den += (xs[i] - xMean) ** 2;
  }
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;
  const first = v[0];
  const last = v[n - 1];
  const changePct = first === 0 ? null : ((last - first) / Math.abs(first)) * 100;
  // 6-period naive forecast
  const forecast = Array.from({ length: 6 }, (_, k) => intercept + slope * (n + k));
  return { slope, intercept, first, last, changePct, forecast };
}

function parseBuffer(buf, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  if (ext === ".csv") {
    const text = buf.toString("utf8");
    const res = Papa.parse(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });
    if (res.errors?.length) {
      // Don't fail — just include first error message
    }
    return res.data;
  }
  if (ext === ".xlsx" || ext === ".xls") {
    const wb = XLSX.read(buf, { type: "buffer", cellDates: true });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(sheet, { defval: "", raw: true });
  }
  throw new Error("Qo'llab-quvvatlanmaydigan format");
}

// ---------- route ----------
app.post("/api/analyze", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Fayl yuklanmadi." });
    }
    const rows = parseBuffer(req.file.buffer, req.file.originalname);
    if (!rows.length) {
      return res.status(400).json({ error: "Fayl bo'sh yoki o'qib bo'lmadi." });
    }

    const columns = Object.keys(rows[0]);
    const { time, numeric } = detectColumns(rows);

    if (!numeric.length) {
      return res
        .status(400)
        .json({ error: "Sonli qiymat ustuni topilmadi." });
    }

    // Build per-column stats
    const analysis = {};
    for (const c of numeric) {
      const vals = rows.map((r) => toNumber(r[c]));
      analysis[c] = {
        stats: stats(vals),
        trend: trend(vals),
      };
    }

    // Series for chart: prefer first numeric column with time labels
    const primary = numeric[0];
    const labels = time
      ? rows.map((r) => String(r[time] ?? ""))
      : rows.map((_, i) => String(i + 1));
    const series = rows.map((r) => toNumber(r[primary]));

    // Preview (first 50 rows)
    const preview = rows.slice(0, 50);

    res.json({
      meta: {
        fileName: req.file.originalname,
        fileSize: req.file.size,
        rowCount: rows.length,
        columns,
        timeColumn: time,
        numericColumns: numeric,
      },
      analysis,
      chart: {
        column: primary,
        labels,
        values: series.map((v) => (Number.isFinite(v) ? v : null)),
      },
      preview,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Tahlil amalga oshmadi." });
  }
});

// Multer error handler (file size, etc.)
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "Fayl 10 MB dan oshmasligi kerak." });
    }
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: err.message || "Server xatosi." });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`IqtisodAI backend → http://localhost:${PORT}`);
});
