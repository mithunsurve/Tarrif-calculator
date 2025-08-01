'use client';

import { useState, useEffect } from 'react';
import { TariffCalculator } from '../utils/tariffCalculator';
import { EnergyUsageData, CalculationResult } from '../types/tariff';
import { Calculator, Upload, Download, TrendingUp, DollarSign, Zap, FileText } from 'lucide-react';

export default function TariffCalculatorPage() {
  const [energyData, setEnergyData] = useState<EnergyUsageData[]>([]);
  const [peakDemandKw, setPeakDemandKw] = useState<number>(0);
  const [season, setSeason] = useState<'summer' | 'winter'>('summer');
  const [calculationResult, setCalculationResult] = useState<CalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isLoadingDefaultData, setIsLoadingDefaultData] = useState(true);

  // Load default usage data on component mount
  useEffect(() => {
    loadDefaultUsageData();
  }, []);

  const loadDefaultUsageData = async () => {
    try {
      const response = await fetch('/data/usage_data.csv');
      const csvText = await response.text();
      const data = parseUsageData(csvText);
      setEnergyData(data);
      
      // Calculate peak demand from the data
      const maxUsage = Math.max(...data.map(d => d.energy_kwh));
      setPeakDemandKw(Math.ceil(maxUsage * 1.2)); // Add 20% buffer for peak demand
    } catch (error) {
      console.error('Error loading default data:', error);
      setIsLoadingDefaultData(false);
    } finally {
      setIsLoadingDefaultData(false);
    }
  };

  const parseUsageData = (csvText: string): EnergyUsageData[] => {
    const lines = csvText.split('\n');
    const data: EnergyUsageData[] = [];

    for (let i = 1; i < lines.length; i++) { // Skip header
      const line = lines[i].trim();
      if (!line) continue;

      const [timestamp, usageStr] = line.split(',');
      const usage = parseFloat(usageStr);
      
      if (!isNaN(usage)) {
        // Convert timestamp to ISO format
        const date = new Date(timestamp.trim());
        const isoString = date.toISOString();
        
        data.push({
          timestamp: isoString,
          energy_kwh: usage
        });
      }
    }

    return data;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csvData = e.target?.result as string;
        const data = parseUsageData(csvData);
        setEnergyData(data);
        
        // Calculate peak demand from the data
        const maxUsage = Math.max(...data.map(d => d.energy_kwh));
        setPeakDemandKw(Math.ceil(maxUsage * 1.2)); // Add 20% buffer for peak demand
      } catch (error) {
        console.error('Error parsing CSV:', error);
        alert('Error parsing CSV file. Please ensure it has the correct format.');
      }
    };
    reader.readAsText(file);
  };

  const generateSampleData = () => {
    const sampleData: EnergyUsageData[] = [];
    const startDate = new Date('2024-06-01T00:00:00');
    
    for (let i = 0; i < 30 * 24 * 4; i++) { // 30 days * 24 hours * 4 (15-min intervals)
      const timestamp = new Date(startDate.getTime() + i * 15 * 60 * 1000);
      const hour = timestamp.getHours();
      
      // Generate realistic usage patterns
      let energy = 0;
      if (hour >= 6 && hour <= 18) {
        energy = 20 + Math.random() * 10; // Higher usage during day
      } else if (hour >= 19 && hour <= 22) {
        energy = 25 + Math.random() * 15; // Peak evening usage
      } else {
        energy = 15 + Math.random() * 8; // Lower usage at night
      }
      
      sampleData.push({
        timestamp: timestamp.toISOString(),
        energy_kwh: energy
      });
    }
    
    setEnergyData(sampleData);
    
    // Calculate peak demand from the data
    const maxUsage = Math.max(...sampleData.map(d => d.energy_kwh));
    setPeakDemandKw(Math.ceil(maxUsage * 1.2));
  };

  const calculateTariff = () => {
    if (energyData.length === 0) {
      alert('Please upload energy usage data first.');
      return;
    }

    if (peakDemandKw <= 0) {
      alert('Please enter a valid peak demand value.');
      return;
    }

    setIsCalculating(true);
    
    try {
      const calculator = new TariffCalculator();
      const result = calculator.calculateTariff(energyData, peakDemandKw, season);
      setCalculationResult(result);
    } catch (error) {
      console.error('Calculation error:', error);
      alert('Error calculating tariff. Please check your data.');
    } finally {
      setIsCalculating(false);
    }
  };

  const downloadResults = () => {
    if (!calculationResult) return;

    const csvContent = `Component,Cost (USD)
Total Energy Cost,${calculationResult.total_energy_cost.toFixed(2)}
Demand Charges,${calculationResult.demand_charges.toFixed(2)}
Basic Service Fees,${calculationResult.basic_service_fees.toFixed(2)}
Power Factor Charges,${calculationResult.power_factor_charges.toFixed(2)}
Franchise Fee,${calculationResult.franchise_fee.toFixed(2)}
Total Cost,${calculationResult.total_cost.toFixed(2)}

Energy Breakdown:
On-Peak Energy (kWh),${calculationResult.breakdown.on_peak_energy.toFixed(2)}
Off-Peak Energy (kWh),${calculationResult.breakdown.off_peak_energy.toFixed(2)}
Super Off-Peak Energy (kWh),${calculationResult.breakdown.super_off_peak_energy.toFixed(2)}
On-Peak Cost (USD),${calculationResult.breakdown.on_peak_cost.toFixed(2)}
Off-Peak Cost (USD),${calculationResult.breakdown.off_peak_cost.toFixed(2)}
Super Off-Peak Cost (USD),${calculationResult.breakdown.super_off_peak_cost.toFixed(2)}`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tariff_calculation_results.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            SDG&E AL-TOU Tariff Calculator
          </h1>
          <p className="text-lg text-gray-600">
            Calculate electricity costs using SDG&E AL-TOU tariff rates for Secondary Substation level
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6 flex items-center">
              <Calculator className="mr-2 h-6 w-6 text-blue-600" />
              Input Parameters
            </h2>

            {/* Data Status */}
            {isLoadingDefaultData ? (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  <span className="text-blue-600">Loading default usage data...</span>
                </div>
              </div>
            ) : energyData.length > 0 ? (
              <div className="mb-6 p-4 bg-green-50 rounded-lg">
                <div className="flex items-center">
                  <FileText className="mr-2 h-4 w-4 text-green-600" />
                  <span className="text-green-600">✓ Loaded {energyData.length} data points from usage_data.csv</span>
                </div>
              </div>
            ) : null}

            {/* Season Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Season
              </label>
              <div className="flex space-x-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="season"
                    value="summer"
                    checked={season === 'summer'}
                    onChange={(e) => setSeason(e.target.value as 'summer' | 'winter')}
                    className="mr-2"
                  />
                  Summer (Jun 1 - Oct 31)
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="season"
                    value="winter"
                    checked={season === 'winter'}
                    onChange={(e) => setSeason(e.target.value as 'summer' | 'winter')}
                    className="mr-2"
                  />
                  Winter (Nov 1 - May 31)
                </label>
              </div>
            </div>

            {/* Peak Demand Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Monthly Peak Demand (kW)
              </label>
              <input
                type="number"
                value={peakDemandKw}
                onChange={(e) => setPeakDemandKw(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter peak demand in kW"
                min="0"
                step="0.1"
              />
              <p className="text-sm text-gray-500 mt-1">
                Auto-calculated from data with 20% buffer
              </p>
            </div>

            {/* Energy Data Upload */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Energy Usage Data (CSV)
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
                <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer text-blue-600 hover:text-blue-800">
                  Choose CSV file
                </label>
                <p className="text-sm text-gray-500 mt-1">
                  Format: Timestamp, Total Electric Usage (C)
                </p>
              </div>
              {energyData.length > 0 && (
                <p className="text-sm text-green-600 mt-2">
                  ✓ Loaded {energyData.length} data points
                </p>
              )}
            </div>

            {/* Sample Data Button */}
            <div className="mb-6">
              <button
                onClick={generateSampleData}
                className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors"
              >
                Generate Sample Data
              </button>
            </div>

            {/* Calculate Button */}
            <button
              onClick={calculateTariff}
              disabled={isCalculating || energyData.length === 0 || peakDemandKw <= 0}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            >
              {isCalculating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Calculating...
                </>
              ) : (
                <>
                  <Calculator className="mr-2 h-4 w-4" />
                  Calculate Tariff
                </>
              )}
            </button>
          </div>

          {/* Results Section */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6 flex items-center">
              <TrendingUp className="mr-2 h-6 w-6 text-green-600" />
              Calculation Results
            </h2>

            {calculationResult ? (
              <div className="space-y-4">
                {/* Total Cost */}
                <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-4 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-semibold">Total Monthly Cost</span>
                    <span className="text-2xl font-bold">
                      ${calculationResult.total_cost.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="flex items-center">
                      <Zap className="mr-2 h-4 w-4 text-yellow-500" />
                      Energy Cost
                    </span>
                    <span className="font-semibold">${calculationResult.total_energy_cost.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="flex items-center">
                      <TrendingUp className="mr-2 h-4 w-4 text-red-500" />
                      Demand Charges
                    </span>
                    <span className="font-semibold">${calculationResult.demand_charges.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="flex items-center">
                      <DollarSign className="mr-2 h-4 w-4 text-blue-500" />
                      Basic Service Fees
                    </span>
                    <span className="font-semibold">${calculationResult.basic_service_fees.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="flex items-center">
                      <Calculator className="mr-2 h-4 w-4 text-purple-500" />
                      Power Factor Charges
                    </span>
                    <span className="font-semibold">${calculationResult.power_factor_charges.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                    <span className="flex items-center">
                      <DollarSign className="mr-2 h-4 w-4 text-green-500" />
                      Franchise Fee
                    </span>
                    <span className="font-semibold">${calculationResult.franchise_fee.toFixed(2)}</span>
                  </div>
                </div>

                {/* Energy Breakdown */}
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Energy Usage Breakdown</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>On-Peak Energy:</span>
                      <span>{calculationResult.breakdown.on_peak_energy.toFixed(2)} kWh</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Off-Peak Energy:</span>
                      <span>{calculationResult.breakdown.off_peak_energy.toFixed(2)} kWh</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Super Off-Peak Energy:</span>
                      <span>{calculationResult.breakdown.super_off_peak_energy.toFixed(2)} kWh</span>
                    </div>
                  </div>
                </div>

                {/* Download Results */}
                <button
                  onClick={downloadResults}
                  className="w-full bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center justify-center mt-4"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Results (CSV)
                </button>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <Calculator className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                <p>Enter your data and click "Calculate Tariff" to see results</p>
              </div>
            )}
          </div>
        </div>

        {/* Information Section */}
        <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">About SDG&E AL-TOU Tariff</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Time Periods</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>On-Peak:</strong> 4:00 PM - 9:00 PM (Weekdays)</li>
                <li>• <strong>Off-Peak:</strong> 6:00 AM - 4:00 PM, 9:00 PM - 12:00 AM</li>
                <li>• <strong>Super Off-Peak:</strong> 12:00 AM - 6:00 AM</li>
                <li>• <strong>Weekends/Holidays:</strong> Different schedules apply</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">Seasons</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <strong>Summer:</strong> June 1 - October 31</li>
                <li>• <strong>Winter:</strong> November 1 - May 31</li>
              </ul>
              <h4 className="font-semibold text-gray-800 mb-2 mt-4">Service Level</h4>
              <p className="text-sm text-gray-600">Secondary Substation level rates applied</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 