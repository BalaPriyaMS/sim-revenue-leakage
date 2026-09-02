import * as echarts from "echarts";
import { useEffect, useRef } from "react";

import { Card } from "@/components/ui/card";
import { cnt, inr } from "@/lib/utils";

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

const buildMix = (matrix: MatrixRow[]): BindMixSlice[] =>
  BIND_ORDER.map((name) => {
    let amount = 0;
    let devices = 0;
    for (const year of matrix) {
      amount += year.by[name]?.amount ?? 0;
      devices += year.by[name]?.devices ?? 0;
    }
    return { name, amount, devices };
  });

const BindStatusChart = () => {
  const { data } = useGetSummary();
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.EChartsType | null>(null);

  useEffect(() => {
    if (!el.current || !data?.matrix) return;
    if (!chart.current) chart.current = echarts.init(el.current);

    const slices = buildMix(data.matrix);
    const total = slices.reduce((sum, slice) => sum + slice.amount, 0);

    chart.current.setOption(
      {
        tooltip: {
          trigger: "item",
          formatter: ({ name, value, dataIndex }: {
            name: string;
            value: number;
            dataIndex: number;
          }) => {
            const share = total ? (value / total) * 100 : 0;
            const devices = slices[dataIndex]?.devices ?? 0;
            return `${name}<br/>${inr(value)} (${share.toFixed(1)}%) · ${cnt(devices)} devices`;
          },
        },
        legend: {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
        },
        series: [
          {
            type: "pie",
            radius: ["58%", "78%"],
            avoidLabelOverlap: true,
            label: { show: false },
            data: slices.map((slice) => ({
              name: slice.name,
              value: slice.amount,
              itemStyle: { color: BIND_HEX[slice.name] },
            })),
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
    <Card className="rounded-sm p-5 shadow-sm">
      <h2 className="text-sm font-semibold">Leakage mix by bind status</h2>
      <p className="mt-1 text-sm text-muted-foreground">Share of SIM charges</p>
      <div ref={el} className="mt-4 h-72 w-full" />
    </Card>
  );
};

export default BindStatusChart;
