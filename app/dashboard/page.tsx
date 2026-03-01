"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";

type AnalyzeResponse = {
  evolution_score: number;
  architecture_score: number;
  questions: string[];
};

type EvaluationResponse = {
  reasoning_score: number;
  final_score: number;
  verdict: "HUMAN VERIFIED" | "AI-PASTE DETECTED";
  feedback: string;
};

// Utility functions
function getScoreLabel(score: number): { text: string; color: string } {
  if (score >= 80) return { text: "✓ Excellent", color: "emerald" };
  if (score >= 60) return { text: "✓ Strong", color: "cyan" };
  if (score >= 40) return { text: "⚠ Average", color: "amber" };
  return { text: "⚠ Below Average", color: "red" };
}

function getLetterGrade(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function getScoreColor(score: number): string {
  if (score >= 80) return "emerald";
  if (score >= 60) return "cyan";
  if (score >= 40) return "amber";
  return "red";
}

function ScoreBar({ label, value, color }: { label: string; value: number; color: string }) {
  const bounded = Math.max(0, Math.min(100, value));
  const colorClasses: Record<string, { bg: string; text: string; glow: string }> = {
    cyan: { bg: "bg-cyan-500", text: "text-cyan-400", glow: "shadow-cyan-500/20" },
    purple: { bg: "bg-purple-500", text: "text-purple-400", glow: "shadow-purple-500/20" },
    orange: { bg: "bg-orange-500", text: "text-orange-400", glow: "shadow-orange-500/20" },
    emerald: { bg: "bg-emerald-500", text: "text-emerald-400", glow: "shadow-emerald-500/20" },
    amber: { bg: "bg-amber-500", text: "text-amber-400", glow: "shadow-amber-500/20" },
    red: { bg: "bg-red-500", text: "text-red-400", glow: "shadow-red-500/20" },
  };

  const styles = colorClasses[color] || colorClasses.cyan;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-300">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`font-bold ${styles.text}`}>{bounded}</span>
          <span className="text-xs text-slate-500">/ 100</span>
        </div>
      </div>
      <div className="h-3 w-full rounded-full bg-slate-700/50 overflow-hidden relative">
        <div
          className={`h-3 rounded-full ${styles.bg} transition-all duration-500 shadow-lg ${styles.glow}`}
          style={{ width: `${bounded}%` }}
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={bounded}
          aria-label={label}
        />
      </div>
    </div>
  );
}

