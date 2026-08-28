import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IndianRupee, Smartphone, Users, TriangleAlert } from "lucide-react";

const kpis = [
  {
    label: "Total revenue leakage",
    value: "₹92.20 L",
    footnote: "₹92,20,184 · full fleet",
    hero: true,
    icon: IndianRupee,
  },
  {
    label: "Devices leaking",
    value: "1,36,495",
    footnote: "unbound dispatched devices",
    icon: Smartphone,
  },
  {
    label: "Clients impacted",
    value: "375",
    footnote: "clients in the source",
    icon: Users,
  },
  {
    label: "Largest bucket",
    value: "₹54.06 L",
    footnote: "Never Bound",
    icon: TriangleAlert,
  },
];

const PerformanceIndicator = () => {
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
