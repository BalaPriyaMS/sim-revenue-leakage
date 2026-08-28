import { Card } from "@/components/ui/card";

const LeakageMetrics = () => {
  return (
    <Card className="min-h-72 p-4">
      <h2 className="text-sm font-semibold">Leakage matrix</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Year → Quarter → Month
      </p>
    </Card>
  );
};

export default LeakageMetrics;
