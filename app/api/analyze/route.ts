import { promises as fs } from "fs";
import os from "os";
import path from "path";
import simpleGit from "simple-git";
import { NextRequest, NextResponse } from "next/server";
import { analyzeGitHistory } from "@/lib/gitAnalyzer";
import { evaluateWithGroq } from "@/lib/groqClient";
import { generateRepoSummary } from "@/lib/repoSummary";
import { computeEvolutionScore } from "@/lib/scoring";

export const runtime = "nodejs";

type AnalyzeRequest = {
  repoUrl?: string;
};

function isErrnoError(error: unknown): error is NodeJS.ErrnoException {
  return typeof error === "object" && error !== null && "code" in error;
}

function isValidGitHubUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.toLowerCase() === "github.com";
  } catch {
    return false;
  }
}

async function safeCleanup(directoryPath: string): Promise<void> {
  const maxAttempts = 6;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await fs.rm(directoryPath, { recursive: true, force: true });
      return;
    } catch (error) {
      const isLastAttempt = attempt === maxAttempts;
      const isBusyError =
        isErrnoError(error) &&
        (error.code === "EBUSY" || error.code === "ENOTEMPTY" || error.code === "EPERM");

      if (isLastAttempt || !isBusyError) {
        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
    }
  }
}

export async function POST(request: NextRequest) {
  let clonePath = "";

  try {
    const body = (await request.json()) as AnalyzeRequest;
    const repoUrl = body.repoUrl?.trim();

    if (!repoUrl) {
      return NextResponse.json({ error: "repoUrl is required." }, { status: 400 });
    }

    if (!isValidGitHubUrl(repoUrl)) {
      return NextResponse.json(
        { error: "repoUrl must be a valid https://github.com URL." },
        { status: 400 },
      );
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "Server is missing GROQ_API_KEY. Add it in .env.local and restart dev server." },
        { status: 500 },
      );
    }

    // Clone repositories into OS temp storage to keep workspace clean.
    const tempBase = path.join(os.tmpdir(), "devlens");
    await fs.mkdir(tempBase, { recursive: true });

    clonePath = await fs.mkdtemp(path.join(tempBase, "repo-"));

    const git = simpleGit();
    try {
      await git.clone(repoUrl, clonePath, ["--depth", "200"]);
    } catch {
      return NextResponse.json(
        {
          error:
            "Unable to clone repository. Ensure the repo exists, is public, and the URL is correct.",
        },
        { status: 400 },
      );
    }

    // Compute rule-based metrics from repository history and codebase content.
    const gitMetrics = await analyzeGitHistory(clonePath);
    const repoSummary = await generateRepoSummary(clonePath);
    const { evolutionScore } = computeEvolutionScore(gitMetrics);

    const groqResult = await evaluateWithGroq(gitMetrics, repoSummary);

    return NextResponse.json({
      evolution_score: evolutionScore,
      architecture_score: groqResult.architecture_score,
      questions: groqResult.questions,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (clonePath) {
      await safeCleanup(clonePath);
    }
  }
}
