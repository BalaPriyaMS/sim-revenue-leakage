interface Summary {
  totalAmt: number;
  devices: number;
  clients: number;
  largestBucket: {
    label: string;
    amount: number;
  };
}
