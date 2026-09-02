import fs from "node:fs";
import cors from "cors";
import express from "express";
import Database from "better-sqlite3";
import XLSX from "xlsx";

const app = express();
const PORT = 3001;
const EXCEL_PATH =
  process.env.EXCEL_PATH ||
  "/home/balapriya/Downloads/Revenue Source Data.xlsx";
const DB_PATH = "data/leakage.db";

const BIND_ORDER = [
  "Never Bound",
  "Currently Unbound",
  "Never Bound - Bind Date<DC Date",
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function emptyBy() {
  return Object.fromEntries(
    BIND_ORDER.map((label) => [label, { devices: 0, amount: 0 }])
  );
}

function addBind(target, status, amount, devices) {
  const key = BIND_ORDER.includes(status) ? status : BIND_ORDER[0];
  target.by[key].amount += amount;
  target.by[key].devices += devices;
  target.amount += amount;
  target.devices += devices;
}

app.use(cors());
fs.mkdirSync("data", { recursive: true });

const db = new Database(DB_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS devices (
    client TEXT,
    bind_status TEXT,
    sim_charges REAL,
    dc_date TEXT
  );
`);

function pad2(n) {
  return String(n).padStart(2, "0");
}

function toIsoDate(value) {
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return `${parsed.y}-${pad2(parsed.m)}-${pad2(parsed.d)}`;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(value.getDate())}`;
  }
  if (value == null || value === "") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(parsed.getDate())}`;
}

const IMPORT_VERSION = "3";

function importExcelIfNeeded() {
  const mtimeMs = String(fs.statSync(EXCEL_PATH).mtimeMs);
  const stamp = `${IMPORT_VERSION}:${mtimeMs}`;
  const saved = db
    .prepare("SELECT value FROM meta WHERE key = 'excel_mtime'")
    .get();
  if (saved?.value === stamp) return;

  const workbook = XLSX.readFile(EXCEL_PATH);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet);

  const insert = db.prepare(`
    INSERT INTO devices (client, bind_status, sim_charges, dc_date)
    VALUES (?, ?, ?, ?)
  `);

  const load = db.transaction((list) => {
    db.exec("DELETE FROM devices");
    for (const row of list) {
      insert.run(
        row.Client || "(Blank)",
        row["Dev Bind Status"] || "(Blank)",
        Number(row["Sim Charges Incurred"] || 0),
        toIsoDate(row["DC Date"])
      );
    }
    db.prepare(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('excel_mtime', ?)"
    ).run(stamp);
  });

  load(rows);
  console.log(`Imported ${rows.length} rows into SQLite`);
}

function getSummary() {
  importExcelIfNeeded();

  const kpis = db
    .prepare(
      `
    SELECT
      SUM(sim_charges) AS totalAmt,
      COUNT(*) AS devices,
      COUNT(DISTINCT client) AS clients,
      MIN(dc_date) AS dcMin,
      MAX(dc_date) AS dcMax
    FROM devices
  `
    )
    .get();

  const largest = db
    .prepare(
      `
    SELECT bind_status AS label, SUM(sim_charges) AS amount
    FROM devices
    GROUP BY bind_status
    ORDER BY amount DESC
    LIMIT 1
  `
    )
    .get();

  const yearRows = db
    .prepare(
      `
    SELECT
      strftime('%Y', dc_date) AS year,
      'Q' || (((CAST(strftime('%m', dc_date) AS INTEGER) - 1) / 3) + 1) AS quarter,
       CAST(strftime('%m', dc_date) AS INTEGER) AS month,
       bind_status,
      SUM(sim_charges) AS amount,
      COUNT(*) AS devices
    FROM devices
    WHERE dc_date IS NOT NULL
    GROUP BY year, quarter, month, bind_status
    ORDER BY year, quarter, month
  `
    )
    .all();

  const years = {};
  for (const row of yearRows) {
    if (!years[row.year]) {
      years[row.year] = {
        label: row.year,
        by: emptyBy(),
        amount: 0,
        devices: 0,
        quarters: [],
      };
    }
    const year = years[row.year];
    addBind(year, row.bind_status, row.amount, row.devices);

    let quarter = year.quarters.find((q) => q.label === row.quarter);
    if (!quarter) {
      quarter = {
        label: row.quarter,
        by: emptyBy(),
        amount: 0,
        devices: 0,
        months: [],
      };
      year.quarters.push(quarter);
    }
    addBind(quarter, row.bind_status, row.amount, row.devices);

    const monthLabel = MONTHS[row.month - 1];
    let month = quarter.months.find((m) => m.label === monthLabel);
    if (!month) {
      month = {
        label: monthLabel,
        by: emptyBy(),
        amount: 0,
        devices: 0,
      };
      quarter.months.push(month);
    }
    addBind(month, row.bind_status, row.amount, row.devices);
  }
  return {
    totalAmt: kpis.totalAmt || 0,
    devices: kpis.devices || 0,
    clients: kpis.clients || 0,
    dcMin: kpis.dcMin || null,
    dcMax: kpis.dcMax || null,
    largestBucket: {
      label: largest?.label ?? "—",
      amount: largest?.amount ?? 0,
    },
    matrix: Object.values(years),
  };
}

app.get("/api/dashboard/summary", (_req, res) => {
  try {
    res.json(getSummary());
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load dashboard summary" });
  }
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
  try {
    getSummary();
    console.log("SQLite ready");
  } catch (error) {
    console.error("Preload failed", error);
  }
});
