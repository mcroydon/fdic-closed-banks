'use client';

const FDIC_LIST_URL = 'https://www.fdic.gov/bank-failures/failed-bank-list';

export default function Error({ reset }) {
  return (
    <div className="page">
      <header className="masthead">
        <span className="mastheadBrand">closingbanks.com</span>
        <span>FDIC Failed Bank List</span>
      </header>

      <main className="errorNotice">
        <h1>Unable to reach the FDIC dataset right now.</h1>
        <p>
          The live{' '}
          <a href={FDIC_LIST_URL} target="_blank" rel="noopener noreferrer">
            FDIC Failed Bank List
          </a>{' '}
          did not respond in time. Please try again in a moment.
        </p>
        <button type="button" onClick={reset} className="retryButton">
          Try again
        </button>
      </main>
    </div>
  );
}
