# Test Failure Intelligence CLI

Manual test failure debugging is repetitive.
Engineers must inspect logs across browsers.
This tool automates failure aggregation, classification, and optional AI-based root cause analysis.

## Architecture

1. Playwright test-results ingestion captures failure signals during execution.
2. `raw-failures.json` is produced as NDJSON, with one failure record per line.
3. `src/utils/failureAnalyzer.ts` parses NDJSON safely and generates structured summaries.
4. History versioning writes timestamped snapshots under `reports/history` with retention capped at 5 files.
5. Markdown report generation creates `reports/failure-report.md` for human-readable triage.
6. Optional AI analysis uses GLM when available, with deterministic mock fallback when unavailable.

## Features

- Total failure aggregation
- Cross-browser failure breakdown
- Unique test detection
- Flaky test detection
- Cross-browser issue detection
- Markdown reporting
- JSON reporting
- Historical report retention (max 5)
- Optional AI root cause analysis
- Safe mock fallback when API unavailable

## CLI Usage

```bash
npm run analyze
npm run analyze -- --json-only
npm run analyze -- --md-only
npm run analyze -- --no-history
npm run analyze -- --ai
```

## Sample Output

Example `reports/failure-summary.json`:

```json
{
  "totalFailures": 3,
  "failuresByBrowser": {
    "chromium": 1,
    "firefox": 1,
    "webkit": 1
  },
  "uniqueTests": [
    "invalid login should show error message"
  ],
  "cleanedErrors": [
    "Error: expect(page).toHaveURL(expected) failed"
  ],
  "flakyTests": [
    "invalid login should show error message"
  ],
  "crossBrowserIssues": []
}
```

Example `reports/ai-analysis.json`:

```json
{
  "source": "mock",
  "rootCause": "Navigation assertion failed. Page did not reach expected URL.",
  "suggestion": "Check login credentials or ensure redirect happens before assertion.",
  "originalError": "Error: expect(page).toHaveURL(expected) failed"
}
```

## AI Fallback Design

- If `GLM_API_KEY` is missing, the system falls back to mock analysis.
- If the API request fails, returns non-OK, or contains an error payload, the system falls back to mock analysis.
- The pipeline always writes `reports/ai-analysis.json`.
- The runner never crashes due to AI unavailability.

## Tech Stack

- TypeScript
- Node.js
- Playwright
- File system-based reporting
- Optional GLM API integration

## Why This Project Matters

This project targets practical SDET tooling for day-to-day test triage. It reduces debug time by turning raw failure logs into structured, browser-aware intelligence. The deterministic fallback design ensures reliable behavior even when AI services are unavailable, making the CLI safe for production automation workflows.
