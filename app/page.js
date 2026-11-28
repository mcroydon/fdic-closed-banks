import BankLedger from '@/components/BankLedger';
import {
  FDIC_CSV_URL,
  FDIC_LIST_URL,
  FDIC_ORIGIN,
  fetchClosedBanksData,
} from '@/lib/banks';

export const revalidate = 900;

export default async function HomePage() {
  const { banks, stats } = await fetchClosedBanksData();
  const {
    daysSinceClosing,
    mostRecent,
    totalCount,
    currentYear,
    closuresThisYear,
    earliestLabel,
    peakYear,
    peakYearCount,
    years,
    states,
  } = stats;

  const hasAcquirer =
    mostRecent.acquiringInstitution &&
    mostRecent.acquiringInstitution.toLowerCase() !== 'no acquirer';

  return (
    <div className="page">
      <header className="masthead">
        <span className="mastheadBrand">closingbanks.com</span>
        <span>FDIC Failed Bank List</span>
      </header>

      <main>
        <section className="hero" aria-label="Days since last FDIC bank closure">
          <h1 className="headline">
            It has been{' '}
            <span className="daysHighlight">
              {daysSinceClosing} {daysSinceClosing === 1 ? 'day' : 'days'}
            </span>{' '}
            since the FDIC closed a bank.
          </h1>

          <p className="mostRecent">
            Most recent:{' '}
            <strong>
              {mostRecent.fdicPath ? (
                <a
                  href={`${FDIC_ORIGIN}${mostRecent.fdicPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {mostRecent.name}
                </a>
              ) : (
                mostRecent.name
              )}
            </strong>{' '}
            in {mostRecent.city}, {mostRecent.state} — closed{' '}
            {mostRecent.closingFormatted}
            {hasAcquirer
              ? `, acquired by ${mostRecent.acquiringInstitution}.`
              : ', with no acquiring institution.'}
          </p>

          <div className="summaryStrip" aria-label="Historical summary">
            <span>
              {totalCount.toLocaleString('en-US')} closures since {earliestLabel}
            </span>
            <span className="summaryDot" aria-hidden="true">
              ·
            </span>
            <span>
              {closuresThisYear} in {currentYear}
            </span>
            <span className="summaryDot" aria-hidden="true">
              ·
            </span>
            <span>
              Peak: {peakYearCount} in {peakYear}
            </span>
          </div>
        </section>

        <BankLedger banks={banks} years={years} states={states} />
      </main>

      <footer className="footer">
        <p>
          Data from the{' '}
          <a href={FDIC_LIST_URL} target="_blank" rel="noopener noreferrer">
            FDIC Failed Bank List
          </a>{' '}
          (
          <a href={FDIC_CSV_URL} target="_blank" rel="noopener noreferrer">
            CSV
          </a>
          ).
        </p>
        <p>
          <a
            href="https://github.com/mcroydon/fdic-closed-banks"
            target="_blank"
            rel="noopener noreferrer"
          >
            MIT-licensed source
          </a>{' '}
          · Hosted on{' '}
          <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">
            Vercel
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
