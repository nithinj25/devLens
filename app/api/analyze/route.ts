import { NextRequest, NextResponse } from "next/server";
import type { GitMetrics } from "@/lib/gitAnalyzer";
import { evaluateWithGroq } from "@/lib/groqClient";
import type { RepoSummary } from "@/lib/repoSummary";
import { computeEvolutionScore } from "@/lib/scoring";

export const runtime = "nodejs";

type AnalyzeRequest = { repoUrl?: string };

type GitHubRepoRef = {
  owner: string;
  repo: string;
};

type GitHubCommitListItem = {
  sha: string;
  commit?: {
    message?: string;
  };
};

type GitHubCommitDetail = {
  files?: Array<{ filename?: string }>;
};

type GitHubRepoInfo = {
  default_branch: string;
  private: boolean;
};

type GitHubTreeResponse = {
  tree?: Array<{
    path?: string;
    type?: string;
  }>;
};

const GENERIC_MESSAGES = new Set(["fix", "update", "changes", "asdf", "minor", "misc"]);
const TEXT_FILE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".py",
  ".java",
  ".cs",
  ".go",
  ".rs",
  ".php",
  ".rb",
  ".swift",
  ".kt",
  ".json",
  ".yml",
  ".yaml",
  ".toml",
  ".md",
  ".sql",
]);

const DATABASE_REGEX = /\b(sql|prisma|mongoose|sequelize|typeorm|knex|postgres|mysql|sqlite|mongodb|redis)\b/i;
const LOGGING_REGEX = /\b(console\.log|logger\.|winston|pino|bunyan|log4j|slf4j)\b/i;
const TRYCATCH_REGEX = /\btry\s*\{|catch\s*\(/i;

function parseGitHubRepo(value: string): GitHubRepoRef | null {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "github.com") {
      return null;
    }

    const segments = parsed.pathname
      .split("/")
      .map((segment) => segment.trim())
      .filter(Boolean);

    if (segments.length < 2) {
      return null;
    }

    const owner = segments[0];
    const repo = segments[1].replace(/\.git$/i, "");

    if (!owner || !repo) {
      return null;
    }

    return { owner, repo };
  } catch {
    return null;
  }
}

function getGitHubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "devlens-analyzer",
  };

  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function getFileExtension(filePath: string): string {
  const fileName = filePath.split("/").pop() ?? "";
  const dotIndex = fileName.lastIndexOf(".");
  return dotIndex === -1 ? "(no-ext)" : fileName.slice(dotIndex).toLowerCase();
}

function parseLastPageFromLink(linkHeader: string | null): number | null {
  if (!linkHeader) return null;

  const lastMatch = linkHeader.match(/<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="last"/i);
  if (!lastMatch) return null;

  const page = Number(lastMatch[1]);
  return Number.isFinite(page) && page > 0 ? page : null;
}

