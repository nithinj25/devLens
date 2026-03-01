import type { GitMetrics } from "./gitAnalyzer";

export type EvolutionScoreBreakdown = {
  evolutionScore: number;
};

export function computeEvolutionScore(metrics: GitMetrics): EvolutionScoreBreakdown {
  let score = 0;

  // Rule-based evolution scoring from commit behavior heuristics.
  if (metrics.commitCount > 10) score += 20;
  if (metrics.avgFilesPerCommit < 5) score += 20;
  if (metrics.refactorCommitCount > 0) score += 20;
  if (metrics.testCommitCount > 0) score += 20;
  if (metrics.meaningfulCommitRatio > 0.6) score += 20;

  const evolutionScore = Math.max(0, Math.min(100, score));

  return { evolutionScore };
}

export function computeFinalScore(
  evolutionScore: number,
  architectureScore: number,
  reasoningScore: number,
): number {
  const finalScore = evolutionScore * 0.4 + architectureScore * 0.3 + reasoningScore * 0.3;
  return Number(finalScore.toFixed(2));
}

export function getVerdict(finalScore: number): "HUMAN VERIFIED" | "AI-PASTE DETECTED" {
  // Stricter threshold: scores below 70 indicate likely plagiarism, AI-generated, or copy-pasted content
  return finalScore >= 70 ? "HUMAN VERIFIED" : "AI-PASTE DETECTED";
}
