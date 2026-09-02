import * as echarts from "echarts";
import { useEffect, useRef } from "react";

import { Card } from "@/components/ui/card";
import { chartColor, cnt, inr, inrShort } from "@/lib/utils";

import { useGetSummary } from "../api/get-summary";

const LABEL_MAX = 26;

const shortName = (name: string) =>
  name.length > LABEL_MAX ? `${name.slice(0, LABEL_MAX - 1)}…` : name;

const SimStatusChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);

  useEffect(() => {
    if (!el.current || !data?.simStatus) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const rows = data.simStatus;

    chart.current.setOption(
      {
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          formatter: (params: unknown) => {
            const item = Array.isArray(params) ? params[0] : params;
            const point = item as { dataIndex: number };
            const row = rows[point.dataIndex];
            if (!row) return "";
            return `${row.name}<br/>${inr(row.amount)} · ${cnt(
              row.devices
            )} devices`;
          },
        },
        grid: {
          left: 8,
          right: 56,
          top: 8,
          bottom: 8,
          containLabel: true,
        },
        xAxis: {
          type: "value",
          axisLabel: {
            formatter: (value: number) => inrShort(value),
          },
        },
        yAxis: {
          type: "category",
          inverse: true,
          data: rows.map((row) => row.name),
          axisLabel: {
            fontSize: 11,
            formatter: shortName,
          },
        },
        series: [
          {
            type: "bar",
            data: rows.map((row, index) => ({
              value: row.amount,
              itemStyle: { color: chartColor(index, 2), borderRadius: 3 },
            })),
            barMaxWidth: 18,
            label: {
              show: true,
              position: "right",
              formatter: ({ value }: { value: number }) => inrShort(value),
              fontSize: 10,
              fontWeight: 600,
              color: "#16232d",
            },
          },
        ],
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
      <h2 className="font-semibold text-sm">Leakage by SIM Status</h2>
      <p className="mt-1 text-muted-foreground text-sm">
        Live SIMs on unbound devices
      </p>
      <div ref={el} className="mt-4 w-full h-[340px]" />
    </Card>
  );
};

export default SimStatusChart;
