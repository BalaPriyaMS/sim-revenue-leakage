import { cnt, fmtDcDate, inrShort } from "@/lib/utils";

import { useGetSummary } from "../api/get-summary";
import BindStatusChart from "./bind-status-chart";
import DetailTable from "./detail-table";
import DeviceCxChart from "./device-cx-chart";
import Filters from "./filters";
import LeakageMetrics from "./leakage-metrics";
import PerformanceIndicator from "./performance-indicator";
import PhysicalStatusChart from "./physical-status-chart";
import PurposeChart from "./purpose-chart";
import SimStatusChart from "./sim-status-chart";
import TopClientsChart from "./top-clients-chart";
import TrendChart from "./trend-chart";

const dcRange = (
  dcMin: string | null | undefined,
  dcMax: string | null | undefined
) => (dcMin && dcMax ? `${fmtDcDate(dcMin)} → ${fmtDcDate(dcMax)}` : "—");

const DashboardContainer = () => {
  const { data } = useGetSummary();

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto max-w-[1600px] space-y-4 px-6 py-5">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Fleet Telematics · SIM cost recovery
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              Revenue Leakage
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              DC dates {dcRange(data?.dcMin, data?.dcMax)}
              {data ? ` · ${cnt(data.devices)} source records` : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Total in view
            </p>
            <p className="font-mono text-2xl font-semibold text-alert">
              {data ? inrShort(data.totalAmt) : "—"}
            </p>
          </div>
        </header>
        <Filters />
        <PerformanceIndicator />
        <LeakageMetrics />
        <TrendChart />
        <section className="grid gap-4 lg:grid-cols-2">
          <PhysicalStatusChart />
          <BindStatusChart />
          <TopClientsChart />
          <SimStatusChart />
          <PurposeChart />
          <DeviceCxChart />
        </section>
        <DetailTable />
      </div>
    </div>
  );
};

export default DashboardContainer;
