export interface Payslip {
  month: string; level: string | null; part_time_pct: number | null; qualification: string | null; contract_type: string | null; ends_on: string | null;
  base: number | null; contingency: number | null; hourly: number | null; monthly: number | null;
  days_paid: number | null; days_worked: number | null; hours_worked: number | null;
  vac_prev: number | null; vac_accrued: number | null; vac_used: number | null; vac_balance: number | null;
  rol_prev: number | null; rol_accrued: number | null; rol_used: number | null; rol_balance: number | null;
  exh_prev: number | null; exh_accrued: number | null; exh_used: number | null; exh_balance: number | null;
  gross: number | null; deductions: number | null; net: number | null; inps_taxable: number | null; contributions_total: number | null;
  taxable: number | null; irpef_gross: number | null; employee_deduction: number | null; irpef_net: number | null; ytd_taxable: number | null; tfr_base: number | null;
  warnings: string[];
  /** Anticipo ("acconto mensilità corrente") già incassato durante il mese e trattenuto dal netto in busta. */
  advance: number;
}
export interface LineItem { month: string; code: string; description: string; unit: string | null; year: number | null; quantity: number | null; base: number | null; deduction: number | null; earning: number | null; memo: number }
export interface Contribution { month: string; description: string; rate: number | null; taxable: number | null; amount: number | null }
export interface ChangeEvent { month: string; kind: 'field_changed' | 'item_added' | 'item_removed'; field: string; label: string; from: string | null; to: string | null }
export interface Meta { pdf: boolean; months: number; first: string | null; last: string | null; missing: string[]; anomalies: { month: string; warning: string }[] }
export interface Data { payslips: Payslip[]; items: LineItem[]; changes: ChangeEvent[]; contributions: Contribution[]; meta: Meta }
