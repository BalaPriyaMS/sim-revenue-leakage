import * as echarts from "echarts";
import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { useGetSummary } from "../api/get-summary";

const BIND_COLORS: Record<string, string> = {
  "Never Bound": "#a8354a",
  "Currently Unbound": "#c2691a",
  "Never Bound - Bind Date<DC Date": "#3f6f97",
};

const TrendChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);

  useEffect(() => {
    if (!el.current || !data?.matrix) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const labels = data.matrix.flatMap((year) =>
      (year.quarters ?? []).map((q) => `${year.label} ${q.label}`)
    );

    chart.current.setOption({
      tooltip: { trigger: "axis" },
      legend: { top: 0 },
      grid: { left: 48, right: 16, top: 36, bottom: 32 },
      xAxis: { type: "category", data: labels },
      yAxis: { type: "value" },
      series: Object.keys(BIND_COLORS).map((status) => ({
        name: status,
        type: "bar",
        stack: "leakage",
        color: BIND_COLORS[status],
        data: data.matrix.flatMap((year) =>
          (year.quarters ?? []).map((q) => q.by[status]?.amount ?? 0)
        ),
      })),
    });

    const onResize = () => chart.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [data]);

  return (
    <Card className="p-4">
      <h2 className="text-sm font-semibold">Leakage trend by bind status</h2>
      <div ref={el} className="mt-4 h-72 w-full" />
    </Card>
  );
};

export default TrendChart;
