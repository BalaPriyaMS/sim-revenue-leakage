import { Fragment, useState } from "react";
import { Card } from "@/components/ui/card";
import { cn, cnt, inrShort, triggerDownload } from "@/lib/utils";
import { useGetSummary } from "../api/get-summary";
import { LeakageMetricsSkeleton } from "./loading-skeleton";

const BIND_ORDER: BindStatus[] = [
  "Never Bound",
  "Currently Unbound",
  "Never Bound - Bind Date<DC Date",
];

const BIND_COLOR: Record<BindStatus, string> = {
  "Never Bound": "text-never",
  "Currently Unbound": "text-unbound",
  "Never Bound - Bind Date<DC Date": "text-backdate",
};

const DEPTH: DepthOption[] = [
  { level: 1, label: "Years" },
  { level: 2, label: "+ Quarters" },
  { level: 3, label: "+ Months" },
];

const CARET_CLASS =
  "inline-flex size-[15px] shrink-0 items-center justify-center rounded-[3px] border border-line-strong bg-white text-[10px] leading-none text-ink-2";

const emptyBy = (): Record<string, BindCell> =>
  Object.fromEntries(
    BIND_ORDER.map((status) => [status, { devices: 0, amount: 0 }])
  );

const buildGrand = (matrix: MatrixRow[]): MatrixRow => {
  const grand: MatrixRow = {
    label: "Grand total",
    by: emptyBy(),
    devices: 0,
    amount: 0,
  };

  for (const year of matrix) {
    grand.amount += year.amount;
    grand.devices += year.devices;
    for (const status of BIND_ORDER) {
      grand.by[status].amount += year.by[status]?.amount ?? 0;
      grand.by[status].devices += year.by[status]?.devices ?? 0;
    }
  }

  return grand;
};

const downloadCsv = (matrix: MatrixRow[], grand: MatrixRow) => {
  const bindCols = BIND_ORDER.flatMap((status) => [
    `${status} - No of Devices`,
    `${status} - Sim Charges Incurred`,
  ]);
  const head = [
    "DC Year",
    "DC Quarter",
    "DC Month",
    ...bindCols,
    "Total Devices",
    "Total Sim Charges Incurred",
  ];

  const line = (
    year: string,
    quarter: string,
    month: string,
    row: MatrixRow
  ) => {
    const bind = BIND_ORDER.flatMap((status) => [
      row.by[status]?.devices ?? 0,
      (row.by[status]?.amount ?? 0).toFixed(2),
    ]);
    return [year, quarter, month, ...bind, row.devices, row.amount.toFixed(2)]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(",");
  };

  const rows = [head.map((column) => `"${column}"`).join(",")];
  for (const year of matrix) {
    rows.push(line(year.label, "", "", year));
    for (const quarter of year.quarters ?? []) {
      rows.push(line(year.label, quarter.label, "", quarter));
      for (const month of quarter.months ?? []) {
        rows.push(line(year.label, quarter.label, month.label, month));
      }
    }
  }
  rows.push(line("Grand Total", "", "", grand));

  triggerDownload(
    "revenue_leakage_matrix.csv",
    rows.join("\n"),
    "text/csv;charset=utf-8;"
  );
};

const chipClass = (active: boolean) =>
  cn(
    "px-2.5 py-1 border rounded-sm text-xs",
    active
      ? "border-ink bg-ink text-white"
      : "border-line-strong text-txt-2 hover:bg-muted"
  );

const PeriodCell = ({
  label,
  indent = "",
  muted = false,
  bold = false,
  hideCaret = false,
  toggle,
}: PeriodCellProps) => (
  <td
    className={cn(
      "left-0 z-2 sticky bg-card px-2.5 py-1.75 border-line border-r border-b min-w-52.5 text-left",
      indent,
      muted ? "font-medium text-txt-2" : "font-semibold",
      bold && "font-bold"
    )}
  >
    <span className="inline-flex items-center gap-1.75">
      {toggle ? (
        <button type="button" className={CARET_CLASS} onClick={toggle.onClick}>
          {toggle.open ? "–" : "+"}
        </button>
      ) : (
        <span className={cn(CARET_CLASS, hideCaret && "invisible")}>·</span>
      )}
      {label}
    </span>
  </td>
);

const MatrixCells = ({ row, grandAmount }: MatrixCellsProps) => {
  const share = grandAmount ? (row.amount / grandAmount) * 100 : 0;

  return (
    <>
      {BIND_ORDER.map((status) => {
        const cell = row.by[status];
        return (
          <Fragment key={status}>
            <td className="px-2.5 py-1.75 border-[#eef2f5] border-b border-l font-mono text-txt-2 text-right whitespace-nowrap">
              {cnt(cell?.devices ?? 0)}
            </td>
            <td className="px-2.5 py-1.75 border-[#eef2f5] border-b font-mono text-right whitespace-nowrap">
              {inrShort(cell?.amount ?? 0)}
            </td>
          </Fragment>
        );
      })}
      <td className="px-2.5 py-1.75 border-[#eef2f5] border-b border-l font-mono text-txt-2 text-right whitespace-nowrap">
        {cnt(row.devices)}
      </td>
      <td className="px-2.5 py-1.75 border-[#eef2f5] border-b font-mono font-semibold text-right whitespace-nowrap">
        {inrShort(row.amount)}
      </td>
      <td className="px-2.5 py-1.75 pr-3 border-[#eef2f5] border-b w-24.5">
        <div className="bg-[#edf1f4] rounded w-full h-1.75 overflow-hidden">
          <div
            className="bg-alert rounded h-full"
            style={{ width: `${Math.min(share, 100)}%` }}
          />
        </div>
      </td>
    </>
  );
};

