# nitaqat-copilot

Saudi workforce and Nitaqat compliance copilot.

## Run

Needs Node 22.12+.

```bash
npm install
npm run dev     # http://localhost:3000 (Arabic), /en for English
npm test
```

The simulator runs on mock data; no accounts or keys are needed.

## Before real use

- Band thresholds are invented placeholders (`src/lib/mock/company.ts`).
- Weighting rules in `src/lib/nitaqat/nitaqatCalculator.ts` are not verified against official MHRSD text.
- Vercel's Hobby plan is for non-commercial use only.
