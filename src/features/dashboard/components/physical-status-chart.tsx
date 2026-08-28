import { Card } from "@/components/ui/card";

const PhysicalStatusChart = () => {
  return (
    <Card className="min-h-72 p-4">
      <h2 className="text-sm font-semibold">Leakage and device trend</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Click a bar to filter every visual
      </p>
    </Card>
  );
};

export default PhysicalStatusChart;
