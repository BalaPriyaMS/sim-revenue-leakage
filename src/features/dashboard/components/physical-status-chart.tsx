import * as echarts from "echarts";
import { useEffect, useRef, useState } from "react";

import { Card } from "@/components/ui/card";
import { chartColor, cn, cnt, inr, inrShort } from "@/lib/utils";

import { useGetSummary } from "../api/get-summary";

const METRIC_OPTIONS: TrendOption<TrendMetric>[] = [
  { value: "amt", label: "SIM charges" },
  { value: "n", label: "Devices" },
];

const chipClass = (active: boolean) =>
  cn(
    "px-2.5 py-1 border rounded-sm text-xs",
    active
      ? "border-ink bg-ink text-white"
      : "border-line-strong text-txt-2 hover:bg-muted"
  );

const formatAxis = (value: number, metric: TrendMetric) =>
  metric === "amt" ? inrShort(value) : cnt(value);

const formatTip = (value: number, metric: TrendMetric) =>
  metric === "amt" ? inr(value) : cnt(value);

const PhysicalStatusChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);
  const [metric, setMetric] = useState<TrendMetric>("amt");

  useEffect(() => {
    if (!el.current || !data?.physTrend) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const trend = data.physTrend;

    chart.current.setOption(
      {
        tooltip: {
          trigger: "axis",
          formatter: (params: unknown) => {
            const items = Array.isArray(params) ? params : [params];
            const rows = items as {
              axisValue?: string;
              seriesName: string;
              value: number;
            }[];
            if (!rows.length) return "";
            const head = rows[0].axisValue ?? "";
            const lines = rows.map(
              (row) => `${row.seriesName}: ${formatTip(row.value, metric)}`
            );
            return [head, ...lines].join("<br/>");
          },
        },
        legend: {
          top: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
        },
        grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
        xAxis: {
          type: "category",
          data: trend.labels,
          boundaryGap: false,
        },
        yAxis: {
          type: "value",
          axisLabel: {
            formatter: (value: number) => formatAxis(value, metric),
          },
        },
        series: trend.series.map((item, index) => {
          const color = chartColor(index, 4);
          return {
            name: item.name,
            type: "line" as const,
            data: metric === "amt" ? item.amounts : item.devices,
            smooth: 0.3,
            symbol: "circle",
            symbolSize: 6,
            z: trend.series.length - index,
            lineStyle: { width: 2, color },
            itemStyle: { color },
            areaStyle: { color: `${color}22` },
          };
        }),
      },
      { notMerge: true }
    );

    const onResize = () => chart.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [data, metric]);

  useEffect(() => {
    return () => {
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);

  return (
    <Card className="shadow-sm p-5 rounded-sm">
      <div className="flex flex-wrap justify-between items-start gap-3">
        <h2 className="font-semibold text-sm">Device Physical Status trend</h2>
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
      </div>
      <div ref={el} className="mt-4 w-full h-72" />
    </Card>
  );
};

export default PhysicalStatusChart;
