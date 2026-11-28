# Closing Banks

Live at [closingbanks.com](https://closingbanks.com) — tracks how long it has been since the FDIC closed a U.S. bank, paired with a searchable ledger of every closure recorded in the [FDIC Failed Bank List](https://www.fdic.gov/bank-failures/failed-bank-list) since 2000.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, ISR revalidating every 15 minutes)
- [React 19](https://react.dev/)
- [PapaParse](https://www.papaparse.com/) for RFC 4180 CSV parsing

## Development

Requires Node.js 24+.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app locally.

## Verification

```bash
npm run lint
npm run build
npm audit
```

## License

MIT — see [LICENSE](./LICENSE).
