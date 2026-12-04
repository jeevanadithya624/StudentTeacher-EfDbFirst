// Pure helpers used by the UI (easy to unit test).

export const filterRecords = (records, query) => {
  const q = (query || '').trim().toLowerCase();
  if (!q) return records;
  return records.filter(
    (r) => (r.title || '').toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q)
  );
};

const byTitle = (a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' });

export const sortRecords = (records, sort) => {
  const list = [...records];
  switch (sort) {
    case 'oldest': return list.sort((a, b) => a.id - b.id);
    case 'az': return list.sort(byTitle);
    case 'za': return list.sort((a, b) => byTitle(b, a));
    default: return list.sort((a, b) => b.id - a.id); // 'newest'
  }
};

export const paginate = (items, page, pageSize) => {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page: current, totalPages, total: items.length };
};

// CSV cell: quote, escape quotes, and neutralise spreadsheet formulas (=, +, -, @).
const csvCell = (value) => {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export const toCsv = (records) =>
  ['Id,Title,Description,Added']
    .concat(records.map((r) => [r.id, r.title, r.description, r.createdAt].map(csvCell).join(',')))
    .join('\r\n');

export const downloadCsv = (filename, text) => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8;' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const formatDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const initials = (name) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || '?';

// 0 (empty) .. 4 (strong)
export const passwordStrength = (pw) => {
  if (!pw) return { score: 0, label: '' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length < 6) score = Math.min(score, 1);
  return { score, label: ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][score] };
};
