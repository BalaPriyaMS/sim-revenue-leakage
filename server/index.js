import fs from "node:fs";
import cors from "cors";
import express from "express";
import XLSX from "xlsx";

const app = express();
const PORT = 3001;
const EXCEL_PATH =
  process.env.EXCEL_PATH ||
  "/home/balapriya/Downloads/Revenue Source Data.xlsx";

app.use(cors());

let cache = { mtimeMs: 0, summary: null };

function computeSummary(rows) {
  const totalAmt = rows.reduce(
    (sum, row) => sum + Number(row["Sim Charges Incurred"] || 0),
    0
  );
  const clients = new Set(rows.map((row) => row.Client || "(Blank)"));
  const bindTotals = {};
  for (const row of rows) {
    const bind = row["Dev Bind Status"] || "(Blank)";
    bindTotals[bind] =
      (bindTotals[bind] || 0) + Number(row["Sim Charges Incurred"] || 0);
  }
  const largest = Object.entries(bindTotals).sort((a, b) => b[1] - a[1])[0];

  return {
    totalAmt,
    devices: rows.length,
    clients: clients.size,
    largestBucket: {
      label: largest?.[0] ?? "—",
      amount: largest?.[1] ?? 0,
    },
  };
}

function getSummary() {
  const mtimeMs = fs.statSync(EXCEL_PATH).mtimeMs;
  if (cache.summary && cache.mtimeMs === mtimeMs) {
    return cache.summary;
  }

  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet);
  cache = { mtimeMs, summary: computeSummary(rows) };
  return cache.summary;
}

app.get("/api/dashboard/summary", (_req, res) => {
  try {
    res.json(getSummary());
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to read Excel file" });
  }
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
