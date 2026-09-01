import * as echarts from "echarts";
import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";
import { cn, cnt, inrShort } from "@/lib/utils";

import { useGetSummary } from "../api/get-summary";

const BIND_ORDER: BindStatus[] = [
  "Never Bound",
  "Currently Unbound",
  "Never Bound - Bind Date<DC Date",
];

const BIND_HEX: Record<BindStatus, string> = {
  "Never Bound": "#a8354a",
  "Currently Unbound": "#c2691a",
  "Never Bound - Bind Date<DC Date": "#3f6f97",
};

const METRIC_OPTIONS: TrendOption<TrendMetric>[] = [
  { value: "amt", label: "SIM charges" },
  { value: "n", label: "No. of devices" },
];

const GRAN_OPTIONS: TrendOption<TrendGranularity>[] = [
  { value: "y", label: "Year" },
  { value: "q", label: "Quarter" },
  { value: "m", label: "Month" },
];

const chipClass = (active: boolean) =>
  cn(
    "px-2.5 py-1 border rounded-sm text-xs",
    active
      ? "border-ink bg-ink text-white"
      : "border-line-strong text-txt-2 hover:bg-muted"
  );

const metricValue = (
  row: MatrixRow,
  status: BindStatus,
  metric: TrendMetric
) => {
  const cell = row.by[status];
  return metric === "amt" ? cell?.amount ?? 0 : cell?.devices ?? 0;
};

const buildTrend = (
  matrix: MatrixRow[],
  gran: TrendGranularity,
  metric: TrendMetric
) => {
  const points: { label: string; row: MatrixRow }[] = [];

  for (const year of matrix) {
    if (gran === "y") {
      points.push({ label: year.label, row: year });
      continue;
    }
    for (const quarter of year.quarters ?? []) {
      if (gran === "q") {
        points.push({
          label: `${year.label} ${quarter.label}`,
          row: quarter,
        });
        continue;
      }
      for (const month of quarter.months ?? []) {
        points.push({
          label: `${month.label} ${year.label}`,
          row: month,
        });
      }
    }
  }

  const series = BIND_ORDER.map((status) => ({
    name: status,
    data: points.map((point) => metricValue(point.row, status, metric)),
  }));

  const periodTotals = points.map((_, index) =>
    series.reduce((sum, item) => sum + item.data[index], 0)
  );
  const cumulative = periodTotals.reduce<number[]>((acc, value) => {
    acc.push((acc[acc.length - 1] ?? 0) + value);
    return acc;
  }, []);

  return {
    labels: points.map((point) => point.label),
    series,
    cumulative,
  };
};

const formatAxis = (value: number, metric: TrendMetric) =>
  metric === "amt" ? inrShort(value) : cnt(value);

const TrendChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);

  const [metric, setMetric] = useState<TrendMetric>("amt");
  const [granularity, setGranularity] = useState<TrendGranularity>("q");

  useEffect(() => {
    if (!el.current || !data?.matrix) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const trend = buildTrend(data.matrix, granularity, metric);

    chart.current.setOption(
      {
        tooltip: {
          trigger: "axis",
          valueFormatter: (value: unknown) =>
            formatAxis(Number(value ?? 0), metric),
        },
        legend: { top: 0 },
        grid: { left: 56, right: 56, top: 40, bottom: 48 },
        xAxis: {
          type: "category",
          data: trend.labels,
          axisLabel: {
            rotate: granularity === "m" ? 45 : 0,
          },
        },
        yAxis: [
          {
            type: "value",
            axisLabel: {
              formatter: (value: number) => formatAxis(value, metric),
            },
          },
          {
            type: "value",
            axisLabel: {
              color: "#94a3ae",
              formatter: (value: number) => formatAxis(value, metric),
            },
            splitLine: { show: false },
          },
        ],
        series: [
          ...trend.series.map((item) => ({
            name: item.name,
            type: "bar" as const,
            stack: "leakage",
            color: BIND_HEX[item.name as BindStatus],
            data: item.data,
          })),
          {
            name: "Cumulative",
            type: "line" as const,
            yAxisIndex: 1,
            data: trend.cumulative,
            color: "#0d1b26",
            symbol: "none",
            lineStyle: { width: 1.6, type: "dashed" },
            smooth: 0.25,
          },
        ],
      },
      { notMerge: true }
    );

    const onResize = () => chart.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [data, metric, granularity]);

  useEffect(() => {
    return () => {
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);

  return (
    <Card className="shadow-sm p-5 rounded-sm">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <h2 className="font-semibold text-sm">
            Leakage and device trend by bind status
          </h2>
          <p className="mt-1 text-muted-foreground text-sm">
            Stacked bars by period · dashed line is cumulative
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {METRIC_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={chipClass(metric === value)}
                onClick={() => setMetric(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {GRAN_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={chipClass(granularity === value)}
                onClick={() => setGranularity(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div ref={el} className="mt-4 w-full h-80" />
    </Card>
  );
};

export default TrendChart;
