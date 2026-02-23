import { analyzeFailures, writeFailureSummary } from '../utils/failureAnalyzer';
import { generateAIAnalysis } from '../utils/aiAnalyzer';

interface CliOptions {
  writeJson: boolean;
  writeHistory: boolean;
  writeMarkdown: boolean;
  useAI: boolean;
}

function parseCliOptions(argv: string[]): CliOptions {
  const hasJsonOnly = argv.includes('--json-only');
  const hasMdOnly = argv.includes('--md-only');

  if (hasJsonOnly && hasMdOnly) {
    return {
      writeJson: true,
      writeHistory: false,
      writeMarkdown: true,
      useAI: argv.includes('--ai'),
    };
  }

  if (hasJsonOnly) {
    return {
      writeJson: true,
      writeHistory: false,
      writeMarkdown: false,
      useAI: argv.includes('--ai'),
    };
  }

  if (hasMdOnly) {
    return {
      writeJson: false,
      writeHistory: false,
      writeMarkdown: true,
      useAI: argv.includes('--ai'),
    };
  }

  return {
    writeJson: true,
    writeHistory: !argv.includes('--no-history'),
    writeMarkdown: true,
    useAI: argv.includes('--ai'),
  };
}

async function run(): Promise<void> {
  const cliOptions = parseCliOptions(process.argv.slice(2));
  console.log("Runner started");
  const summary = analyzeFailures();
  console.log("Summary computed:", summary);
  writeFailureSummary(summary, cliOptions);

  if (cliOptions.useAI && summary.totalFailures > 0) {
    await generateAIAnalysis(summary);
  }

  console.log("Failure summary generated at reports/failure-summary.json");
}

void run();
