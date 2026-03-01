import simpleGit from "simple-git";

const GENERIC_MESSAGES = ["fix", "update", "changes", "asdf", "minor", "misc"];

export type GitMetrics = {
  commitCount: number;
  avgFilesPerCommit: number;
  testCommitCount: number;
  refactorCommitCount: number;
  genericCommitRatio: number;
  meaningfulCommitRatio: number;
};

function isGenericMessage(message: string): boolean {
  const normalized = message.trim().toLowerCase();
  return GENERIC_MESSAGES.includes(normalized);
}

function countFilesFromNumstat(output: string): number {
  // Each non-empty numstat line represents one file touched by the commit.
  return output
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .length;
}

export async function analyzeGitHistory(repoPath: string): Promise<GitMetrics> {
  const git = simpleGit(repoPath);
  const log = await git.log();
  const commits = log.all;

  if (commits.length === 0) {
    return {
      commitCount: 0,
      avgFilesPerCommit: 0,
      testCommitCount: 0,
      refactorCommitCount: 0,
      genericCommitRatio: 1,
      meaningfulCommitRatio: 0,
    };
  }

  let totalFilesTouched = 0;
  let testCommitCount = 0;
  let refactorCommitCount = 0;
  let genericCommitCount = 0;

  for (const commit of commits) {
    const message = (commit.message || "").toLowerCase();

    if (/(test|spec|jest|vitest|unit|integration)/i.test(message)) {
      testCommitCount += 1;
    }

    if (/(refactor|cleanup|restructure|rename)/i.test(message)) {
      refactorCommitCount += 1;
    }

    if (isGenericMessage(commit.message || "")) {
      genericCommitCount += 1;
    }

    // Use git numstat output for a lightweight per-commit file touch estimate.
    const numstat = await git.show(["--numstat", "--format=", commit.hash]);
    totalFilesTouched += countFilesFromNumstat(numstat);
  }

  const commitCount = commits.length;
  const avgFilesPerCommit = totalFilesTouched / commitCount;
  const genericCommitRatio = genericCommitCount / commitCount;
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
