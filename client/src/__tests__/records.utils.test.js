import { filterRecords, sortRecords, paginate, toCsv, initials, passwordStrength, formatDate } from '../utils/records';

const recs = [
  { id: 1, title: 'banana', description: 'Yellow fruit' },
  { id: 2, title: 'Apple', description: 'Red fruit' },
  { id: 3, title: 'cherry', description: null }
];

describe('filterRecords', () => {
  test('empty or blank query returns everything', () => {
    expect(filterRecords(recs, '')).toHaveLength(3);
    expect(filterRecords(recs, '   ')).toHaveLength(3);
  });
  test('matches title or description, case-insensitively', () => {
    expect(filterRecords(recs, 'APPLE').map((r) => r.id)).toEqual([2]);
    expect(filterRecords(recs, 'fruit').map((r) => r.id)).toEqual([1, 2]);
  });
  test('handles a null description', () => {
    expect(filterRecords(recs, 'cher')).toHaveLength(1);
  });
});

describe('sortRecords', () => {
  test('newest (default) = highest id first; oldest = lowest first', () => {
    expect(sortRecords(recs).map((r) => r.id)).toEqual([3, 2, 1]);
    expect(sortRecords(recs, 'oldest').map((r) => r.id)).toEqual([1, 2, 3]);
  });
  test('A–Z and Z–A ignore letter case', () => {
    expect(sortRecords(recs, 'az').map((r) => r.title)).toEqual(['Apple', 'banana', 'cherry']);
    expect(sortRecords(recs, 'za').map((r) => r.title)).toEqual(['cherry', 'banana', 'Apple']);
  });
  test('does not mutate the input array', () => {
    const copy = [...recs];
    sortRecords(recs, 'az');
    expect(recs).toEqual(copy);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 10 }, (_, i) => i);
  test('slices a page and reports totals', () => {
    expect(paginate(items, 2, 4)).toMatchObject({ items: [4, 5, 6, 7], page: 2, totalPages: 3, total: 10 });
  });
  test('clamps out-of-range pages', () => {
    expect(paginate(items, 99, 4).page).toBe(3);
    expect(paginate(items, 0, 4).page).toBe(1);
  });
  test('empty list still has one page', () => {
    expect(paginate([], 1, 8)).toMatchObject({ items: [], page: 1, totalPages: 1 });
  });
});

describe('toCsv', () => {
  test('writes a header and quotes/escapes cells', () => {
    const csv = toCsv([{ id: 1, title: 'Say "hi"', description: 'a, b', createdAt: '2026-01-01' }]);
    expect(csv).toBe('Id,Title,Description,Added\r\n"1","Say ""hi""","a, b","2026-01-01"');
  });
  test('neutralises spreadsheet formulas', () => {
    expect(toCsv([{ id: 1, title: '=SUM(A1)', description: '@cmd', createdAt: '' }])).toContain(`"'=SUM(A1)","'@cmd"`);
  });
});

describe('small helpers', () => {
  test('initials', () => {
    expect(initials('Demo Teacher')).toBe('DT');
    expect(initials('priya')).toBe('P');
    expect(initials('')).toBe('?');
    expect(initials(null)).toBe('?');
  });
  test('passwordStrength grows with variety and length', () => {
    expect(passwordStrength('').score).toBe(0);
    expect(passwordStrength('abc').label).toBe('Too weak');
    expect(passwordStrength('abcdefgh').score).toBe(1);
    expect(passwordStrength('Abcdefg1').score).toBe(3);
    expect(passwordStrength('Abcdefg1!').label).toBe('Strong');
  });
  test('formatDate shows a dash for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('—');
    expect(formatDate('2026-01-05T00:00:00Z')).toMatch(/2026/);
  });
});
