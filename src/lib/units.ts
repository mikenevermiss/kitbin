export type Unit = { id: string; label: string; factor: number };

export type UnitCategory = {
  id: string;
  label: string;
  units: Unit[];
};

export const unitCategories: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'mm', label: 'Millimeters', factor: 0.001 },
      { id: 'cm', label: 'Centimeters', factor: 0.01 },
      { id: 'm', label: 'Meters', factor: 1 },
      { id: 'km', label: 'Kilometers', factor: 1000 },
      { id: 'in', label: 'Inches', factor: 0.0254 },
      { id: 'ft', label: 'Feet', factor: 0.3048 },
      { id: 'yd', label: 'Yards', factor: 0.9144 },
      { id: 'mi', label: 'Miles', factor: 1609.344 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    units: [
      { id: 'mg', label: 'Milligrams', factor: 0.001 },
      { id: 'g', label: 'Grams', factor: 1 },
      { id: 'kg', label: 'Kilograms', factor: 1000 },
      { id: 't', label: 'Metric tons', factor: 1_000_000 },
      { id: 'oz', label: 'Ounces', factor: 28.349523125 },
      { id: 'lb', label: 'Pounds', factor: 453.59237 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'C', label: 'Celsius', factor: 1 },
      { id: 'F', label: 'Fahrenheit', factor: 1 },
      { id: 'K', label: 'Kelvin', factor: 1 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      { id: 'B', label: 'Bytes', factor: 1 },
      { id: 'kB', label: 'Kilobytes (1000)', factor: 1000 },
      { id: 'MB', label: 'Megabytes (1000)', factor: 1_000_000 },
      { id: 'GB', label: 'Gigabytes (1000)', factor: 1_000_000_000 },
      { id: 'KiB', label: 'Kibibytes (1024)', factor: 1024 },
      { id: 'MiB', label: 'Mebibytes (1024)', factor: 1024 ** 2 },
      { id: 'GiB', label: 'Gibibytes (1024)', factor: 1024 ** 3 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      { id: 'mps', label: 'Meters per second', factor: 1 },
      { id: 'kmh', label: 'Kilometers per hour', factor: 1 / 3.6 },
      { id: 'mph', label: 'Miles per hour', factor: 0.44704 },
      { id: 'kn', label: 'Knots', factor: 0.514444 },
      { id: 'fps', label: 'Feet per second', factor: 0.3048 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      { id: 'mm2', label: 'Square millimeters', factor: 0.000001 },
      { id: 'cm2', label: 'Square centimeters', factor: 0.0001 },
      { id: 'm2', label: 'Square meters', factor: 1 },
      { id: 'ha', label: 'Hectares', factor: 10_000 },
      { id: 'km2', label: 'Square kilometers', factor: 1_000_000 },
      { id: 'in2', label: 'Square inches', factor: 0.00064516 },
      { id: 'ft2', label: 'Square feet', factor: 0.09290304 },
      { id: 'acre', label: 'Acres', factor: 4046.8564224 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      { id: 'ml', label: 'Milliliters', factor: 0.001 },
      { id: 'l', label: 'Liters', factor: 1 },
      { id: 'm3', label: 'Cubic meters', factor: 1000 },
      { id: 'tsp', label: 'Teaspoons (US)', factor: 0.00492892159375 },
      { id: 'tbsp', label: 'Tablespoons (US)', factor: 0.01478676478125 },
      { id: 'floz', label: 'Fluid ounces (US)', factor: 0.0295735295625 },
      { id: 'cup', label: 'Cups (US)', factor: 0.2365882365 },
      { id: 'pt', label: 'Pints (US)', factor: 0.473176473 },
      { id: 'gal', label: 'Gallons (US)', factor: 3.785411784 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      { id: 'ms', label: 'Milliseconds', factor: 0.001 },
      { id: 's', label: 'Seconds', factor: 1 },
      { id: 'min', label: 'Minutes', factor: 60 },
      { id: 'h', label: 'Hours', factor: 3600 },
      { id: 'day', label: 'Days', factor: 86400 },
      { id: 'week', label: 'Weeks', factor: 604800 },
    ],
  },
];

function toCelsius(value: number, unit: string) {
  if (unit === 'F') return ((value - 32) * 5) / 9;
  if (unit === 'K') return value - 273.15;
  return value;
}

function fromCelsius(value: number, unit: string) {
  if (unit === 'F') return (value * 9) / 5 + 32;
  if (unit === 'K') return value + 273.15;
  return value;
}

export function convertUnit(categoryId: string, from: string, to: string, value: number) {
  if (categoryId === 'temperature') return fromCelsius(toCelsius(value, from), to);
  const category = unitCategories.find((item) => item.id === categoryId);
  if (!category) throw new Error('Unknown unit category.');
  const source = category.units.find((unit) => unit.id === from);
  const target = category.units.find((unit) => unit.id === to);
  if (!source || !target) throw new Error('Unknown unit.');
  return (value * source.factor) / target.factor;
}
