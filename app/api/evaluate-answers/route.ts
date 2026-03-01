import { NextRequest, NextResponse } from "next/server";
import { evaluateAnswersWithGroq } from "@/lib/groqClient";
import { computeFinalScore, getVerdict } from "@/lib/scoring";

export const runtime = "nodejs";

type EvaluateAnswersRequest = {
  evolution_score?: number;
  architecture_score?: number;
  questions?: string[];
  answers?: string[];
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as EvaluateAnswersRequest;

    if (!isFiniteNumber(body.evolution_score) || !isFiniteNumber(body.architecture_score)) {
      return NextResponse.json(
        { error: "evolution_score and architecture_score are required numbers." },
        { status: 400 },
      );
    }

    if (!Array.isArray(body.questions) || !Array.isArray(body.answers)) {
      return NextResponse.json(
        { error: "questions and answers are required arrays." },
        { status: 400 },
      );
    }

    if (body.questions.length === 0 || body.answers.length !== body.questions.length) {
      return NextResponse.json(
        { error: "answers must be provided for each question." },
        { status: 400 },
      );
    }

    const normalizedAnswers = body.answers.map((answer) => String(answer || "").trim());
    if (normalizedAnswers.some((answer) => answer.length === 0)) {
      return NextResponse.json(
        { error: "All answers must be filled before evaluation." },
        { status: 400 },
      );
    }

    const evaluation = await evaluateAnswersWithGroq(body.questions, normalizedAnswers);
    const finalScore = computeFinalScore(
      body.evolution_score,
      body.architecture_score,
      evaluation.reasoning_score,
    );

    const verdict = getVerdict(finalScore);
    const isPlagiarismDetected = verdict === "AI-PASTE DETECTED";
    
    // Enhance feedback with plagiarism warning
    let enhancedFeedback = evaluation.feedback;
    if (isPlagiarismDetected && evaluation.reasoning_score < 40) {
      enhancedFeedback = `⚠️ PLAGIARISM DETECTED: ${evaluation.feedback} The answers appear to be copy-pasted from generic sources or AI-generated content without repository-specific insights.`;
    } else if (isPlagiarismDetected) {
      enhancedFeedback = `⚠️ ${evaluation.feedback} Answers lack sufficient specificity to the repository context.`;
    }

    return NextResponse.json({
      reasoning_score: evaluation.reasoning_score,
      final_score: finalScore,
      verdict: verdict,
      feedback: enhancedFeedback,
      plagiarism_detected: isPlagiarismDetected,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Answer evaluation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
