export interface TariffRates {
  schedule_id: string;
  effective_date: string;
  seasons: {
    summer: {
      start: string;
      end: string;
    };
    winter: {
      start: string;
      end: string;
    };
  };
  time_periods: {
    weekday: {
      summer: {
        on_peak: string[];
        off_peak: (string[] | { exclude: { months: string[]; hours: string[] } })[];
        super_off_peak: (string[] | { only: { months: string[]; hours: string[] } })[];
      };
      winter: {
        on_peak: string[];
        off_peak: (string[] | { exclude: { months: string[]; hours: string[] } })[];
        super_off_peak: (string[] | { only: { months: string[]; hours: string[] } })[];
      };
    };
    weekend_holiday: {
      summer: {
        on_peak: string[];
        off_peak: string[][];
        super_off_peak: string[][];
      };
      winter: {
        on_peak: string[];
        off_peak: string[][];
        super_off_peak: string[][];
      };
    };
  };
  basic_service_fees_usd_month: {
    [key: string]: {
      [key: string]: number | {
        [key: string]: number;
      };
    };
  };
  demand_charges_usd_kw: {
    [key: string]: {
      [key: string]: number;
    };
  };
  energy_charges_usd_kwh: {
    [key: string]: {
      [key: string]: {
        [key: string]: number;
      };
    };
  };
  power_factor_charge_usd_kvar: number;
  franchise_fee_differential_pct: number;
  metadata: {
    notes: string;
  };
}

export interface EnergyUsageData {
  timestamp: string;
  energy_kwh: number;
}

export interface CalculationResult {
  total_energy_cost: number;
  demand_charges: number;
  basic_service_fees: number;
  power_factor_charges: number;
  franchise_fee: number;
  total_cost: number;
  breakdown: {
    on_peak_energy: number;
    off_peak_energy: number;
    super_off_peak_energy: number;
    on_peak_cost: number;
    off_peak_cost: number;
    super_off_peak_cost: number;
  };
} 