'use client';

import { useMemo, useState } from 'react';
import styles from './BankLedger.module.css';

const FDIC_ORIGIN = 'https://www.fdic.gov';
const PAGE_SIZE_OPTIONS = [25, 50, 100];

export default function BankLedger({ banks, years, states }) {
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [sortField, setSortField] = useState('date');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const filteredBanks = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matches = banks.filter((bank) => {
      if (selectedYear && String(bank.closingYear) !== selectedYear) {
        return false;
      }
      if (selectedState && bank.state !== selectedState) {
        return false;
      }
      if (!normalizedQuery) return true;

      return (
        bank.name.toLowerCase().includes(normalizedQuery) ||
        bank.city.toLowerCase().includes(normalizedQuery) ||
        bank.state.toLowerCase().includes(normalizedQuery) ||
        bank.acquiringInstitution.toLowerCase().includes(normalizedQuery) ||
        bank.cert.toLowerCase().includes(normalizedQuery)
      );
    });

    const sorted = [...matches].sort((a, b) => {
      if (sortField === 'name') {
        const cmp = a.name.localeCompare(b.name);
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const cmp = a.closingEpochDay - b.closingEpochDay;
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [banks, query, selectedYear, selectedState, sortField, sortDir]);

  const totalMatches = filteredBanks.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const safePage = Math.min(page, totalPages);

  const startIndex = (safePage - 1) * pageSize;
  const visibleBanks = filteredBanks.slice(startIndex, startIndex + pageSize);

  const hasFilters = Boolean(query.trim() || selectedYear || selectedState);

  function handleQueryChange(event) {
    setQuery(event.target.value);
    setPage(1);
  }

  function handleYearChange(event) {
    setSelectedYear(event.target.value);
    setPage(1);
  }

  function handleStateChange(event) {
    setSelectedState(event.target.value);
    setPage(1);
  }

  function handleResetFilters() {
    setQuery('');
    setSelectedYear('');
    setSelectedState('');
    setPage(1);
  }

  function handleSort(field) {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir(field === 'date' ? 'desc' : 'asc');
    }
    setPage(1);
  }

  function handlePageSizeChange(event) {
    setPageSize(Number.parseInt(event.target.value, 10));
    setPage(1);
  }

  const rangeStart = totalMatches === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + pageSize, totalMatches);

  return (
    <section className={styles.ledger} aria-label="Failed bank directory">
      <div className={styles.controls}>
        <div className={styles.searchWrap}>
          <label htmlFor="bank-search" className={styles.srOnly}>
            Filter banks
          </label>
          <input
            id="bank-search"
            type="search"
            value={query}
            onChange={handleQueryChange}
            placeholder="Filter by bank, city, state, acquirer, or CERT…"
            className={styles.searchInput}
          />
        </div>

        <div className={styles.filterGroup}>
          <label htmlFor="year-filter" className={styles.srOnly}>
            Filter by year
          </label>
          <select
            id="year-filter"
            value={selectedYear}
            onChange={handleYearChange}
            className={styles.select}
          >
            <option value="">All years</option>
            {years.map((year) => (
              <option key={year} value={String(year)}>
                {year}
              </option>
            ))}
          </select>

          <label htmlFor="state-filter" className={styles.srOnly}>
            Filter by state
          </label>
          <select
            id="state-filter"
            value={selectedState}
            onChange={handleStateChange}
            className={styles.select}
          >
            <option value="">All states</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.resultMeta}>
          <span>
            {hasFilters
              ? `${totalMatches.toLocaleString('en-US')} of ${banks.length.toLocaleString('en-US')}`
              : `${banks.length.toLocaleString('en-US')} banks`}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className={styles.resetButton}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {visibleBanks.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No bank closures match your current filters.</p>
          <button
            type="button"
            onClick={handleResetFilters}
            className={styles.actionButton}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th
                  scope="col"
                  className={styles.colInstitution}
                  aria-sort={
                    sortField === 'name'
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className={styles.sortButton}
                  >
                    Institution
                    <span className={styles.sortIndicator} aria-hidden="true">
                      {sortField === 'name' ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                    </span>
                  </button>
                </th>
                <th scope="col" className={styles.colAcquirer}>
                  Acquiring Institution
                </th>
                <th
                  scope="col"
                  className={styles.colDate}
                  aria-sort={
                    sortField === 'date'
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                >
                  <button
                    type="button"
                    onClick={() => handleSort('date')}
                    className={`${styles.sortButton} ${styles.sortButtonRight}`}
                  >
                    Closed
                    <span className={styles.sortIndicator} aria-hidden="true">
                      {sortField === 'date' ? (sortDir === 'desc' ? ' ↓' : ' ↑') : ''}
                    </span>
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleBanks.map((bank) => {
                const isNoAcquirer =
                  bank.acquiringInstitution.toLowerCase() === 'no acquirer';
                return (
                  <tr key={bank.id} className={styles.row}>
                    <td className={styles.cellInstitution}>
                      <div className={styles.bankName}>
                        {bank.fdicPath ? (
                          <a
                            href={`${FDIC_ORIGIN}${bank.fdicPath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.bankLink}
                          >
                            {bank.name}
                          </a>
                        ) : (
                          bank.name
                        )}
                      </div>
                      <div className={styles.bankSub}>
                        <span>
                          {bank.city}, {bank.state}
                        </span>
                        {bank.cert && (
                          <>
                            <span className={styles.subDot} aria-hidden="true">
                              ·
                            </span>
                            <span className={styles.cert}>CERT {bank.cert}</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td className={styles.cellAcquirer}>
                      <span className={styles.mobileLabel}>Acquirer: </span>
                      <span className={isNoAcquirer ? styles.noAcquirer : undefined}>
                        {bank.acquiringInstitution}
                      </span>
                    </td>
                    <td className={styles.cellDate}>
                      <time dateTime={bank.closingIso}>{bank.closingFormatted}</time>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalMatches > 0 && (
        <nav className={styles.pagination} aria-label="Pagination">
          <div className={styles.paginationLeft}>
            <span className={styles.rangeText}>
              {rangeStart.toLocaleString('en-US')}–{rangeEnd.toLocaleString('en-US')} of{' '}
              {totalMatches.toLocaleString('en-US')}
            </span>
            <label className={styles.pageSizeLabel}>
              <span>Rows</span>
              <select
                value={pageSize}
                onChange={handlePageSizeChange}
                className={styles.pageSizeSelect}
                aria-label="Rows per page"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className={styles.paginationRight}>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className={styles.pageButton}
            >
              Previous
            </button>
            <span className={styles.pageNumber}>
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className={styles.pageButton}
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
