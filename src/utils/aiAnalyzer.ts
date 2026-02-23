import fs from 'fs';
import path from 'path';
import type { FailureSummary } from './failureAnalyzer';

const AI_ANALYSIS_PATH = path.join('reports', 'ai-analysis.json');
const GLM_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

interface AIAnalysisResult {
  source: 'mock' | 'glm';
  rootCause: string;
  suggestion: string;
  originalError: string;
}

interface GlmMessage {
  content?: string;
}

interface GlmChoice {
  message?: GlmMessage;
}

interface GlmResponse {
  error?: unknown;
  choices?: GlmChoice[];
}

function buildMockAnalysis(originalError: string): AIAnalysisResult {
  if (originalError.includes('toHaveURL')) {
    return {
      source: 'mock',
      rootCause: 'Navigation assertion failed. Page did not reach expected URL.',
      suggestion: 'Check login credentials or ensure redirect happens before assertion.',
      originalError,
    };
  }

  if (originalError.includes('Timeout')) {
    return {
      source: 'mock',
      rootCause: 'Element or navigation timeout.',
      suggestion: 'Increase timeout or verify page state before assertion.',
      originalError,
    };
  }

  return {
    source: 'mock',
    rootCause: 'Test assertion failed.',
    suggestion: 'Review failing expectation and application behavior.',
    originalError,
  };
}

function writeAnalysis(result: AIAnalysisResult): void {
  const outputDir = path.dirname(AI_ANALYSIS_PATH);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  fs.writeFileSync(AI_ANALYSIS_PATH, JSON.stringify(result, null, 2), 'utf-8');
}

function parseGlmContent(content: string): { rootCause: string; suggestion: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content) as unknown;
  } catch {
    return {
      rootCause: 'AI analysis generated.',
      suggestion: content.trim() || 'Review AI output for next steps.',
    };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return {
      rootCause: 'AI analysis generated.',
      suggestion: content.trim() || 'Review AI output for next steps.',
    };
  }

  const record = parsed as Record<string, unknown>;
  const rootCause = typeof record.rootCause === 'string' ? record.rootCause : 'AI analysis generated.';
  const suggestion =
    typeof record.suggestion === 'string' ? record.suggestion : 'Review AI output for next steps.';

  return { rootCause, suggestion };
}

/*
Option A (Failure Explainer) was selected over Option B (Flaky Test Classifier)
because it provides immediate developer value during active failure triage.
It integrates directly into the regression triage workflow by turning a failing
test signal into actionable root-cause guidance at analysis time.
This reduces debugging time per failure and demonstrates practical AI
augmentation embedded inside the test framework execution pipeline.
*/
export async function generateAIAnalysis(summary: FailureSummary): Promise<void> {
  const firstTest = summary.uniqueTests[0] ?? '';
  const firstError = summary.cleanedErrors[0] ?? '';
  const fallbackResult = buildMockAnalysis(firstError);
  const apiKey = process.env.GLM_API_KEY;

  if (!apiKey) {
    writeAnalysis(fallbackResult);
    return;
  }

  const prompt = `Analyze this Playwright failure and provide likely root cause, confidence, and next debugging steps.
Test: ${firstTest}
Error: ${firstError}

Respond as JSON:
{
  "rootCause": "string",
  "suggestion": "string"
}`;

  try {
    const response = await fetch(GLM_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'glm-4.5',
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      writeAnalysis(fallbackResult);
      return;
    }

    const data = (await response.json()) as GlmResponse;
    if (data.error) {
      writeAnalysis(fallbackResult);
      return;
    }

    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      writeAnalysis(fallbackResult);
      return;
    }

    const glmParsed = parseGlmContent(content);
    const glmResult: AIAnalysisResult = {
      source: 'glm',
      rootCause: glmParsed.rootCause,
      suggestion: glmParsed.suggestion,
      originalError: firstError,
    };
    writeAnalysis(glmResult);
  } catch {
    writeAnalysis(fallbackResult);
  }
}
