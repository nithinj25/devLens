import { promises as fs } from "fs";
import path from "path";

export type RepoSummary = {
  totalFiles: number;
  primaryLanguages: string[];
  hasTestsFolder: boolean;
  hasLogging: boolean;
  hasTryCatch: boolean;
  hasDatabaseKeywords: boolean;
};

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

const IGNORE_FOLDERS = new Set([".git", "node_modules", "dist", "build", ".next", "out", "coverage"]);

const DATABASE_REGEX = /\b(sql|prisma|mongoose|sequelize|typeorm|knex|postgres|mysql|sqlite|mongodb|redis)\b/i;
const LOGGING_REGEX = /\b(console\.log|logger\.|winston|pino|bunyan|log4j|slf4j)\b/i;
const TRYCATCH_REGEX = /\btry\s*\{|catch\s*\(/i;

async function walkDirectory(directoryPath: string): Promise<string[]> {
  const entries = await fs.readdir(directoryPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory()) {
      if (!IGNORE_FOLDERS.has(entry.name.toLowerCase())) {
        files.push(...(await walkDirectory(fullPath)));
      }
      continue;
    }

    files.push(fullPath);
  }

  return files;
}

export async function generateRepoSummary(repoPath: string): Promise<RepoSummary> {
  // Recursively collect files and apply text heuristics only (no AST parsing).
  const allFiles = await walkDirectory(repoPath);

  const languageCount = new Map<string, number>();
  let hasLogging = false;
  let hasTryCatch = false;
  let hasDatabaseKeywords = false;

  for (const filePath of allFiles) {
    const extension = path.extname(filePath).toLowerCase();
    languageCount.set(extension || "(no-ext)", (languageCount.get(extension || "(no-ext)") || 0) + 1);

    if (!TEXT_FILE_EXTENSIONS.has(extension)) {
      continue;
    }

    try {
      const content = await fs.readFile(filePath, "utf8");

      if (!hasLogging && LOGGING_REGEX.test(content)) {
        hasLogging = true;
      }

      if (!hasTryCatch && TRYCATCH_REGEX.test(content)) {
        hasTryCatch = true;
      }

      if (!hasDatabaseKeywords && DATABASE_REGEX.test(content)) {
        hasDatabaseKeywords = true;
      }
    } catch {
      continue;
    }
  }

  const primaryLanguages = [...languageCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([extension]) => extension);

  const hasTestsFolder = allFiles.some((filePath) => {
    const normalized = filePath.toLowerCase();
    return normalized.includes(`${path.sep}test${path.sep}`) || normalized.includes(`${path.sep}tests${path.sep}`);
  });

  return {
    totalFiles: allFiles.length,
    primaryLanguages,
    hasTestsFolder,
    hasLogging,
    hasTryCatch,
    hasDatabaseKeywords,
  };
}
