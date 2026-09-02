import * as echarts from "echarts";
import { useEffect, useRef } from "react";

import { Card } from "@/components/ui/card";
import { chartColor, inr, inrShort } from "@/lib/utils";

import { useGetSummary } from "../api/get-summary";

const DeviceCxChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);

  useEffect(() => {
    if (!el.current || !data?.devCx) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const stack = data.devCx;

    chart.current.setOption(
      {
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (params: unknown) => {
            const items = Array.isArray(params) ? params : [params];
            const rows = items as {
              axisValue?: string;
              seriesName: string;
              value: number;
            }[];
            const head = rows[0]?.axisValue ?? "";
            const lines = rows
              .filter((row) => row.value)
              .map((row) => `${row.seriesName}: ${inr(row.value)}`);
            return [head, ...lines].join("<br/>");
          },
        },
        legend: {
          top: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
        },
        grid: { left: 8, right: 8, top: 40, bottom: 8, containLabel: true },
        xAxis: {
          type: "category",
          data: stack.types,
        },
        yAxis: {
          type: "value",
          axisLabel: {
            formatter: (value: number) => inrShort(value),
          },
        },
        series: stack.series.map((item, index) => ({
          name: item.name,
          type: "bar" as const,
          stack: "cx",
          data: item.amounts,
          barMaxWidth: 36,
          itemStyle: { color: chartColor(index, 4), borderRadius: 2 },
        })),
      },
      { notMerge: true }
    );

    const onResize = () => chart.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [data]);

  useEffect(() => {
    return () => {
      chart.current?.dispose();
      chart.current = null;
    };
  }, []);

  return (
    <Card className="shadow-sm p-5 rounded-sm">
      <h2 className="font-semibold text-sm">Dev Type × CX Type</h2>
      <p className="mt-1 text-muted-foreground text-sm">
        SIM charges, stacked by CX type
      </p>
      <div ref={el} className="mt-4 w-full h-72" />
    </Card>
  );
};

export default DeviceCxChart;
