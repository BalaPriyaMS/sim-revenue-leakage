import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IndianRupee, Smartphone, Users, TriangleAlert } from "lucide-react";
import { useGetSummary } from "../api/get-summary";
import { PerformanceIndicatorSkeleton } from "./loading-skeleton";
import { cnt, inr, inrShort } from "@/lib/utils";

const PerformanceIndicator = () => {
  const { data, isLoading } = useGetSummary();
  const kpis = [
    {
      label: "Total revenue leakage",
      value: inrShort(data?.totalAmt ?? 0),
      footnote: `${inr(data?.totalAmt ?? 0)} · full fleet`,
      hero: true,
      icon: IndianRupee,
    },
    {
      label: "Devices leaking",
      value: cnt(data?.devices ?? 0),
      footnote: "unbound dispatched devices",
      icon: Smartphone,
    },
    {
      label: "Clients impacted",
      value: cnt(data?.clients ?? 0),
      footnote: "clients in the source",
      icon: Users,
    },
    {
      label: "Largest bucket",
      value: inrShort(data?.largestBucket?.amount ?? 0),
      footnote: data?.largestBucket?.label ?? "",
      icon: TriangleAlert,
    },
  ];

  if (isLoading) {
    return <PerformanceIndicatorSkeleton />;
  }

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;

        return (
          <Card
            key={kpi.label}
            size="sm"
            className={
              kpi.hero ? "border-l-4 border-l-alert shadow-sm" : "shadow-sm"
            }
          >
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {kpi.label}
              </CardTitle>
              <span
                className={`flex size-8 items-center justify-center rounded-lg ${
                  kpi.hero
                    ? "bg-alert/10 text-alert"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <Icon className="size-4" />
              </span>
            </CardHeader>
            <CardContent>
              <p
                className={`font-mono text-3xl font-semibold tracking-tight ${
                  kpi.hero ? "text-alert" : "text-foreground"
                }`}
              >
                {kpi.value}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {kpi.footnote}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
};

export default PerformanceIndicator;
