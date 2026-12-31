export const MAX_BATCH_ROWS = 100;

export interface BatchRow {
  id: string;
  title: string;
  name: string;
  role: string;
  headline: string;
  kicker: string;
  salutation: string;
  message: string;
  footer: string;
  photoFile: string;
  warnings: string[];
}

export interface ParsedBatch {
  rows: BatchRow[];
  skipped: number;
  error?: string;
}

const HEADER_ALIASES: Record<string, keyof Omit<BatchRow, 'id' | 'warnings'>> = {
  title: 'title',
  honorific: 'title',
  salutationtitle: 'title',
  គោរមងារ: 'title',
  ឋានៈ: 'title',
  name: 'name',
  fullname: 'name',
  recipient: 'name',
  honoree: 'name',
  ឈ្មោះ: 'name',
  role: 'role',
  position: 'role',
  តំណែង: 'role',
  headline: 'headline',
  occasion: 'headline',
  ឱកាស: 'headline',
  ចំណងជើង: 'headline',
  kicker: 'kicker',
  opening: 'kicker',
  បន្ទាត់បើក: 'kicker',
  salutation: 'salutation',
  address: 'salutation',
  ជូនចំពោះ: 'salutation',
  message: 'message',
  wish: 'message',
  wishes: 'message',
  សារជូនពរ: 'message',
  footer: 'footer',
  signoff: 'footer',
  closing: 'footer',
  ហត្ថលេខា: 'footer',
  សារបញ្ចប់: 'footer',
  photo: 'photoFile',
  image: 'photoFile',
  picture: 'photoFile',
  filename: 'photoFile',
  រូបថត: 'photoFile',
};

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((line) => line.trim()) ?? '';
  const counts: Array<[string, number]> = [
    [',', (firstLine.match(/,/g) ?? []).length],
    ['\t', (firstLine.match(/\t/g) ?? []).length],
    [';', (firstLine.match(/;/g) ?? []).length],
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ',';
}

/** Parses CSV/TSV text with quoted fields and embedded newlines. */
export function parseDelimited(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"' && cell.length === 0) {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      row.push(cell);
      cell = '';
      if (row.some((value) => value.trim().length > 0)) rows.push(row);
      row = [];
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim().length > 0)) rows.push(row);
  return rows;
}

let rowCounter = 0;
function makeRowId() {
  rowCounter += 1;
  return `row-${Date.now().toString(36)}-${rowCounter}`;
}

function makeRow(values: Partial<BatchRow>): BatchRow {
  return {
    id: makeRowId(),
    title: (values.title ?? '').trim(),
    name: (values.name ?? '').trim(),
    role: (values.role ?? '').trim(),
    headline: (values.headline ?? '').trim(),
    kicker: (values.kicker ?? '').trim(),
    salutation: (values.salutation ?? '').trim(),
    message: (values.message ?? '').trim(),
    footer: (values.footer ?? '').trim(),
    photoFile: (values.photoFile ?? '').trim(),
    warnings: [],
  };
}

function looksLikeHeader(cells: string[]) {
  const normalized = cells.map(normalizeHeader);
  return normalized.includes('name') || normalized.includes('ឈ្មោះ') || normalized.includes('fullname') || normalized.includes('recipient');
}

/**
 * Plain text (one name per line) becomes names only. CSV/TSV with a recognised
 * header maps columns; CSV without a header falls back to the first column as
 * the recipient name.
 */
export function parseBatchText(text: string, options: { fromFile?: boolean } = {}): ParsedBatch {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed) return { rows: [], skipped: 0 };

  const firstLine = trimmed.split(/\r?\n/).find((line) => line.trim()) ?? '';
  const delimiter = detectDelimiter(trimmed);
  const simpleLines = !firstLine.includes(',') && !firstLine.includes('\t') && !firstLine.includes(';');

  if (simpleLines) {
    const names = trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const rows = names.slice(0, MAX_BATCH_ROWS).map((name) => makeRow({ name }));
    return { rows, skipped: Math.max(0, names.length - MAX_BATCH_ROWS) };
  }

  const table = parseDelimited(trimmed, delimiter);
  if (table.length === 0) return { rows: [], skipped: 0 };
  const first = table[0];
  const headerDetected = looksLikeHeader(first);
  const mapping: Array<keyof Omit<BatchRow, 'id' | 'warnings'> | null> = headerDetected
    ? first.map((cell) => HEADER_ALIASES[normalizeHeader(cell)] ?? null)
    : first.map((_, index) => (index === 0 ? 'name' : index === 1 ? 'role' : index === 2 ? 'headline' : index === 3 ? 'footer' : index === 4 ? 'photoFile' : null));
  const dataRows = headerDetected ? table.slice(1) : table;

  if (!mapping.includes('name')) {
    return { rows: [], skipped: 0, error: 'missing-name-column' };
  }

  const rows = dataRows.slice(0, MAX_BATCH_ROWS).map((cells) => {
    const values: Partial<BatchRow> = {};
    mapping.forEach((field, index) => {
      if (field) values[field] = cells[index] ?? '';
    });
    return makeRow(values);
  });
  return { rows, skipped: Math.max(0, dataRows.length - MAX_BATCH_ROWS) };
}

export function validateBatchRows(rows: BatchRow[], photoFiles: Set<string>): BatchRow[] {
  const nameCounts = new Map<string, number>();
  for (const row of rows) {
    const key = row.name.trim().toLowerCase();
    if (key) nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  return rows.map((row) => {
    const warnings: string[] = [];
    if (!row.name.trim()) warnings.push('missing-name');
    else {
      if (row.name.length > 48) warnings.push('long-name');
      if ((nameCounts.get(row.name.trim().toLowerCase()) ?? 0) > 1) warnings.push('duplicate-name');
    }
    if (row.role.length > 80) warnings.push('long-role');
    if (row.headline.length > 120) warnings.push('long-headline');
    if (row.photoFile && !photoFiles.has(row.photoFile.toLowerCase())) {
      warnings.push('missing-photo');
    }
    return { ...row, warnings };
  });
}

export function slugify(value: string, fallback = 'poster') {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || fallback;
}
