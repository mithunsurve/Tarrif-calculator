# SDG&E AL-TOU Tariff Calculator

A Next.js web application for calculating electricity costs using SDG&E AL-TOU tariff rates for Secondary Substation level.

## Features

- **Time-of-Use Rate Calculation**: Processes 15-minute energy usage data and applies appropriate rates based on time periods
- **Seasonal Rate Support**: Handles both summer (Jun 1 - Oct 31) and winter (Nov 1 - May 31) seasons
- **Comprehensive Cost Breakdown**: Calculates energy costs, demand charges, basic service fees, and franchise fees
- **CSV Data Import**: Upload energy usage data in CSV format
- **Sample Data Generation**: Generate realistic sample data for testing
- **Results Export**: Download calculation results as CSV file
- **Modern UI**: Beautiful, responsive interface built with Tailwind CSS

## Time Periods

### Weekdays
- **On-Peak**: 4:00 PM - 9:00 PM
- **Off-Peak**: 6:00 AM - 4:00 PM, 9:00 PM - 12:00 AM
- **Super Off-Peak**: 12:00 AM - 6:00 AM

### Weekends/Holidays
- **On-Peak**: 4:00 PM - 9:00 PM
- **Off-Peak**: 2:00 PM - 4:00 PM, 9:00 PM - 12:00 AM
- **Super Off-Peak**: 12:00 AM - 2:00 PM

## Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

1. **Select Season**: Choose between Summer or Winter
2. **Enter Peak Demand**: Input the monthly peak demand in kW
3. **Upload Energy Data**: Upload a CSV file with 15-minute energy usage data
   - Format: `timestamp,energy_kwh`
   - Example: `2024-06-01T00:00:00.000Z,2.5`
4. **Calculate**: Click "Calculate Tariff" to process the data
5. **View Results**: Review the cost breakdown and energy usage analysis
6. **Export**: Download results as CSV file

## CSV Format

The application expects energy usage data in CSV format with the following structure:

```csv
timestamp,energy_kwh
2024-06-01T00:00:00.000Z,2.5
2024-06-01T00:15:00.000Z,2.3
2024-06-01T00:30:00.000Z,2.1
...
```

## Tariff Details

This calculator uses SDG&E AL-TOU tariff rates for Secondary Substation level:

- **Energy Charges**: Vary by time period and season
- **Demand Charges**: Based on peak demand and seasonal rates
- **Basic Service Fees**: Monthly service charges
- **Franchise Fee**: 5.78% of total charges

## Technologies Used

- **Next.js 14**: React framework with App Router
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Beautiful icons
- **Date-fns**: Date manipulation utilities

## Project Structure

```
├── app/
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx            # Main calculator page
├── types/
│   └── tariff.ts           # TypeScript type definitions
├── utils/
│   └── tariffCalculator.ts # Tariff calculation logic
├── tarrif_data/
│   └── tarrif_rates.json  # SDG&E tariff rate data
└── package.json
```

## Development

- `npm run dev`: Start development server
- `npm run build`: Build for production
- `npm run start`: Start production server
- `npm run lint`: Run ESLint

## License

MIT License 