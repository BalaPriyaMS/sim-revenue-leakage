import Database from "better-sqlite3";
import cors from "cors";
import express from "express";
import fs from "node:fs";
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
`);

const DEVICES_DDL = `
  CREATE TABLE devices (
    client TEXT,
    bind_status TEXT,
    sim_charges REAL,
    dc_date TEXT,
    phys_status TEXT,
    sim_status TEXT,
    purpose TEXT,
    dev_type TEXT,
    cx_type TEXT
  );
`;

function ensureDevicesSchema() {
  const cols = new Set(
    db
      .prepare("PRAGMA table_info(devices)")
      .all()
      .map((col) => col.name)
  );
  const needed = [
    "client",
    "bind_status",
    "sim_charges",
    "dc_date",
    "phys_status",
    "sim_status",
    "purpose",
    "dev_type",
    "cx_type",
  ];
  if (needed.every((col) => cols.has(col))) return;
  db.exec("DROP TABLE IF EXISTS devices");
  db.exec(DEVICES_DDL);
}

ensureDevicesSchema();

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
    return `${value.getFullYear()}-${pad2(value.getMonth() + 1)}-${pad2(
      value.getDate()
    )}`;
  }
  if (value == null || value === "") return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return `${parsed.getFullYear()}-${pad2(parsed.getMonth() + 1)}-${pad2(
    parsed.getDate()
  )}`;
}

const IMPORT_VERSION = "4";

function cell(row, key) {
  const value = row[key];
  if (value == null || value === "") return "(Blank)";
  return String(value);
}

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
    INSERT INTO devices (
      client, bind_status, sim_charges, dc_date,
      phys_status, sim_status, purpose, dev_type, cx_type
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const load = db.transaction((list) => {
    db.exec("DELETE FROM devices");
    for (const row of list) {
      insert.run(
        cell(row, "Client"),
        cell(row, "Dev Bind Status"),
        Number(row["Sim Charges Incurred"] || 0),
        toIsoDate(row["DC Date"]),
        cell(row, "Device Physical Status"),
        cell(row, "Sim Status"),
        cell(row, "Purpose"),
        cell(row, "Dev Type"),
        cell(row, "CX Type")
      );
    }
    db.prepare(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('excel_mtime', ?)"
    ).run(stamp);
  });

  load(rows);
  console.log(`Imported ${rows.length} rows into SQLite`);
}

function topBuckets(column, limit) {
  return db
    .prepare(
      `
    SELECT ${column} AS name, SUM(sim_charges) AS amount, COUNT(*) AS devices
    FROM devices
    GROUP BY ${column}
    ORDER BY amount DESC
    LIMIT ?
  `
    )
    .all(limit);
}

function buildPhysTrend() {
  const rows = db
    .prepare(
      `
    SELECT
      strftime('%Y', dc_date) AS year,
      'Q' || (((CAST(strftime('%m', dc_date) AS INTEGER) - 1) / 3) + 1) AS quarter,
      phys_status AS name,
      SUM(sim_charges) AS amount,
      COUNT(*) AS devices
    FROM devices
    WHERE dc_date IS NOT NULL
    GROUP BY year, quarter, phys_status
    ORDER BY year, quarter
  `
    )
    .all();

  const labels = [];
  const labelIndex = new Map();
  const names = new Set();
  for (const row of rows) {
    const label = `${row.year} ${row.quarter}`;
    if (!labelIndex.has(label)) {
      labelIndex.set(label, labels.length);
      labels.push(label);
    }
    names.add(row.name);
  }

  const PHYS_ORDER = ["IC Inventory Stock", "Onfield"];
  const seriesNames = [...names].sort((a, b) => {
    const ia = PHYS_ORDER.indexOf(a);
    const ib = PHYS_ORDER.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    return a.localeCompare(b);
  });
  const series = seriesNames.map((name) => ({
    name,
    amounts: labels.map(() => 0),
    devices: labels.map(() => 0),
  }));
  const seriesIndex = Object.fromEntries(
    seriesNames.map((name, index) => [name, index])
  );

  for (const row of rows) {
    const li = labelIndex.get(`${row.year} ${row.quarter}`);
    const si = seriesIndex[row.name];
    if (si == null) continue;
    series[si].amounts[li] = row.amount;
    series[si].devices[li] = row.devices;
  }

  return {
    labels,
    series: series.filter((item) => item.amounts.some((value) => value > 0)),
  };
}

function buildDevCx() {
  const CX_ORDER = ["Battery", "Vehicle", "Vendor"];

  const types = db
    .prepare(
      `
    SELECT dev_type AS name
    FROM devices
    GROUP BY dev_type
    HAVING SUM(sim_charges) > 0
    ORDER BY SUM(sim_charges) DESC
    LIMIT 8
  `
    )
    .all()
    .map((row) => row.name);

  const cxs = db
    .prepare(
      `
    SELECT cx_type AS name
    FROM devices
    WHERE cx_type != 'NA'
    GROUP BY cx_type
    HAVING SUM(sim_charges) > 0
  `
    )
    .all()
    .map((row) => row.name)
    .sort((a, b) => {
      const ia = CX_ORDER.indexOf(a);
      const ib = CX_ORDER.indexOf(b);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return a.localeCompare(b);
    });

  const pairs = db
    .prepare(
      `
    SELECT dev_type AS devType, cx_type AS cxType, SUM(sim_charges) AS amount
    FROM devices
    GROUP BY dev_type, cx_type
  `
    )
    .all();

  const grid = new Map();
  for (const row of pairs) {
    grid.set(`${row.devType}|${row.cxType}`, row.amount);
  }

  return {
    types,
    series: cxs.map((cx) => ({
      name: cx,
      amounts: types.map((type) => grid.get(`${type}|${cx}`) || 0),
    })),
  };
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

  const topClients = db
    .prepare(
      `
    SELECT
      client AS name,
      SUM(sim_charges) AS amount,
      COUNT(*) AS devices
    FROM devices
    GROUP BY client
    ORDER BY amount DESC
    LIMIT 12
  `
    )
    .all();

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
    topClients,
    simStatus: topBuckets("sim_status", 10),
    purpose: topBuckets("purpose", 9),
    physTrend: buildPhysTrend(),
    devCx: buildDevCx(),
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
