import * as XLSX from 'xlsx';

export interface RawRow {
  [key: string]: unknown;
}

export interface CleanedRow {
  date: string;
  item_name: string;
  quantity: number;
  price: number;
  payment_method: string;
}

const COLUMN_ALIASES: Record<string, string[]> = {
  date: ['date', 'Date', 'DATE', 'order_date', 'Order Date'],
  item_name: ['item_name', 'item', 'Item', 'Item Name', 'product', 'Product', 'name', 'Name'],
  quantity: ['quantity', 'Quantity', 'qty', 'Qty', 'QTY', 'count', 'Count'],
  price: ['price', 'Price', 'PRICE', 'amount', 'Amount', 'total', 'Total', 'revenue', 'Revenue'],
  payment_method: ['payment_method', 'payment', 'Payment', 'Payment Method', 'method', 'Method'],
};

function findColumn(row: RawRow, aliases: string[]): string | undefined {
  return aliases.find((alias) => alias in row);
}

function normalizeDate(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;

  // Excel serial number (number)
  if (typeof raw === 'number') {
    const date = XLSX.SSF.parse_date_code(raw);
    if (!date) return null;
    const yyyy = date.y;
    const mm = String(date.m).padStart(2, '0');
    const dd = String(date.d).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  const str = String(raw).trim();
  if (!str) return null;

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  // Try parsing various formats
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  return null;
}

function normalizePrice(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === '') return null;

  if (typeof raw === 'number') {
    return isNaN(raw) ? null : raw;
  }

  const str = String(raw).trim();
  // Strip currency symbols, commas
  const cleaned = str.replace(/[^\d.\-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

function normalizeQuantity(raw: unknown): number {
  if (typeof raw === 'number' && !isNaN(raw)) return raw;
  if (raw === null || raw === undefined || raw === '') return 1;
  const num = parseFloat(String(raw).trim());
  return isNaN(num) ? 1 : num;
}

function rowToString(row: CleanedRow): string {
  return JSON.stringify(row);
}

export function parseAndClean(fileBuffer: ArrayBuffer, fileName: string): CleanedRow[] {
  const workbook = XLSX.read(fileBuffer, { type: 'array', cellDates: false });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rawRows: RawRow[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  if (rawRows.length === 0) return [];

  // Detect column keys from first row
  const firstRow = rawRows[0];
  const colMap: Partial<Record<keyof CleanedRow, string>> = {};
  for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
    const found = findColumn(firstRow, aliases);
    if (found) colMap[field as keyof CleanedRow] = found;
  }

  const seen = new Set<string>();
  const cleaned: CleanedRow[] = [];

  for (const row of rawRows) {
    // Extract fields
    const rawDate = colMap.date ? row[colMap.date] : undefined;
    const rawPrice = colMap.price ? row[colMap.price] : undefined;
    const rawQty = colMap.quantity ? row[colMap.quantity] : undefined;
    const rawItem = colMap.item_name ? row[colMap.item_name] : undefined;
    const rawPayment = colMap.payment_method ? row[colMap.payment_method] : undefined;

    // Required: date and price
    const date = normalizeDate(rawDate);
    const price = normalizePrice(rawPrice);

    if (!date || price === null) continue;
    if (price <= 0) continue;

    const quantity = normalizeQuantity(rawQty);
    const item_name = rawItem !== undefined ? String(rawItem).trim() : '';
    const payment_method = rawPayment !== undefined ? String(rawPayment).trim() : '';

    const cleanedRow: CleanedRow = { date, item_name, quantity, price, payment_method };

    // Remove duplicates
    const key = rowToString(cleanedRow);
    if (seen.has(key)) continue;
    seen.add(key);

    cleaned.push(cleanedRow);
  }

  return cleaned;
}
