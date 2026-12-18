import { normalizeNumber } from './calculatorEngine';

export type UnitCategoryId =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'data'
  | 'time'
  | 'area';

export interface UnitOption {
  id: string;
  symbol: string;
  name: string;
  /** Factor to convert 1 unit into category base unit (unused for temperature) */
  toBase: number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  defaultFrom: string;
  defaultTo: string;
  units: UnitOption[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    defaultFrom: 'm',
    defaultTo: 'ft',
    units: [
      { id: 'mm', symbol: 'mm', name: 'Millimeters', toBase: 0.001 },
      { id: 'cm', symbol: 'cm', name: 'Centimeters', toBase: 0.01 },
      { id: 'm', symbol: 'm', name: 'Meters', toBase: 1 },
      { id: 'km', symbol: 'km', name: 'Kilometers', toBase: 1000 },
      { id: 'in', symbol: 'in', name: 'Inches', toBase: 0.0254 },
      { id: 'ft', symbol: 'ft', name: 'Feet', toBase: 0.3048 },
      { id: 'yd', symbol: 'yd', name: 'Yards', toBase: 0.9144 },
      { id: 'mi', symbol: 'mi', name: 'Miles', toBase: 1609.344 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', symbol: 'mg', name: 'Milligrams', toBase: 0.000001 },
      { id: 'g', symbol: 'g', name: 'Grams', toBase: 0.001 },
      { id: 'kg', symbol: 'kg', name: 'Kilograms', toBase: 1 },
      { id: 'oz', symbol: 'oz', name: 'Ounces', toBase: 0.028349523125 },
      { id: 'lb', symbol: 'lb', name: 'Pounds', toBase: 0.45359237 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temp',
    defaultFrom: 'c',
    defaultTo: 'f',
    units: [
      { id: 'c', symbol: '°C', name: 'Celsius', toBase: 1 },
      { id: 'f', symbol: '°F', name: 'Fahrenheit', toBase: 1 },
      { id: 'k', symbol: 'K', name: 'Kelvin', toBase: 1 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    defaultFrom: 'mb',
    defaultTo: 'gb',
    units: [
      { id: 'b', symbol: 'B', name: 'Bytes', toBase: 1 },
      { id: 'kb', symbol: 'KB', name: 'Kilobytes', toBase: 1024 },
      { id: 'mb', symbol: 'MB', name: 'Megabytes', toBase: 1024 ** 2 },
      { id: 'gb', symbol: 'GB', name: 'Gigabytes', toBase: 1024 ** 3 },
      { id: 'tb', symbol: 'TB', name: 'Terabytes', toBase: 1024 ** 4 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    defaultFrom: 'hr',
    defaultTo: 'min',
    units: [
      { id: 'ms', symbol: 'ms', name: 'Milliseconds', toBase: 0.001 },
      { id: 's', symbol: 's', name: 'Seconds', toBase: 1 },
      { id: 'min', symbol: 'min', name: 'Minutes', toBase: 60 },
      { id: 'hr', symbol: 'hr', name: 'Hours', toBase: 3600 },
      { id: 'day', symbol: 'd', name: 'Days', toBase: 86400 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    defaultFrom: 'sqm',
    defaultTo: 'sqft',
    units: [
      { id: 'sqm', symbol: 'm²', name: 'Square meters', toBase: 1 },
      { id: 'sqkm', symbol: 'km²', name: 'Square km', toBase: 1_000_000 },
      { id: 'sqft', symbol: 'ft²', name: 'Square feet', toBase: 0.09290304 },
      { id: 'acre', symbol: 'ac', name: 'Acres', toBase: 4046.8564224 },
      { id: 'ha', symbol: 'ha', name: 'Hectares', toBase: 10000 },
    ],
  },
];

export function convertUnitValue(
  categoryId: UnitCategoryId,
  fromId: string,
  toId: string,
  value: number
): string {
  if (!Number.isFinite(value)) return '0';
  if (fromId === toId) return normalizeNumber(value);

  if (categoryId === 'temperature') {
    let celsius = value;
    if (fromId === 'f') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'k') celsius = value - 273.15;

    let target = celsius;
    if (toId === 'f') target = (celsius * 9) / 5 + 32;
    else if (toId === 'k') target = celsius + 273.15;

    return normalizeNumber(target);
  }

  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return '0';

  const fromUnit = category.units.find((u) => u.id === fromId);
  const toUnit = category.units.find((u) => u.id === toId);
  if (!fromUnit || !toUnit) return '0';

  const baseValue = value * fromUnit.toBase;
  const converted = baseValue / toUnit.toBase;
  return normalizeNumber(converted);
}
