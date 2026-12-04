export interface SaleRecord {
  id: number;
  customer: string;
  amount: number;
  /** When the sale happened, as an ISO date-time string. */
  at: string;
}
