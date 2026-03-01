import Groq from "groq-sdk";
import type { GitMetrics } from "./gitAnalyzer";
import type { RepoSummary } from "./repoSummary";

export type GroqEvaluation = {
  architecture_score: number;
  questions: string[];
};

export type GroqAnswerEvaluation = {
  reasoning_score: number;
  feedback: string;
};

const DEFAULT_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"];

function extractJsonObject(content: string): string {
  // Allow safe parsing even if the model includes wrapping text unexpectedly.
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Groq response did not contain valid JSON object boundaries.");
  }

  return content.slice(start, end + 1);
}

function normalizeScore(value: unknown): number {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return 0;
  return Math.max(0, Math.min(100, numeric));
}

async function runGroqPrompt(prompt: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Missing GROQ_API_KEY environment variable.");
  }

  const groq = new Groq({ apiKey });
  const preferredModel = process.env.GROQ_MODEL?.trim();
  const modelCandidates = preferredModel
    ? [preferredModel, ...DEFAULT_MODELS.filter((model) => model !== preferredModel)]
    : DEFAULT_MODELS;

  let lastError: unknown = null;
  let content = "";

  for (const model of modelCandidates) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
      });

      content = completion.choices?.[0]?.message?.content ?? "";
      if (content) {
        break;
      }
    } catch (error) {
      lastError = error;
    }
  }

  if (!content) {
    const fallbackMessage = "Groq returned an empty response.";
    if (lastError instanceof Error && lastError.message) {
      throw new Error(lastError.message);
    }
    throw new Error(fallbackMessage);
  }

  return content;
}

export async function evaluateWithGroq(
  gitMetrics: GitMetrics,
  repoSummary: RepoSummary,
): Promise<GroqEvaluation> {
  const prompt = `You are a senior engineering architect.

Here is a repository summary:

- Commit count: ${gitMetrics.commitCount}
- Average files per commit: ${gitMetrics.avgFilesPerCommit.toFixed(2)}
- Test commits: ${gitMetrics.testCommitCount}
- Refactor commits: ${gitMetrics.refactorCommitCount}
- Total files: ${repoSummary.totalFiles}
- Languages: ${repoSummary.primaryLanguages.join(", ") || "unknown"}
- Has tests: ${repoSummary.hasTestsFolder ? "Yes" : "No"}
- Has logging: ${repoSummary.hasLogging ? "Yes" : "No"}
- Has error handling: ${repoSummary.hasTryCatch ? "Yes" : "No"}

Evaluate:
1. Architecture quality (0–100)
2. Generate 5 technical interview questions specific to this repository.

Return ONLY valid JSON:
{
"architecture_score": number,
"questions": []
}`;

  const content = await runGroqPrompt(prompt);

  const jsonText = extractJsonObject(content);
  const parsed = JSON.parse(jsonText) as Partial<GroqEvaluation>;

  return {
    architecture_score: normalizeScore(parsed.architecture_score),
    questions: Array.isArray(parsed.questions)
      ? parsed.questions.map((question) => String(question)).slice(0, 5)
      : [],
  };
}

export async function evaluateAnswersWithGroq(
  questions: string[],
  answers: string[],
): Promise<GroqAnswerEvaluation> {
  const qaPairs = questions
    .map((question, index) => {
      const answer = answers[index] || "";
      return `Q${index + 1}: ${question}\nA${index + 1}: ${answer}`;
    })
    .join("\n\n");

  const prompt = `You are a senior engineering interviewer with expertise in detecting plagiarism and copy-pasted content.

Evaluate the candidate answers for:
1. Technical depth, correctness, clarity, and practical reasoning
2. **PLAGIARISM DETECTION**: Identify if answers are copy-pasted from AI tools, documentation, or generic sources

PLAGIARISM INDICATORS (heavily penalize if detected):
- Generic answers lacking repository-specific context
- Overly perfect formatting typical of ChatGPT/AI responses
- Bullet points or numbered lists with no personal insights
- Textbook definitions without practical application
- Answers that could apply to ANY codebase (not specific to this repo)
- Suspiciously comprehensive answers that don't reference the actual repository
- Use of phrases like "here are some ways", "in general", "typically", "consider the following"
- Lack of specific file names, patterns, or code references from the repository

SCORING GUIDELINES:
- 80-100: Original, thoughtful answers with repository-specific insights
- 60-79: Good technical answers but somewhat generic
- 40-59: Basic understanding but lacks depth or specificity
- 20-39: Clear signs of copy-paste or AI-generated content
- 0-19: Blatant plagiarism, completely generic, or irrelevant answers

Question and answer pairs:
${qaPairs}

Return ONLY valid JSON:
{
"reasoning_score": number (0-100, heavily penalize copy-pasted content),
"feedback": "short summary in 2-4 sentences, mention if plagiarism detected"
}`;

  const content = await runGroqPrompt(prompt);
  const jsonText = extractJsonObject(content);
  const parsed = JSON.parse(jsonText) as Partial<GroqAnswerEvaluation>;

  return {
    reasoning_score: normalizeScore(parsed.reasoning_score),
    feedback: typeof parsed.feedback === "string" ? parsed.feedback : "No feedback generated.",
  };
}
