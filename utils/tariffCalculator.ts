import { TariffRates, EnergyUsageData, CalculationResult } from '../types/tariff';
import tariffData from '../tarrif_data/tarrif_rates.json';

export class TariffCalculator {
  private tariffRates: TariffRates;

  constructor() {
    this.tariffRates = tariffData as TariffRates;
  }

  private isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday = 0, Saturday = 6
  }

  private isHoliday(date: Date): boolean {
    // Simple holiday check - can be expanded
    const month = date.getMonth() + 1;
    const day = date.getDate();
    
    // Common US holidays (simplified)
    const holidays = [
      { month: 1, day: 1 },   // New Year's Day
      { month: 7, day: 4 },   // Independence Day
      { month: 12, day: 25 }, // Christmas
    ];
    
    return holidays.some(holiday => holiday.month === month && holiday.day === day);
  }

  private getTimePeriod(date: Date, season: 'summer' | 'winter'): 'on_peak' | 'off_peak' | 'super_off_peak' {
    const hour = date.getHours();
    const minute = date.getMinutes();
    const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    
    const isWeekendOrHoliday = this.isWeekend(date) || this.isHoliday(date);
    const periodType = isWeekendOrHoliday ? 'weekend_holiday' : 'weekday';
    const timePeriods = this.tariffRates.time_periods[periodType][season];

    // Check on-peak first
    const onPeakStart = timePeriods.on_peak[0];
    const onPeakEnd = timePeriods.on_peak[1];
    
    if (this.isTimeInRange(timeString, onPeakStart, onPeakEnd)) {
      return 'on_peak';
    }

    // Check off-peak periods
    for (const period of timePeriods.off_peak) {
      if (Array.isArray(period)) {
        if (this.isTimeInRange(timeString, period[0], period[1])) {
          // Check for exclusions in winter
          if (season === 'winter' && period.length > 2) {
            const thirdElement = period[2];
            if (typeof thirdElement === 'object' && thirdElement !== null && 'exclude' in thirdElement) {
              const exclusion = thirdElement as { exclude: { months: string[]; hours: string[] } };
              if (exclusion.exclude.months.includes(month) && 
                  this.isTimeInRange(timeString, exclusion.exclude.hours[0], exclusion.exclude.hours[1])) {
                return 'super_off_peak';
              }
            }
          }
          return 'off_peak';
        }
      }
    }

    // Check super off-peak periods
    for (const period of timePeriods.super_off_peak) {
      if (Array.isArray(period)) {
        if (this.isTimeInRange(timeString, period[0], period[1])) {
          return 'super_off_peak';
        }
      } else {
        // Handle conditional periods (like winter super off-peak)
        if (typeof period === 'object' && period !== null && 'only' in period) {
          const conditional = period as { only: { months: string[]; hours: string[] } };
          if (conditional.only.months.includes(month) && 
              this.isTimeInRange(timeString, conditional.only.hours[0], conditional.only.hours[1])) {
            return 'super_off_peak';
          }
        }
      }
    }

    return 'off_peak'; // Default fallback
  }

  private isTimeInRange(time: string, start: string, end: string): boolean {
    const timeMinutes = this.timeToMinutes(time);
    const startMinutes = this.timeToMinutes(start);
    const endMinutes = this.timeToMinutes(end);
    
    if (startMinutes <= endMinutes) {
      return timeMinutes >= startMinutes && timeMinutes < endMinutes;
    } else {
      // Handles overnight periods (e.g., 22:00 to 06:00)
      return timeMinutes >= startMinutes || timeMinutes < endMinutes;
    }
  }

  private timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  private getSeason(date: Date): 'summer' | 'winter' {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const dateString = `${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    
    const summerStart = this.tariffRates.seasons.summer.start;
    const summerEnd = this.tariffRates.seasons.summer.end;
    
    if (this.isDateInRange(dateString, summerStart, summerEnd)) {
      return 'summer';
    }
    return 'winter';
  }

  private isDateInRange(date: string, start: string, end: string): boolean {
    const dateParts = date.split('-').map(Number);
    const startParts = start.split('-').map(Number);
    const endParts = end.split('-').map(Number);
    
    const dateValue = dateParts[0] * 100 + dateParts[1];
    const startValue = startParts[0] * 100 + startParts[1];
    const endValue = endParts[0] * 100 + endParts[1];
    
    if (startValue <= endValue) {
      return dateValue >= startValue && dateValue <= endValue;
    } else {
      // Handles year boundary (e.g., 11-01 to 05-31)
      return dateValue >= startValue || dateValue <= endValue;
    }
  }

  public calculateTariff(
    energyData: EnergyUsageData[],
    peakDemandKw: number,
    season: 'summer' | 'winter' = 'summer'
  ): CalculationResult {
    let onPeakEnergy = 0;
    let offPeakEnergy = 0;
    let superOffPeakEnergy = 0;

    // Process each 15-minute interval
    for (const data of energyData) {
      const date = new Date(data.timestamp);
      const timePeriod = this.getTimePeriod(date, season);
      
      switch (timePeriod) {
        case 'on_peak':
          onPeakEnergy += data.energy_kwh;
          break;
        case 'off_peak':
          offPeakEnergy += data.energy_kwh;
          break;
        case 'super_off_peak':
          superOffPeakEnergy += data.energy_kwh;
          break;
      }
    }

    // Get rates for Secondary Substation level
    const energyRates = this.tariffRates.energy_charges_usd_kwh[season];
    const onPeakRate = energyRates.on_peak.Secondary_Substation;
    const offPeakRate = energyRates.off_peak.Secondary_Substation;
    const superOffPeakRate = energyRates.super_off_peak.Secondary_Substation;

    // Calculate energy costs
    const onPeakCost = onPeakEnergy * onPeakRate;
    const offPeakCost = offPeakEnergy * offPeakRate;
    const superOffPeakCost = superOffPeakEnergy * superOffPeakRate;
    const totalEnergyCost = onPeakCost + offPeakCost + superOffPeakCost;

    // Calculate demand charges
    const demandRates = this.tariffRates.demand_charges_usd_kw;
    const nonCoincidentRate = demandRates.non_coincident.Secondary_Substation;
    const maxOnPeakRate = season === 'summer' 
      ? demandRates.max_on_peak_summer.Secondary_Substation
      : demandRates.max_on_peak_winter.Secondary_Substation;
    
    const demandCharges = peakDemandKw * (nonCoincidentRate + maxOnPeakRate);

    // Basic service fees (assuming 0-500 kW range)
    const basicServiceFees = this.tariffRates.basic_service_fees_usd_month['0_500_kw'].Secondary_Substation as number;

    // Power factor charges (assuming 0.95 power factor)
    const powerFactorCharges = 0; // Simplified - would need power factor data

    // Franchise fee
    const franchiseFee = (totalEnergyCost + demandCharges + basicServiceFees) * 
      (this.tariffRates.franchise_fee_differential_pct / 100);

    const totalCost = totalEnergyCost + demandCharges + basicServiceFees + powerFactorCharges + franchiseFee;

    return {
      total_energy_cost: totalEnergyCost,
      demand_charges: demandCharges,
      basic_service_fees: basicServiceFees,
      power_factor_charges: powerFactorCharges,
      franchise_fee: franchiseFee,
      total_cost: totalCost,
      breakdown: {
        on_peak_energy: onPeakEnergy,
        off_peak_energy: offPeakEnergy,
        super_off_peak_energy: superOffPeakEnergy,
        on_peak_cost: onPeakCost,
        off_peak_cost: offPeakCost,
        super_off_peak_cost: superOffPeakCost,
      }
    };
  }
} 