function StepPill({
  index,
  label,
  active,
  done,
}: {
  index: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
        done
          ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
          : active
            ? "border-indigo-400/40 bg-indigo-500/10 text-indigo-200"
            : "border-slate-600 bg-slate-800 text-slate-300"
      }`}
    >
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px]">
        {index}
      </span>
      {label}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
          <p className="text-sm text-slate-300">Loading dashboard...</p>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [evaluation, setEvaluation] = useState<EvaluationResponse | null>(null);
  const [evaluationLoading, setEvaluationLoading] = useState(false);
  const [evaluationError, setEvaluationError] = useState("");
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [startTime] = useState(Date.now());
  const [elapsedTime, setElapsedTime] = useState(0);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [showScoreAnimation, setShowScoreAnimation] = useState(false);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  // Auto-save to localStorage
  useEffect(() => {
    if (Object.keys(answers).length > 0) {
      localStorage.setItem("devlens-answers", JSON.stringify(answers));
      setLastSaved("Draft saved");
      const timer = setTimeout(() => setLastSaved(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [answers]);

  // Load saved answers
  useEffect(() => {
    const saved = localStorage.getItem("devlens-answers");
    if (saved) {
      try {
        setAnswers(JSON.parse(saved));
      } catch {
        // Ignore parse errors
      }
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Tab" && !e.shiftKey && e.target instanceof HTMLTextAreaElement) {
        e.preventDefault();
        moveQuestion("next");
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (allAnswered && !evaluationLoading) {
          handleEvaluateAnswers();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const result = useMemo<AnalyzeResponse | null>(() => {
    const encoded = searchParams?.get("data");
    if (!encoded) return null;

    try {
      return JSON.parse(decodeURIComponent(encoded)) as AnalyzeResponse;
    } catch {
      return null;
    }
  }, [searchParams]);

  // Extract repo name from URL if available
  const repoName = useMemo(() => {
    const encoded = searchParams?.get("repo");
    if (encoded) return decodeURIComponent(encoded);
    return null;
  }, [searchParams]);

  if (!result) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
        <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center shadow-sm">
          <p className="text-sm text-slate-300">No analysis data found.</p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Back to analyzer
          </Link>
        </div>
      </main>
    );
  }

  const finalScore = evaluation ? Math.round(evaluation.final_score) : null;
  const scoreRing = finalScore 
    ? `conic-gradient(${getScoreColor(finalScore) === 'emerald' ? '#10b981' : getScoreColor(finalScore) === 'cyan' ? '#06b6d4' : getScoreColor(finalScore) === 'amber' ? '#f59e0b' : '#ef4444'} ${finalScore * 3.6}deg, #334155 0deg)`
    : "conic-gradient(#334155 0deg, #334155 360deg)";
  const answeredCount = result.questions.filter((_, index) => (answers[index] || "").trim().length > 0).length;
  const allAnswered = answeredCount === result.questions.length && result.questions.length > 0;
  const completionPercent =
    result.questions.length === 0 ? 0 : Math.round((answeredCount / result.questions.length) * 100);
  const currentQuestion = result.questions[activeQuestionIndex] || "";
  const currentAnswer = answers[activeQuestionIndex] || "";
  const charCount = currentAnswer.length;
  const minChars = 50;
  const goodChars = 150;
  const answerQuality = charCount < minChars ? "short" : charCount < goodChars ? "good" : "detailed";

  // Format elapsed time
  const minutes = Math.floor(elapsedTime / 60);
  const seconds = elapsedTime % 60;
  const timeString = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  async function handleEvaluateAnswers() {
    if (!result) {
      return;
    }

    setEvaluationError("");
    setEvaluationLoading(true);

    try {
      const answerList = result.questions.map((_, index) => (answers[index] || "").trim());

      const response = await fetch("/api/evaluate-answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evolution_score: result.evolution_score,
          architecture_score: result.architecture_score,
          questions: result.questions,
          answers: answerList,
        }),
      });

      const data = (await response.json()) as EvaluationResponse | { error: string };

      if (!response.ok) {
        throw new Error("error" in data ? data.error : "Failed to evaluate answers.");
      }

      setEvaluation(data as EvaluationResponse);
      setShowScoreAnimation(true);
      localStorage.removeItem("devlens-answers"); // Clear saved answers
    } catch (error) {
      setEvaluationError(error instanceof Error ? error.message : "Failed to evaluate answers.");
    } finally {
      setEvaluationLoading(false);
    }
  }

  function updateAnswer(index: number, value: string) {
    setAnswers((previous) => ({ ...previous, [index]: value }));
    setEvaluation(null);
    setEvaluationError("");
  }

  function moveQuestion(direction: "next" | "prev") {
    if (!result) {
      return;
    }

    if (direction === "next") {
      setActiveQuestionIndex((previous) => Math.min(result.questions.length - 1, previous + 1));
      return;
    }
    setActiveQuestionIndex((previous) => Math.max(0, previous - 1));
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 sm:py-10">
      <div className="mx-auto w-full max-w-7xl rounded-3xl border border-slate-700/70 bg-slate-900/95 p-5 shadow-2xl sm:p-8">
        {/* Header with Progress and Timer */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <StepPill index={1} label="Repo analyzed" active={!evaluation} done />
            <StepPill index={2} label="Answer questions" active={!evaluation} done={allAnswered} />
            <StepPill index={3} label="Final dashboard" active={!!evaluation} done={!!evaluation} />
          </div>
          
          <div className="flex items-center gap-3">
            {/* Timer */}
            <div className="flex items-center gap-2 rounded-full border border-slate-600 bg-slate-800 px-3 py-1.5">
              <span className="text-xs text-slate-400">⏱</span>
              <span className="text-xs font-mono font-semibold text-white">{timeString}</span>
            </div>
            
            {/* Auto-save indicator */}
            {lastSaved && (
              <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 animate-fade-in">
                <span>✓</span>
                <span>{lastSaved}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Assessment Workspace</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl" style={{ fontFamily: 'Syne, sans-serif' }}>
              DevLens Dashboard
            </h1>
            {repoName && (
              <p className="mt-1.5 text-sm text-slate-400">
                Analyzing: <a href={`https://github.com/${repoName}`} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:text-indigo-300 underline">{repoName}</a>
              </p>
            )}
            <p className="mt-1 text-sm text-slate-300">Submit all answers to unlock final score and verdict.</p>
            
            {/* Keyboard shortcuts hint */}
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
              <span className="rounded border border-slate-700 bg-slate-800/50 px-2 py-0.5 font-mono">Tab</span>
              <span>Next question</span>
              <span className="text-slate-600">•</span>
              <span className="rounded border border-slate-700 bg-slate-800/50 px-2 py-0.5 font-mono">Ctrl+Enter</span>
              <span>Submit</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Time estimate */}
            <div className="rounded-lg border border-slate-700/50 bg-slate-800/40 px-3 py-2 text-center">
              <div className="text-xs text-slate-400">Avg completion</div>
              <div className="text-lg font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>8 min</div>
            </div>
            
            {evaluation ? (
              <span
                className={`inline-flex w-fit items-center rounded-full px-4 py-2 text-xs font-semibold ${
                  evaluation.verdict === "HUMAN VERIFIED"
                    ? "border border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-lg shadow-emerald-500/20"
                    : "border border-amber-400/60 bg-amber-500/20 text-amber-200 shadow-lg shadow-amber-500/20"
                }`}
              >
                {evaluation.verdict}
              </span>
            ) : (
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-xs font-semibold text-indigo-200 animate-pulse-glow">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
                </span>
                Awaiting answer evaluation
              </span>
            )}
          </div>
        </div>

        {/* Enhanced Score Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {/* Evolution Score */}
          <div className={`rounded-2xl border p-5 relative overflow-hidden transition-all duration-300 ${
            result.evolution_score >= 60 
              ? 'border-cyan-500/30 bg-gradient-to-br from-cyan-900/20 to-slate-800/60 shadow-lg shadow-cyan-500/10' 
              : 'border-slate-700 bg-slate-800/60'
          }`}>
            {/* Background glow */}
            <div className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl ${
              result.evolution_score >= 60 ? 'bg-cyan-500/20' : 'bg-slate-500/10'
            }`} />
            
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Evolution</p>
                <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                  result.evolution_score >= 60 ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-700 text-slate-400'
                }`}>
                  {getScoreLabel(result.evolution_score).text}
                </span>
              </div>
              
              <div className="mt-3 flex items-end gap-3">
                <p className="text-4xl font-bold text-cyan-400" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {result.evolution_score}
                </p>
                
                {/* Mini arc indicator */}
                <div className="mb-2 h-8 w-16">
                  <svg viewBox="0 0 100 50" className="w-full h-full">
                    <path
                      d="M 10 40 Q 50 10, 90 40"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 10 40 Q 50 10, 90 40"
                      fill="none"
                      stroke="#06b6d4"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray="120"
                      strokeDashoffset={120 - (120 * result.evolution_score) / 100}
                      className="transition-all duration-1000"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Architecture Score */}
          <div className={`rounded-2xl border p-5 relative overflow-hidden transition-all duration-300 ${
            result.architecture_score >= 60 
              ? 'border-purple-500/30 bg-gradient-to-br from-purple-900/20 to-slate-800/60 shadow-lg shadow-purple-500/10' 
              : 'border-slate-700 bg-slate-800/60'
          }`}>
            <div className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl ${
              result.architecture_score >= 60 ? 'bg-purple-500/20' : 'bg-slate-500/10'
            }`} />
            
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Architecture</p>
                <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                  result.architecture_score >= 60 ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-700 text-slate-400'
                }`}>
                  {getScoreLabel(result.architecture_score).text}
                </span>
              </div>
              
              <div className="mt-3 flex items-end gap-3">
                <p className="text-4xl font-bold text-purple-400" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {result.architecture_score}
                </p>
                
                <div className="mb-2 h-8 w-16">
                  <svg viewBox="0 0 100 50" className="w-full h-full">
                    <path
                      d="M 10 40 Q 50 10, 90 40"
                      fill="none"
                      stroke="#334155"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 10 40 Q 50 10, 90 40"
                      fill="none"
                      stroke="#a855f7"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray="120"
                      strokeDashoffset={120 - (120 * result.architecture_score) / 100}
                      className="transition-all duration-1000"
                    />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* Reasoning Score */}
          <div className={`rounded-2xl border p-5 relative overflow-hidden transition-all duration-300 ${
            evaluation && evaluation.reasoning_score >= 60 
              ? 'border-orange-500/30 bg-gradient-to-br from-orange-900/20 to-slate-800/60 shadow-lg shadow-orange-500/10' 
              : 'border-slate-700 bg-slate-800/60'
          }`}>
            <div className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-3xl ${
              evaluation && evaluation.reasoning_score >= 60 ? 'bg-orange-500/20' : 'bg-slate-500/10'
            }`} />
            
            <div className="relative">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Reasoning</p>
                {evaluation && (
                  <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                    evaluation.reasoning_score >= 60 ? 'bg-orange-500/20 text-orange-300' : 'bg-slate-700 text-slate-400'
                  }`}>
                    {getScoreLabel(evaluation.reasoning_score).text}
                  </span>
                )}
              </div>
              
              <div className="mt-3 flex items-end gap-3">
                <p className={`text-4xl font-bold ${evaluation ? 'text-orange-400' : 'text-slate-600'}`} style={{ fontFamily: 'Syne, sans-serif' }}>
                  {evaluation ? evaluation.reasoning_score : "-"}
                </p>
                
                {evaluation && (
                  <div className="mb-2 h-8 w-16">
                    <svg viewBox="0 0 100 50" className="w-full h-full">
                      <path
                        d="M 10 40 Q 50 10, 90 40"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 40 Q 50 10, 90 40"
                        fill="none"
                        stroke="#fb923c"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="120"
                        strokeDashoffset={120 - (120 * evaluation.reasoning_score) / 100}
                        className="transition-all duration-1000"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
          {/* Enhanced Question Workspace */}
          <div className="rounded-2xl border border-slate-700 bg-slate-800/40 p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>Question Workspace</h2>
              <span className="rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-200">
                {answeredCount}/{result.questions.length} answered
              </span>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-slate-400">Progress</span>
                <span className="font-semibold text-white">{completionPercent}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-slate-700/50 overflow-hidden relative">
                <div 
                  className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 shadow-lg shadow-indigo-500/30" 
                  style={{ width: `${completionPercent}%` }} 
                />
              </div>
            </div>

            {/* Question chips with checkmarks */}
            <div className="mt-5 flex flex-wrap gap-2">
              {result.questions.map((_, index) => {
                const answered = (answers[index] || "").trim().length > 0;
                const active = activeQuestionIndex === index;

                return (
                  <button
                    key={`q-chip-${index}`}
                    onClick={() => setActiveQuestionIndex(index)}
                    className={`group relative inline-flex h-10 w-10 items-center justify-center rounded-full border text-xs font-bold transition-all duration-300 ${
                      active
                        ? "border-indigo-400 bg-indigo-500/30 text-white ring-4 ring-indigo-500/20 scale-110"
                        : answered
                          ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:scale-105"
                          : "border-slate-600 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:border-slate-500"
                    }`}
                    aria-label={`Question ${index + 1}`}
                  >
                    {answered && !active ? (
                      <span className="text-emerald-400">✓</span>
                    ) : (
                      <span>{index + 1}</span>
                    )}
                    {active && (
                      <span className="absolute -inset-0.5 rounded-full bg-indigo-500/20 animate-ping" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Question card */}
            <div className="mt-5 rounded-xl border border-slate-700 bg-gradient-to-br from-slate-900 to-slate-800 p-5 shadow-lg">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500/20 text-sm font-bold">
                    {activeQuestionIndex + 1}
                  </span>
                  Question {activeQuestionIndex + 1} of {result.questions.length}
                </p>
                {(answers[activeQuestionIndex] || "").trim().length > 0 ? (
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    ✓ Answered
                  </span>
                ) : (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300">
                    ⚠ Not answered
                  </span>
                )}
              </div>
              
              <p className="mt-4 text-sm leading-7 text-slate-100 font-medium">{currentQuestion}</p>

              <label htmlFor={`answer-${activeQuestionIndex}`} className="mt-5 block text-xs font-semibold uppercase tracking-wide text-slate-300">
                Your Answer
              </label>
              
              {/* Enhanced textarea with glow */}
              <div className="relative mt-2">
                <textarea
                  id={`answer-${activeQuestionIndex}`}
                  value={currentAnswer}
                  onChange={(event) => updateAnswer(activeQuestionIndex, event.target.value)}
                  placeholder="Write your reasoning in a clear technical way..."
                  rows={6}
                  className="w-full resize-y rounded-xl border border-slate-600 bg-slate-800/80 px-4 py-3 text-sm text-slate-100 outline-none transition-all duration-300 placeholder:text-slate-500 focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/25 focus:shadow-lg focus:shadow-cyan-400/10"
                />
                
                {/* Character counter and quality indicator */}
                <div className="mt-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">
                      {charCount} characters
                    </span>
                    {answerQuality === "short" && charCount > 0 && (
                      <span className="text-amber-400 flex items-center gap-1">
                        <span>⚠</span>
                        <span>Too brief (min {minChars})</span>
                      </span>
                    )}
                    {answerQuality === "good" && (
                      <span className="text-cyan-400 flex items-center gap-1">
                        <span>✓</span>
                        <span>Good length</span>
                      </span>
                    )}
                    {answerQuality === "detailed" && (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <span>✓✓</span>
                        <span>Detailed answer</span>
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Tip hint */}
                <p className="mt-2 text-xs text-slate-500 italic">
                  💡 Tip: Be specific about trade-offs, alternatives, and real-world implications
                </p>
              </div>

              {/* Navigation buttons */}
              <div className="mt-5 flex items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    onClick={() => moveQuestion("prev")}
                    disabled={activeQuestionIndex === 0}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40 transition-all"
                  >
                    ← Previous
                  </button>
                  <button
                    onClick={() => moveQuestion("next")}
                    disabled={activeQuestionIndex === result.questions.length - 1}
                    className="rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-4 py-2 text-sm font-semibold text-white hover:from-indigo-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-40 disabled:from-slate-600 disabled:to-slate-600 transition-all shadow-lg shadow-indigo-500/20"
                  >
                    Next →
                  </button>
                </div>

                <span className="text-xs text-slate-500 font-mono">Tab to skip</span>
              </div>
            </div>

            {/* Evaluate button */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                onClick={handleEvaluateAnswers}
                disabled={!allAnswered || evaluationLoading}
                className="group relative inline-flex h-12 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 px-6 text-sm font-bold text-white transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/40 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:from-slate-600 disabled:to-slate-600 disabled:hover:scale-100"
                style={{ fontFamily: 'Syne, sans-serif' }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-shimmer" />
                <span className="relative z-10">
                  {evaluationLoading ? "⟳ Evaluating answers..." : "Submit & Get Final Score"}
                </span>
              </button>

              <button
                onClick={() => {
                  setAnswers({});
                  setEvaluation(null);
                  setEvaluationError("");
                  setActiveQuestionIndex(0);
                  localStorage.removeItem("devlens-answers");
                }}
                className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-600 px-5 text-sm font-medium text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Reset Answers
              </button>
            </div>

            {!allAnswered ? (
              <p className="mt-3 flex items-center gap-2 text-xs text-amber-300">
                <span>⚠</span>
                <span>Answer all {result.questions.length} questions before final evaluation.</span>
              </p>
            ) : null}

            {evaluationError ? (
              <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 shadow-lg shadow-red-500/10">
                ❌ {evaluationError}
              </div>
            ) : null}
          </div>

          {/* Right sidebar - Enhanced Final Score & Breakdown */}
          <div className="space-y-6">
            {/* Dramatic Final Score Circle */}
            <div className="mx-auto flex w-full max-w-[380px] flex-col items-center rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 p-8 shadow-2xl">
              <div className="relative">
                {/* Animated Score Ring */}
                <div
                  className={`grid h-56 w-56 place-items-center rounded-full transition-all duration-1000 ${
                    showScoreAnimation ? 'animate-float' : ''
                  }`}
                  style={{ background: scoreRing }}
                  aria-hidden
                >
                  {/* Inner circle with letter grade */}
                  <div className={`grid h-44 w-44 place-items-center rounded-full bg-slate-950 text-center relative overflow-hidden transition-all duration-500 ${
                    finalScore && showScoreAnimation ? 'shadow-[0_0_40px_rgba(99,102,241,0.4)]' : ''
                  }`}>
                    {/* Pulsing glow effect when score revealed */}
                    {finalScore && showScoreAnimation && (
                      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-indigo-500/20 to-purple-500/20 animate-pulse" />
                    )}
                    
                    <div className="relative z-10">
                      {finalScore ? (
                        <>
                          <div className={`text-7xl font-black leading-none mb-2 ${
                            finalScore >= 80 ? 'text-emerald-400' :
                            finalScore >= 60 ? 'text-cyan-400' :
                            finalScore >= 40 ? 'text-amber-400' :
                            'text-red-400'
                          } transition-colors duration-500`} style={{ fontFamily: 'Syne, sans-serif' }}>
                            {getLetterGrade(finalScore)}
                          </div>
                          <div className="text-3xl font-bold text-white">{finalScore}</div>
                          <div className="text-xs text-slate-400 mt-1">/ 100</div>
                        </>
                      ) : (
                        <>
                          <p className="text-xs font-medium text-slate-500 mb-2">Final Score</p>
                          <p className="text-6xl font-bold leading-none text-slate-700">-</p>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Outer glow ring */}
                {finalScore && showScoreAnimation && (
                  <div className={`absolute inset-0 rounded-full blur-xl ${
                    finalScore >= 80 ? 'bg-emerald-500/30' :
                    finalScore >= 60 ? 'bg-cyan-500/30' :
                    finalScore >= 40 ? 'bg-amber-500/30' :
                    'bg-red-500/30'
                  } animate-pulse`} />
                )}
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Weighted blend of evolution,<br/>architecture, and reasoning
                </p>
                {finalScore && (
                  <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                    finalScore >= 80 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                    finalScore >= 60 ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                    finalScore >= 40 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                    'bg-red-500/20 text-red-300 border border-red-500/30'
                  }`}>
                    {getScoreLabel(finalScore).text}
                  </div>
                )}
              </div>
            </div>

            {/* Enhanced Score Breakdown with Color Coding */}
            <div className="rounded-2xl border border-slate-700 bg-slate-800/40 p-6 shadow-xl">
              <h2 className="text-lg font-semibold text-white mb-6" style={{ fontFamily: 'Syne, sans-serif' }}>Score Breakdown</h2>
              <div className="space-y-5">
                <ScoreBar label="Evolution Score" value={result.evolution_score} color="cyan" />
                <ScoreBar label="Architecture Score" value={result.architecture_score} color="purple" />
                <ScoreBar label="Reasoning Score" value={evaluation ? evaluation.reasoning_score : 0} color="orange" />
              </div>
              {!evaluation ? (
                <p className="mt-5 text-xs text-slate-500 italic flex items-center gap-2">
                  <span>🔒</span>
                  <span>Final breakdown unlocks after answer evaluation</span>
                </p>
              ) : null}
            </div>

            {/* Groq Feedback */}
            {evaluation ? (
              <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-900/20 to-slate-800/60 p-6 shadow-lg shadow-indigo-500/10">
                <div className="flex items-center gap-2 mb-3">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">AI</span>
                  </div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-200">Groq Feedback</h2>
                </div>
                <p className="text-sm leading-7 text-slate-200">{evaluation.feedback}</p>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-8 border-t border-slate-700 pt-5">
          <Link href="/" className="text-xs font-medium text-slate-300 underline underline-offset-4 hover:text-white">
            Analyze another repository
          </Link>
        </div>
      </div>
    </main>
  );
}
