type BindStatus =
  | "Never Bound"
  | "Currently Unbound"
  | "Never Bound - Bind Date<DC Date";

type DepthLevel = 1 | 2 | 3;

interface BindCell {
  devices: number;
  amount: number;
}

interface MatrixRow {
  label: string;
  by: Record<string, BindCell>;
  devices: number;
  amount: number;
  quarters?: MatrixRow[];
  months?: MatrixRow[];
}

interface LargestBucket {
  label: string;
  amount: number;
}

interface NamedBucket {
  name: string;
  amount: number;
  devices: number;
}

interface TopClient {
  name: string;
  amount: number;
  devices: number;
}

interface PhysSeries {
  name: string;
  amounts: number[];
  devices: number[];
}

interface PhysTrend {
  labels: string[];
  series: PhysSeries[];
}

interface StackSeries {
  name: string;
  amounts: number[];
}

interface DevCxStack {
  types: string[];
  series: StackSeries[];
}

interface Summary {
  totalAmt: number;
  devices: number;
  clients: number;
  dcMin: string | null;
  dcMax: string | null;
  largestBucket: LargestBucket;
  matrix: MatrixRow[];
  topClients: TopClient[];
  simStatus: NamedBucket[];
  purpose: NamedBucket[];
  physTrend: PhysTrend;
  devCx: DevCxStack;
}

interface DepthOption {
  level: DepthLevel;
  label: string;
}

interface PeriodToggle {
  open: boolean;
  onClick: () => void;
}

interface PeriodCellProps {
  label: string;
  indent?: string;
  muted?: boolean;
  bold?: boolean;
  hideCaret?: boolean;
  toggle?: PeriodToggle;
}

interface MatrixCellsProps {
  row: MatrixRow;
  grandAmount: number;
}

type TrendMetric = "amt" | "n";
type TrendGranularity = "y" | "q" | "m";

interface TrendOption<T> {
  value: T;
  label: string;
}

interface BindMixSlice {
  name: BindStatus;
  amount: number;
  devices: number;
}