async function fetchJson<T>(url: string): Promise<{ data: T; headers: Headers }> {
  const response = await fetch(url, {
    headers: getGitHubHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    let details = `${response.status} ${response.statusText}`;
    try {
      const parsed = (await response.json()) as { message?: string };
      if (parsed.message) {
        details = parsed.message;
      }
    } catch {
      // no-op: keep default details
    }
    throw new Error(details);
  }

  const data = (await response.json()) as T;
  return { data, headers: response.headers };
}

async function buildGitMetrics(repoRef: GitHubRepoRef): Promise<GitMetrics> {
  const perPage = 100;
  const commitsUrl = `https://api.github.com/repos/${repoRef.owner}/${repoRef.repo}/commits?per_page=${perPage}`;
  const { data: commits, headers } = await fetchJson<GitHubCommitListItem[]>(commitsUrl);

  if (!Array.isArray(commits) || commits.length === 0) {
    return {
      commitCount: 0,
      avgFilesPerCommit: 0,
      testCommitCount: 0,
      refactorCommitCount: 0,
      genericCommitRatio: 1,
      meaningfulCommitRatio: 0,
    };
  }

  const lastPage = parseLastPageFromLink(headers.get("link"));
  const commitCount = lastPage ? lastPage * perPage : commits.length;

  let testCommitCount = 0;
  let refactorCommitCount = 0;
  let genericCommitCount = 0;

  for (const commit of commits) {
    const message = (commit.commit?.message ?? "").trim();
    const normalized = message.toLowerCase();

    if (/(test|spec|jest|vitest|unit|integration)/i.test(normalized)) {
      testCommitCount += 1;
    }
    if (/(refactor|cleanup|restructure|rename)/i.test(normalized)) {
      refactorCommitCount += 1;
    }
    if (GENERIC_MESSAGES.has(normalized)) {
      genericCommitCount += 1;
    }
  }

  const sampledCommits = commits.slice(0, 20);
  let totalFilesTouched = 0;

  for (const commit of sampledCommits) {
    if (!commit.sha) continue;
    try {
      const detailUrl = `https://api.github.com/repos/${repoRef.owner}/${repoRef.repo}/commits/${commit.sha}`;
      const { data: detail } = await fetchJson<GitHubCommitDetail>(detailUrl);
      totalFilesTouched += Array.isArray(detail.files) ? detail.files.length : 0;
    } catch {
      continue;
    }
  }

  const avgFilesPerCommit = sampledCommits.length > 0 ? totalFilesTouched / sampledCommits.length : 0;
  const genericCommitRatio = commits.length > 0 ? genericCommitCount / commits.length : 1;
  const meaningfulCommitRatio = 1 - genericCommitRatio;

  return {
    commitCount,
    avgFilesPerCommit,
    testCommitCount,
    refactorCommitCount,
    genericCommitRatio,
    meaningfulCommitRatio,
  };
}

async function buildRepoSummary(repoRef: GitHubRepoRef, defaultBranch: string): Promise<RepoSummary> {
  const treeUrl = `https://api.github.com/repos/${repoRef.owner}/${repoRef.repo}/git/trees/${encodeURIComponent(defaultBranch)}?recursive=1`;
  const { data: treeResponse } = await fetchJson<GitHubTreeResponse>(treeUrl);

  const blobs = (treeResponse.tree ?? []).filter(
    (node) => node.type === "blob" && typeof node.path === "string",
  ) as Array<{ path: string; type: string }>;

  const languageCount = new Map<string, number>();
  let hasTestsFolder = false;

  for (const blob of blobs) {
    const extension = getFileExtension(blob.path);
    languageCount.set(extension, (languageCount.get(extension) ?? 0) + 1);

    if (!hasTestsFolder && /(^|\/)(test|tests)(\/|$)/i.test(blob.path)) {
      hasTestsFolder = true;
    }
  }

  const primaryLanguages = [...languageCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([extension]) => extension);

  const textPaths = blobs
    .map((blob) => blob.path)
    .filter((filePath) => TEXT_FILE_EXTENSIONS.has(getFileExtension(filePath)))
    .slice(0, 30);

  let hasLogging = false;
  let hasTryCatch = false;
  let hasDatabaseKeywords = false;

  for (const filePath of textPaths) {
    try {
      const rawUrl = `https://raw.githubusercontent.com/${repoRef.owner}/${repoRef.repo}/${encodeURIComponent(defaultBranch)}/${filePath}`;
      const response = await fetch(rawUrl, { cache: "no-store" });
      if (!response.ok) continue;

      const content = await response.text();
      if (!hasLogging && LOGGING_REGEX.test(content)) {
        hasLogging = true;
      }
      if (!hasTryCatch && TRYCATCH_REGEX.test(content)) {
        hasTryCatch = true;
      }
      if (!hasDatabaseKeywords && DATABASE_REGEX.test(content)) {
        hasDatabaseKeywords = true;
      }

      if (hasLogging && hasTryCatch && hasDatabaseKeywords) {
        break;
      }
    } catch {
      continue;
    }
  }

  return {
    totalFiles: blobs.length,
    primaryLanguages,
    hasTestsFolder,
    hasLogging,
    hasTryCatch,
    hasDatabaseKeywords,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AnalyzeRequest;
    const repoUrl = body.repoUrl?.trim();

    if (!repoUrl) {
      return NextResponse.json({ error: "repoUrl is required." }, { status: 400 });
    }

    const repoRef = parseGitHubRepo(repoUrl);
    if (!repoRef) {
      return NextResponse.json(
        { error: "repoUrl must be a valid https://github.com/owner/repo URL." },
        { status: 400 },
      );
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "Server is missing GROQ_API_KEY. Add it in .env.local and restart dev server." },
        { status: 500 },
      );
    }

    try {
      const repoInfoUrl = `https://api.github.com/repos/${repoRef.owner}/${repoRef.repo}`;
      const { data: repoInfo } = await fetchJson<GitHubRepoInfo>(repoInfoUrl);

      if (repoInfo.private) {
        return NextResponse.json(
          { error: "Private repositories are not supported. Please use a public GitHub repository." },
          { status: 400 },
        );
      }

      const [gitMetrics, repoSummary] = await Promise.all([
        buildGitMetrics(repoRef),
        buildRepoSummary(repoRef, repoInfo.default_branch),
      ]);

      const { evolutionScore } = computeEvolutionScore(gitMetrics);
      const groqResult = await evaluateWithGroq(gitMetrics, repoSummary);

      return NextResponse.json({
        evolution_score: evolutionScore,
        architecture_score: groqResult.architecture_score,
        questions: groqResult.questions,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to analyze repository.";

      if (/not found/i.test(message)) {
        return NextResponse.json(
          { error: "Repository not found. Check the URL and ensure it is public." },
          { status: 400 },
        );
      }

      if (/api rate limit exceeded/i.test(message)) {
        return NextResponse.json(
          {
            error:
              "GitHub API rate limit reached. Retry in a few minutes, or set GITHUB_TOKEN in Vercel for higher limits.",
          },
          { status: 429 },
        );
      }

      return NextResponse.json(
        { error: `Repository analysis failed: ${message}` },
        { status: 502 },
      );
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
