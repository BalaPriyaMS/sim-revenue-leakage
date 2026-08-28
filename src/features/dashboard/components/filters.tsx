import { useState } from "react";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const filters = [
  {
    label: "Dev Type",
    options: ["Never Created in AMS", "ble-tag", "erm_evcan", "laf"],
  },
  {
    label: "SIM Status",
    options: [
      "ACTIVATED ON TEST MODE",
      "ACTIVE",
      "AVAILABLE",
      "NO SIM",
      "NOT AVAILABLE",
      "SAFE CUSTODY",
      "SUSPEND",
      "TEMP DISCONNECT",
    ],
  },
  {
    label: "Client",
    options: ["(Blank)", "ALT NRG Private Limited", "Bajaj Auto Limited"],
  },
  {
    label: "Device Physical Status",
    options: ["(Blank)", "IC Inventory Stock", "Onfield"],
  },
  {
    label: "CX Type",
    options: ["(Blank)", "Battery", "Vehicle", "Vendor"],
  },
  {
    label: "Purpose",
    options: [
      "Demo",
      "New Fitment",
      "Opex Model",
      "Replacement",
      "Sample",
      "Service or Repaire",
      "Sold",
      "Spare",
      "Testing",
    ],
  },
  {
    label: "Dev Bind Status",
    options: [
      "Currently Unbound",
      "Never Bound",
      "Never Bound - Bind Date<DC Date",
    ],
  },
];

const Filters = () => {
  const [values, setValues] = useState<Record<string, string>>({});

  return (
    <Card size="sm" className="rounded-[10px] p-3.5 shadow-none">
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-[11px] font-bold tracking-[0.12em] text-txt-2 uppercase">
          Filters
        </p>
        <button
          type="button"
          className="rounded-md border border-line-strong px-3 py-1.5 text-[11.5px] font-semibold tracking-wide text-txt-2 uppercase hover:bg-ink hover:text-white"
          onClick={() => setValues({})}
        >
          Clear all
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2.5">
        {filters.map((filter) => (
          <div key={filter.label} className="flex min-w-0 flex-col">
            <span className="mb-1 truncate text-[10.5px] font-semibold tracking-wide text-txt-2 uppercase">
              {filter.label}
            </span>
            <Select
              value={values[filter.label] ?? "all"}
              onValueChange={(value) =>
                setValues((prev) => ({
                  ...prev,
                  [filter.label]: String(value),
                }))
              }
            >
              <SelectTrigger
                size="sm"
                className="h-[34px] w-full rounded-md border-line-strong bg-[#f7f9fb] hover:bg-white"
              >
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {filter.options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default Filters;
