import Papa from 'papaparse';

export const FDIC_ORIGIN = 'https://www.fdic.gov';
export const FDIC_CSV_URL = `${FDIC_ORIGIN}/bank-failures/download-data.csv`;
export const FDIC_LIST_URL = `${FDIC_ORIGIN}/bank-failures/failed-bank-list`;
const FDIC_FULL_LIST_URL = `${FDIC_LIST_URL}?items_per_page=All`;

const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u00a0\uFFFD]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function sanitizeFdicPath(href) {
  if (!href) return null;
  try {
    const resolved = new URL(decodeHtmlEntities(href.trim()), FDIC_ORIGIN);
    if (resolved.origin !== FDIC_ORIGIN || resolved.protocol !== 'https:') {
      return null;
    }
    return `${resolved.pathname}${resolved.search}`;
  } catch {
    return null;
  }
}

async function fetchFdicLinkMap() {
  const response = await fetch(FDIC_FULL_LIST_URL, {
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(10_000),
    headers: {
      Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(`FDIC HTML list request failed with status ${response.status}`);
  }

  const html = await response.text();
  const tbody = html.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] || '';
  const rows = tbody.match(/<tr[\s\S]*?<\/tr>/gi) || [];

  const byCertFund = new Map();
  const byFund = new Map();

  for (const tr of rows) {
    const hrefMatch = tr.match(
      /headers="view-title-table-column"[\s\S]*?<a[^>]+href="([^"]+)"/i
    );
    const fdicPath = sanitizeFdicPath(hrefMatch?.[1]);
    if (!fdicPath) continue;

    const cert = cleanText(
      tr.match(/headers="view-field-cert-table-column"[^>]*>([\s\S]*?)<\/td>/i)?.[1] || ''
    );
    const fund = cleanText(
      tr.match(/headers="view-field-fund-table-column"[^>]*>([\s\S]*?)<\/td>/i)?.[1] || ''
    );

    if (cert && fund) {
      byCertFund.set(`${cert}-${fund}`, fdicPath);
    }
    if (fund) {
      byFund.set(fund, fdicPath);
    }
  }

  return { byCertFund, byFund };
}

export function parseClosingDate(raw) {
  const cleaned = cleanText(raw);
  const match = cleaned.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{2,4})$/);
  if (!match) return null;

  const day = Number.parseInt(match[1], 10);
  const month = MONTHS[match[2].toLowerCase()];
  let year = Number.parseInt(match[3], 10);

  if (!month || Number.isNaN(day) || Number.isNaN(year)) return null;
  if (year < 100) {
    year += year >= 70 ? 1900 : 2000;
  }

  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return {
    iso,
    year,
    month,
    day,
    formatted: `${MONTH_LABELS[month - 1]} ${day}, ${year}`,
    epochDay: Math.floor(Date.UTC(year, month - 1, day) / 86_400_000),
  };
}

function getTodayEpochDayInEastern() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);

  return {
    year,
    epochDay: Math.floor(Date.UTC(year, month - 1, day) / 86_400_000),
  };
}

function findColumn(row, candidates) {
  for (const key of candidates) {
    if (key in row) return row[key];
  }
  const lowerMap = Object.keys(row).reduce((acc, k) => {
    acc[k.toLowerCase()] = row[k];
    return acc;
  }, {});
  for (const key of candidates) {
    const val = lowerMap[key.toLowerCase()];
    if (val !== undefined) return val;
  }
  return '';
}

export async function fetchClosedBanksData() {
  const [csvResult, linkMapResult] = await Promise.allSettled([
    fetch(FDIC_CSV_URL, {
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(10_000),
      headers: {
        Accept: 'text/csv,text/plain;q=0.9,*/*;q=0.8',
      },
    }),
    fetchFdicLinkMap(),
  ]);

  if (csvResult.status !== 'fulfilled') {
    throw csvResult.reason;
  }

  const response = csvResult.value;
  if (!response.ok) {
    throw new Error(`FDIC CSV request failed with status ${response.status}`);
  }

  const linkMaps =
    linkMapResult.status === 'fulfilled'
      ? linkMapResult.value
      : { byCertFund: new Map(), byFund: new Map() };

  const buffer = await response.arrayBuffer();
  // FDIC's CSV uses Windows-1252 (including 0xA0 non-breaking spaces in headers)
  const text = new TextDecoder('windows-1252').decode(buffer);

  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: cleanText,
    transform: cleanText,
  });

  const banks = parsed.data
    .map((row, index) => {
      const name = findColumn(row, ['Bank Name']);
      const city = findColumn(row, ['City']);
      const state = findColumn(row, ['State']);
      const cert = findColumn(row, ['Cert', 'CERT']);
      const acquiringInstitution = findColumn(row, ['Acquiring Institution']);
      const closingRaw = findColumn(row, ['Closing Date']);
      const fund = findColumn(row, ['Fund']);

      const date = parseClosingDate(closingRaw);
      if (!name || !date) return null;

      const fdicPath =
        (cert && fund ? linkMaps.byCertFund.get(`${cert}-${fund}`) : null) ||
        (fund ? linkMaps.byFund.get(fund) : null) ||
        null;

      return {
        id: `${cert || index}-${fund || index}-${date.iso}`,
        name,
        city,
        state,
        cert,
        acquiringInstitution: acquiringInstitution || 'No Acquirer',
        closingIso: date.iso,
        closingFormatted: date.formatted,
        closingYear: date.year,
        closingEpochDay: date.epochDay,
        fund,
        fdicPath,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.closingEpochDay - a.closingEpochDay);

  if (banks.length === 0) {
    throw new Error('No bank records found in FDIC CSV');
  }

  const today = getTodayEpochDayInEastern();
  const mostRecent = banks[0];
  const daysSinceClosing = Math.max(0, today.epochDay - mostRecent.closingEpochDay);

  const yearCounts = new Map();
  const stateSet = new Set();

  for (const bank of banks) {
    yearCounts.set(bank.closingYear, (yearCounts.get(bank.closingYear) || 0) + 1);
    if (bank.state) stateSet.add(bank.state);
  }

  let peakYear = mostRecent.closingYear;
  let peakYearCount = 0;
  for (const [year, count] of yearCounts.entries()) {
    if (count > peakYearCount) {
      peakYear = year;
      peakYearCount = count;
    }
  }

  const earliest = banks[banks.length - 1];
  const years = Array.from(yearCounts.keys()).sort((a, b) => b - a);
  const states = Array.from(stateSet).sort((a, b) => a.localeCompare(b));

  return {
    banks,
    stats: {
      totalCount: banks.length,
      daysSinceClosing,
      mostRecent,
      currentYear: today.year,
      closuresThisYear: yearCounts.get(today.year) || 0,
      earliestLabel: earliest.closingFormatted.replace(/\s+\d+,/, ''),
      peakYear,
      peakYearCount,
      years,
      states,
    },
  };
}
