import fs from 'fs';
import path from 'path';

export interface RawFailureRecord {
  testName: string;
  browser: string;
  errorMessage: string;
  url: string;
  timestamp: string;
}

export interface FailureSummary {
  totalFailures: number;
  failuresByBrowser: Record<string, number>;
  uniqueTests: string[];
  cleanedErrors: string[];
  flakyTests: string[];
  crossBrowserIssues: string[];
}

export interface WriteFailureSummaryOptions {
  writeJson?: boolean;
  writeHistory?: boolean;
  writeMarkdown?: boolean;
}

const RAW_FAILURES_PATH = path.join('reports', 'raw-failures.json');
const SUMMARY_PATH = path.join('reports', 'failure-summary.json');
const HISTORY_DIR_PATH = path.join('reports', 'history');
const MARKDOWN_REPORT_PATH = path.join('reports', 'failure-report.md');
const ANSI_ESCAPE_REGEX = /\u001b\[[0-9;]*m/g;

function isRawFailureRecord(value: unknown): value is RawFailureRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.testName === 'string' &&
    typeof candidate.browser === 'string' &&
    typeof candidate.errorMessage === 'string' &&
    typeof candidate.url === 'string' &&
    typeof candidate.timestamp === 'string'
  );
}

function stripAnsi(input: string): string {
  return input.replace(ANSI_ESCAPE_REGEX, '').trim();
}

function emptySummary(): FailureSummary {
  return {
    totalFailures: 0,
    failuresByBrowser: {},
    uniqueTests: [],
    cleanedErrors: [],
    flakyTests: [],
    crossBrowserIssues: [],
  };
}

export function analyzeFailures(filePath: string = RAW_FAILURES_PATH): FailureSummary {
  if (!fs.existsSync(filePath)) {
    return emptySummary();
  }

  const rawContent = fs.readFileSync(filePath, 'utf-8');

  if (!rawContent.trim()) {
    return emptySummary();
  }

  const failuresByBrowser: Record<string, number> = {};
  const uniqueTests = new Set<string>();
  const cleanedErrors = new Set<string>();
  const testFailureCounts = new Map<string, number>();
  const browsersByTest = new Map<string, Set<string>>();
  let totalFailures = 0;

  const lines = rawContent.split('\n');

  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) {
      continue;
    }

    let parsedLine: unknown;
    try {
      parsedLine = JSON.parse(trimmedLine) as unknown;
    } catch {
      continue;
    }

    if (!isRawFailureRecord(parsedLine)) {
      continue;
    }

    totalFailures += 1;
    failuresByBrowser[parsedLine.browser] = (failuresByBrowser[parsedLine.browser] ?? 0) + 1;
    uniqueTests.add(parsedLine.testName);
    cleanedErrors.add(stripAnsi(parsedLine.errorMessage));
    testFailureCounts.set(parsedLine.testName, (testFailureCounts.get(parsedLine.testName) ?? 0) + 1);

    const browserSet = browsersByTest.get(parsedLine.testName) ?? new Set<string>();
    browserSet.add(parsedLine.browser);
    browsersByTest.set(parsedLine.testName, browserSet);
  }

  const flakyTests: string[] = [];
  for (const [testName, count] of testFailureCounts) {
    if (count > 1) {
      flakyTests.push(testName);
    }
  }

  const crossBrowserIssues: string[] = [];
  for (const [testName, browserSet] of browsersByTest) {
    if (browserSet.size === 1) {
      crossBrowserIssues.push(testName);
    }
  }

  return {
    totalFailures,
    failuresByBrowser,
    uniqueTests: Array.from(uniqueTests),
    cleanedErrors: Array.from(cleanedErrors),
    flakyTests,
    crossBrowserIssues,
  };
}

export function writeFailureSummary(
  summary: FailureSummary,
  options: WriteFailureSummaryOptions = {}
): void {
  const writeJson = options.writeJson ?? true;
  const writeHistory = options.writeHistory ?? true;
  const writeMarkdown = options.writeMarkdown ?? true;
  const outputDir = path.dirname(SUMMARY_PATH);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  if (writeJson) {
    fs.writeFileSync(SUMMARY_PATH, JSON.stringify(summary, null, 2), 'utf-8');
  }

  if (writeHistory) {
    if (!fs.existsSync(HISTORY_DIR_PATH)) {
      fs.mkdirSync(HISTORY_DIR_PATH, { recursive: true });
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const historyFilePath = path.join(HISTORY_DIR_PATH, `failure-summary-${timestamp}.json`);
    fs.writeFileSync(historyFilePath, JSON.stringify(summary, null, 2), 'utf-8');
  }

  const browserLines = ['chromium', 'firefox', 'webkit']
    .map((browser) => `- ${browser}: ${summary.failuresByBrowser[browser] ?? 0}`)
    .join('\n');
  const uniqueFailedTestsSection =
    summary.uniqueTests.length > 0
      ? summary.uniqueTests.map((testName) => `- ${testName}`).join('\n')
      : '- None';
  const flakyTestsSection =
    summary.flakyTests.length > 0
      ? summary.flakyTests.map((testName) => `- ${testName}`).join('\n')
      : '- None';
  const crossBrowserIssuesSection =
    summary.crossBrowserIssues.length > 0
      ? summary.crossBrowserIssues.map((testName) => `- ${testName}`).join('\n')
      : '- None';
  const topError = summary.cleanedErrors[0] ?? '';

  const markdownReport = `# Test Failure Summary

## Total Failures
${summary.totalFailures}

## Failures By Browser
${browserLines}

## Unique Failed Tests
${uniqueFailedTestsSection}

## Flaky Tests
${flakyTestsSection}

## Cross Browser Issues
${crossBrowserIssuesSection}

## Top Error
\`\`\`
${topError}
\`\`\`
`;

  if (writeMarkdown) {
    fs.writeFileSync(MARKDOWN_REPORT_PATH, markdownReport, 'utf-8');
  }

  if (writeHistory) {
    const historyFiles = fs
      .readdirSync(HISTORY_DIR_PATH)
      .map((fileName) => {
        const filePath = path.join(HISTORY_DIR_PATH, fileName);
        const fileStats = fs.statSync(filePath);
        return { fileName, filePath, createdAt: fileStats.birthtimeMs };
      })
      .sort((a, b) => a.createdAt - b.createdAt);

    while (historyFiles.length > 5) {
      const oldestFile = historyFiles.shift();
      if (!oldestFile) {
        break;
      }
      fs.unlinkSync(oldestFile.filePath);
    }
  }
}