const LeakageMetrics = () => {
  const { data, isLoading } = useGetSummary();

  const [depth, setDepth] = useState<DepthLevel>(1);
  const [openYear, setOpenYear] = useState<string | null>(null);
  const [openQuarter, setOpenQuarter] = useState<string | null>(null);

  const matrix = data?.matrix ?? [];
  const grand = buildGrand(matrix);

  const handleDepthChange = (level: DepthLevel) => {
    setDepth(level);
    setOpenYear(null);
    setOpenQuarter(null);
  };

  const handleYearToggle = (year: string) => {
    setDepth(1);
    setOpenYear(openYear === year ? null : year);
    setOpenQuarter(null);
  };

  const handleQuarterToggle = (year: string, quarterKey: string) => {
    setDepth(2);
    setOpenYear(year);
    setOpenQuarter(openQuarter === quarterKey ? null : quarterKey);
  };

  const handleDownload = () => {
    downloadCsv(matrix, grand);
  };

  if (isLoading) return <LeakageMetricsSkeleton />;

  return (
    <Card className="shadow-sm p-5 rounded-sm">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <h2 className="font-semibold text-sm">
            Leakage matrix — DC date × Dev Bind Status
          </h2>
          <p className="mt-1 text-muted-foreground text-sm">
            Click + to drill Year → Quarter → Month
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {DEPTH.map(({ level, label }) => (
            <button
              key={level}
              type="button"
              className={chipClass(depth === level)}
              onClick={() => handleDepthChange(level)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className={chipClass(false)}
            onClick={handleDownload}
          >
            Download CSV
          </button>
        </div>
      </div>

      <div className="mt-4 border border-line rounded-lg h-105 overflow-auto">
        <table className="w-full min-h-full text-[12.5px] border-separate border-spacing-0">
          <thead className="top-0 z-10 sticky">
            <tr className="font-bold text-[10.5px] uppercase tracking-wide">
              <th
                rowSpan={2}
                className="left-0 z-4 sticky bg-[#f4f7f9] px-2.5 py-1.75 border-line border-r border-b min-w-52.5 text-txt-2 text-left align-middle"
              >
                DC Date
              </th>
              {BIND_ORDER.map((status) => (
                <th
                  key={status}
                  colSpan={2}
                  className={cn(
                    "bg-[#f4f7f9] px-2.5 py-1.75 border-line border-b border-l text-center",
                    BIND_COLOR[status]
                  )}
                >
                  {status}
                </th>
              ))}
              <th
                colSpan={3}
                className="bg-[#f4f7f9] px-2.5 py-1.75 border-line border-b border-l text-txt text-center"
              >
                Total
              </th>
            </tr>
            <tr className="font-bold text-[10.5px] text-txt-2 uppercase tracking-wide">
              {BIND_ORDER.map((status) => (
                <Fragment key={status}>
                  <th className="bg-[#f4f7f9] px-2.5 py-1.75 border-line-strong border-b text-right">
                    Devices
                  </th>
                  <th className="bg-[#f4f7f9] px-2.5 py-1.75 border-line-strong border-b text-right">
                    SIM charges
                  </th>
                </Fragment>
              ))}
              <th className="bg-[#f4f7f9] px-2.5 py-1.75 border-line-strong border-b text-right">
                Devices
              </th>
              <th className="bg-[#f4f7f9] px-2.5 py-1.75 border-line-strong border-b text-right">
                SIM charges
              </th>
              <th className="bg-[#f4f7f9] px-2.5 py-1.75 border-line-strong border-b w-24.5 text-right">
                Share
              </th>
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => {
              const yearOpen = depth >= 2 || openYear === row.label;

              return (
                <Fragment key={row.label}>
                  <tr>
                    <PeriodCell
                      label={row.label}
                      bold
                      toggle={{
                        open: yearOpen,
                        onClick: () => handleYearToggle(row.label),
                      }}
                    />
                    <MatrixCells row={row} grandAmount={grand.amount} />
                  </tr>
                  {yearOpen
                    ? (row.quarters ?? []).map((quarter) => {
                        const quarterKey = `${row.label}-${quarter.label}`;
                        const quarterOpen =
                          depth >= 3 || openQuarter === quarterKey;

                        return (
                          <Fragment key={quarter.label}>
                            <tr className="bg-[#fcfdfe]">
                              <PeriodCell
                                label={`${row.label} ${quarter.label}`}
                                indent="pl-[26px]"
                                muted
                                toggle={{
                                  open: quarterOpen,
                                  onClick: () =>
                                    handleQuarterToggle(row.label, quarterKey),
                                }}
                              />
                              <MatrixCells
                                row={quarter}
                                grandAmount={grand.amount}
                              />
                            </tr>
                            {quarterOpen
                              ? (quarter.months ?? []).map((month) => (
                                  <tr
                                    key={month.label}
                                    className="bg-[#fcfdfe]"
                                  >
                                    <PeriodCell
                                      label={`${month.label} ${row.label}`}
                                      indent="pl-[46px]"
                                      muted
                                      hideCaret
                                    />
                                    <MatrixCells
                                      row={month}
                                      grandAmount={grand.amount}
                                    />
                                  </tr>
                                ))
                              : null}
                          </Fragment>
                        );
                      })
                    : null}
                </Fragment>
              );
            })}
          </tbody>
          <tfoot className="bottom-0 z-20 sticky">
            <tr className="[&>td]:bg-ink [&>td]:py-2.5 [&>td]:border-b-0 [&>td]:font-bold [&>td]:text-white">
              <td className="left-0 z-30 sticky bg-ink px-2.5 py-2.5 border-ink border-r min-w-52.5 text-left">
                Grand total
              </td>
              <MatrixCells row={grand} grandAmount={grand.amount} />
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
};

export default LeakageMetrics;
