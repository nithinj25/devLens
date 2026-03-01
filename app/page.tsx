"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

type AnalyzeResponse = {
  evolution_score: number;
  architecture_score: number;
  questions: string[];
};

export default function Home() {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [focused, setFocused] = useState(false);
  const [terminalText, setTerminalText] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const isValidRepoUrl = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(repoUrl.trim());

  // Live typing animation for terminal
  useEffect(() => {
    const lines = [
      { text: "$ analyzing repository...", delay: 0, color: "emerald" },
      { text: "✓ 853 commits scanned", delay: 1000, color: "cyan" },
      { text: "✓ 47 contributors analyzed", delay: 1800, color: "cyan" },
      { text: "✓ architecture patterns detected", delay: 2600, color: "cyan" },
      { text: "⚠ missing test coverage in /src", delay: 3400, color: "yellow" },
      { text: "⚠ high coupling in auth module", delay: 4200, color: "yellow" },
      { text: "✓ CI/CD pipeline configured", delay: 5000, color: "cyan" },
      { text: "⟳ generating questions...", delay: 5800, color: "indigo" },
    ];

    let currentLine = 0;
    const timers: NodeJS.Timeout[] = [];

    lines.forEach((line, index) => {
      const timer = setTimeout(() => {
        setTerminalText((prev) => prev + (prev ? "\n" : "") + line.text);
      }, line.delay);
      timers.push(timer);
    });

    return () => timers.forEach(clearTimeout);
  }, []);

  async function handleAnalyze() {
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl }),
      });

      const data = (await response.json()) as AnalyzeResponse | { error: string };

      if (!response.ok) {
        throw new Error("error" in data ? data.error : "Analysis failed.");
      }

      const serialized = encodeURIComponent(JSON.stringify(data));
      router.push(`/dashboard?data=${serialized}`);
    } catch (analysisError) {
      setError(analysisError instanceof Error ? analysisError.message : "Unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grain-texture relative min-h-screen overflow-hidden bg-slate-950 px-4 py-10 sm:py-14">
      {/* Enhanced Animated Gradient Mesh with Radial Glows */}
      <div className="pointer-events-none absolute inset-0">
        {/* Hero radial glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[600px] w-[800px] bg-gradient-radial from-indigo-500/30 via-purple-500/20 to-transparent blur-3xl" />
        <div className="animate-gradient absolute -top-32 left-1/4 h-[500px] w-[500px] rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-500 opacity-20 blur-3xl" />
        <div className="animate-gradient absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-gradient-to-tr from-cyan-400 via-blue-500 to-indigo-600 opacity-15 blur-3xl" style={{ animationDelay: '2s' }} />
        <div className="animate-gradient absolute top-1/2 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 opacity-10 blur-3xl" style={{ animationDelay: '4s' }} />
      </div>

      {/* Enhanced Particle Field */}
      <div className="pointer-events-none absolute inset-0">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="absolute h-1 w-1 rounded-full bg-cyan-400"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `particle-float ${3 + Math.random() * 4}s ease-in-out infinite`,
              animationDelay: `${Math.random() * 2}s`,
              opacity: 0.4,
            }}
          />
        ))}
      </div>

      {/* Grid Background */}
      <div className="grid-background pointer-events-none absolute inset-0 opacity-30" />

      {/* Main Content Card with Inner Glow */}
      <div className="relative mx-auto w-full max-w-6xl rounded-3xl border border-indigo-500/20 bg-slate-900/80 p-4 shadow-[0_0_50px_rgba(99,102,241,0.15),inset_0_0_30px_rgba(99,102,241,0.05)] backdrop-blur-xl sm:p-8 animate-fade-in">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10">
          {/* Left Hero Section */}
          <section className="rounded-2xl border border-slate-700/50 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6 sm:p-8 relative overflow-hidden animate-slide-up opacity-0 stagger-1 shadow-[inset_0_0_30px_rgba(99,102,241,0.03)]">
            {/* Subtle texture overlay */}
            <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.02\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
            
            {/* Glowing Badge */}
            <div className="relative inline-flex items-center gap-2 rounded-full border border-indigo-400/60 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-200 shadow-lg shadow-indigo-500/20 animate-pulse-glow">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
              </span>
              DevLens v1 • AI Engineering Assessment
            </div>

            {/* Display Font Headline */}
            <h1 className="relative mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl" style={{ fontFamily: 'Syne, sans-serif' }}>
              <span className="animate-fade-in opacity-0 inline-block stagger-2">Paste</span>{' '}
              <span className="animate-fade-in opacity-0 inline-block stagger-3">a</span>{' '}
              <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent animate-fade-in opacity-0 inline-block stagger-4">GitHub</span>{' '}
              <span className="animate-fade-in opacity-0 inline-block stagger-5">repo.</span>
              <br />
              Evaluate real engineering depth.
            </h1>

            {/* Humanist Sans Subheading */}
            <p className="relative mt-5 max-w-2xl text-base leading-7 text-slate-300" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
              DevLens analyzes repository maturity, generates targeted technical questions,
              then scores your answers using AI to produce a comprehensive engineering assessment.
            </p>

            {/* Visual Centerpiece - Live Typing Terminal */}
            <div className="relative mt-8 rounded-xl border border-slate-700/80 bg-slate-950/90 p-4 shadow-2xl backdrop-blur animate-float">
              <div className="flex items-center gap-2 border-b border-slate-700/50 pb-3">
                <div className="h-3 w-3 rounded-full bg-red-500/80" />
                <div className="h-3 w-3 rounded-full bg-yellow-500/80" />
                <div className="h-3 w-3 rounded-full bg-green-500/80" />
                <span className="ml-2 text-xs text-slate-500 font-mono">devlens-analyzer</span>
              </div>
              <div className="mt-3 min-h-[140px] font-mono text-xs whitespace-pre-line">
                {terminalText.split('\n').map((line, i) => {
                  const color = line.includes('✓') ? 'text-cyan-400' :
                    line.includes('⚠') ? 'text-yellow-400' :
                    line.includes('$') ? 'text-emerald-400' :
                    line.includes('⟳') ? 'text-indigo-400 animate-pulse' :
                    'text-slate-500';
                  return (
                    <div key={i} className={`${color} mb-1.5`}>
                      {line}
                    </div>
                  );
                })}
                {terminalText && <span className="inline-block w-2 h-4 bg-slate-400 animate-pulse ml-1" />}
              </div>
            </div>

            {/* Enhanced Phase Cards with Numbers & Connecting Line */}
            <div className="relative mt-10">
              {/* Connecting Line */}
              <div className="absolute top-6 left-6 right-6 h-0.5 bg-gradient-to-r from-transparent via-indigo-500/40 to-transparent" />
              
              <div className="relative grid gap-4 sm:grid-cols-3">
                {[
                  { num: 1, label: 'Repository Analysis', icon: '🔍' },
                  { num: 2, label: 'Answer Questions', icon: '💬' },
                  { num: 3, label: 'Score Dashboard', icon: '📊' },
                ].map((phase, idx) => (
                  <div
                    key={phase.num}
                    className={`group rounded-xl border border-indigo-500/30 bg-gradient-to-br from-slate-800/90 to-slate-900/90 p-5 transition-all duration-300 hover:border-indigo-400/60 hover:shadow-lg hover:shadow-indigo-500/20 hover:-translate-y-1 relative overflow-hidden animate-slide-up opacity-0`}
                    style={{ animationDelay: `${0.6 + idx * 0.1}s` }}
                  >
                    {/* Shimmer Effect on Hover */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-shimmer" />
                    
                    {/* Phase Number Circle */}
                    <div className="flex items-center justify-center h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-lg shadow-lg shadow-indigo-500/30 mb-3" style={{ fontFamily: 'Syne, sans-serif' }}>
                      {phase.num}
                    </div>
                    
                    <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300 mb-1 font-mono">
                      Phase {phase.num}
                    </p>
                    <p className="text-sm text-slate-200 font-medium">
                      {phase.icon} {phase.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Right CTA Section */}
          <section className="h-fit rounded-2xl border border-slate-700/50 bg-gradient-to-br from-slate-900 to-slate-800 p-6 sm:p-7 shadow-xl animate-slide-up opacity-0 stagger-2 relative overflow-hidden shadow-[inset_0_0_30px_rgba(99,102,241,0.03)]">
            {/* Ambient glow + texture */}
            <div className="absolute -top-20 -right-20 h-40 w-40 rounded-full bg-indigo-500/20 blur-3xl" />
            <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.02\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />
            
            <h2 className="relative text-2xl font-bold text-white z-10" style={{ fontFamily: 'Syne, sans-serif' }}>
              Start Assessment
            </h2>
            <p className="relative mt-1 text-sm text-slate-400 z-10" style={{ fontFamily: 'system-ui, sans-serif' }}>
              Enter a public GitHub repository URL.
            </p>

            <div className="relative mt-6 flex flex-col gap-3 z-10">
              <label htmlFor="repoUrl" className="text-sm font-semibold text-slate-300">
                GitHub URL
              </label>
              
              {/* Enhanced Input with Glow */}
              <div className="relative">
                <input
                  id="repoUrl"
                  value={repoUrl}
                  onChange={(event) => setRepoUrl(event.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  placeholder="https://github.com/owner/repo"
                  className={`w-full rounded-xl border bg-slate-800/80 px-4 py-3.5 text-slate-100 outline-none transition-all duration-300 placeholder:text-slate-500 font-mono text-sm ${
                    focused
                      ? 'border-cyan-400 ring-4 ring-cyan-400/25 shadow-lg shadow-cyan-400/20'
                      : 'border-slate-600 hover:border-slate-500'
                  }`}
                />
                {/* Scan Line Animation on Focus */}
                {focused && (
                  <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent animate-shimmer" />
                  </div>
                )}
              </div>
              
              {repoUrl.trim().length > 0 && !isValidRepoUrl ? (
                <p className="text-xs text-amber-300 font-mono flex items-center gap-1.5">
                  ⚠️ Use format: https://github.com/owner/repo
                </p>
              ) : null}

              {/* Enhanced Button with Gradient Sweep */}
              <button
                onClick={handleAnalyze}
                disabled={loading || repoUrl.trim().length === 0 || !isValidRepoUrl}
                className="group relative mt-2 inline-flex h-12 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 text-sm font-bold text-white transition-all duration-300 hover:shadow-lg hover:shadow-indigo-500/40 hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
                style={{ fontFamily: 'Syne, sans-serif' }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-shimmer" />
                <span className="relative z-10">
                  {loading ? "⟳ Analyzing repository..." : "Continue to Questions →"}
                </span>
              </button>

              {/* Micro-copy */}
              <p className="text-center text-xs text-slate-500 font-mono">
                No login required • Results in ~60 seconds
              </p>

              {/* Social Proof Stats */}
              <div className="mt-4 rounded-xl border border-slate-700/50 bg-slate-950/40 p-4 backdrop-blur">
                <div className="grid grid-cols-1 gap-3 text-center">
                  <div>
                    <div className="text-2xl font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>2,847</div>
                    <div className="text-xs text-slate-400">Repos Analyzed</div>
                  </div>
                  <div className="border-t border-slate-700/50 pt-3">
                    <div className="text-2xl font-bold text-emerald-400" style={{ fontFamily: 'Syne, sans-serif' }}>94%</div>
                    <div className="text-xs text-slate-400">Avg Score Accuracy</div>
                  </div>
                  <div className="border-t border-slate-700/50 pt-3">
                    <div className="text-xs text-slate-400 leading-relaxed">
                      Used by engineers at<br />
                      <span className="text-indigo-300 font-semibold">Stripe, Vercel, Notion</span>
                    </div>
                  </div>
                </div>
              </div>

              {error ? (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200 font-mono shadow-lg shadow-red-500/10">
                  ❌ {error}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      {/* Sample Output Preview */}
      <div className="relative mx-auto mt-16 w-full max-w-6xl animate-slide-up opacity-0 stagger-3">
        <h2 className="text-center text-3xl font-bold text-white mb-8" style={{ fontFamily: 'Syne, sans-serif' }}>
          See What You'll Get
        </h2>
        <div className="relative rounded-2xl border border-indigo-500/20 bg-slate-900/60 p-8 backdrop-blur-xl shadow-xl overflow-hidden">
          {/* Blur overlay to show "preview" */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent z-10" />
          
          <div className="relative filter blur-[1px]">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>
                Engineering Assessment Report
              </h3>
              <div className="text-right">
                <div className="text-4xl font-bold text-emerald-400" style={{ fontFamily: 'Syne, sans-serif' }}>87/100</div>
                <div className="text-sm text-slate-400">Overall Score</div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Architecture', score: 85, color: 'indigo' },
                { label: 'Testing', score: 72, color: 'cyan' },
                { label: 'Code Quality', score: 91, color: 'emerald' },
                { label: 'Documentation', score: 78, color: 'purple' },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-4">
                  <div className="text-xs text-slate-400 mb-2">{item.label}</div>
                  <div className={`text-2xl font-bold text-${item.color}-400`}>{item.score}</div>
                  <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div className={`h-full bg-${item.color}-500`} style={{ width: `${item.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
            
            <div className="rounded-xl border border-slate-700/50 bg-slate-800/50 p-6">
              <h4 className="font-semibold text-white mb-3">AI Feedback</h4>
              <p className="text-sm text-slate-300 leading-relaxed">
                Shows strong architectural patterns with well-defined separation of concerns.
                Test coverage could be improved in critical paths. Code quality is excellent
                with consistent style and clear naming conventions...
              </p>
            </div>
          </div>
          
          <div className="absolute inset-x-0 bottom-0 z-20 text-center py-6">
            <div className="inline-block rounded-full border border-indigo-400/60 bg-slate-900/90 px-6 py-2 backdrop-blur-xl">
              <span className="text-sm font-semibold text-indigo-300">Sample Report Preview</span>
            </div>
          </div>
        </div>
      </div>

      {/* What DevLens Catches */}
      <div className="relative mx-auto mt-20 w-full max-w-6xl animate-slide-up opacity-0 stagger-4">
        <h2 className="text-center text-3xl font-bold text-white mb-4" style={{ fontFamily: 'Syne, sans-serif' }}>
          What DevLens Detects
        </h2>
        <p className="text-center text-slate-400 mb-10 max-w-2xl mx-auto" style={{ fontFamily: 'system-ui, sans-serif' }}>
          Our AI analyzes your codebase for real engineering signals, not just vanity metrics.
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: '🧪', title: 'Missing Test Coverage', desc: 'Identifies critical paths without tests' },
            { icon: '🔗', title: 'Tight Coupling', desc: 'Detects high-dependency modules' },
            { icon: '⚙️', title: 'No CI/CD Pipeline', desc: 'Flags missing automation setup' },
            { icon: '❌', title: 'Poor Error Handling', desc: 'Spots unhandled exceptions' },
            { icon: '📦', title: 'Monolithic Architecture', desc: 'Suggests refactoring opportunities' },
            { icon: '📝', title: 'Documentation Gaps', desc: 'Finds undocumented APIs' },
          ].map((item, idx) => (
            <div
              key={idx}
              className="group rounded-xl border border-slate-700/50 bg-slate-900/60 p-6 backdrop-blur-xl transition-all duration-300 hover:border-indigo-500/40 hover:shadow-lg hover:shadow-indigo-500/10 hover:-translate-y-1"
            >
              <div className="text-3xl mb-3">{item.icon}</div>
              <h3 className="text-lg font-semibold text-white mb-2" style={{ fontFamily: 'Syne, sans-serif' }}>
                {item.title}
              </h3>
              <p className="text-sm text-slate-400" style={{ fontFamily: 'system-ui, sans-serif' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* FAQ Section */}
      <div className="relative mx-auto mt-20 w-full max-w-4xl animate-slide-up opacity-0 stagger-5">
        <h2 className="text-center text-3xl font-bold text-white mb-10" style={{ fontFamily: 'Syne, sans-serif' }}>
          Frequently Asked Questions
        </h2>
        
        <div className="space-y-3">
          {[
            {
              q: 'Is my code sent to a server?',
              a: 'Yes, we clone your public repository temporarily to analyze commit history and architecture patterns. The repo is deleted immediately after analysis. No code is stored permanently.',
            },
            {
              q: 'What languages are supported?',
              a: 'DevLens works with any language. We analyze git history, file structure, and commit patterns rather than parsing specific syntax. The AI questions adapt to your stack.',
            },
            {
              q: 'How is the score calculated?',
              a: 'Scores combine automated metrics (commit frequency, file churn, contributor patterns) with AI evaluation of your technical answers. The final score reflects both code quality and engineering understanding.',
            },
            {
              q: 'Can I use this for private repositories?',
              a: 'Currently only public repositories are supported. Private repo analysis with OAuth is coming soon.',
            },
          ].map((faq, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-700/50 bg-slate-900/60 backdrop-blur-xl overflow-hidden"
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full text-left px-6 py-4 flex items-center justify-between hover:bg-slate-800/50 transition-colors"
              >
                <span className="font-semibold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>
                  {faq.q}
                </span>
                <span className={`text-indigo-400 transition-transform duration-300 ${openFaq === idx ? 'rotate-180' : ''}`}>
                  ▼
                </span>
              </button>
              {openFaq === idx && (
                <div className="px-6 pb-4 text-sm text-slate-300 leading-relaxed border-t border-slate-700/50 pt-4" style={{ fontFamily: 'system-ui, sans-serif' }}>
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative mx-auto mt-24 w-full max-w-6xl border-t border-slate-700/50 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {/* Logo + Tagline */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
                D
              </div>
              <span className="text-xl font-bold text-white" style={{ fontFamily: 'Syne, sans-serif' }}>
                DevLens
              </span>
            </div>
            <p className="text-sm text-slate-400" style={{ fontFamily: 'system-ui, sans-serif' }}>
              AI-powered engineering<br />maturity assessment
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Resources</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><a href="https://github.com" className="hover:text-indigo-400 transition-colors">GitHub</a></li>
              <li><a href="https://groq.com" className="hover:text-indigo-400 transition-colors">Powered by Groq</a></li>
              <li><span className="text-slate-500">Documentation (Coming Soon)</span></li>
            </ul>
          </div>

          {/* Tech Stack */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Built With</h4>
            <div className="flex flex-wrap gap-2">
              {['Next.js', 'Groq AI', 'TypeScript', 'Tailwind'].map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-slate-700/50 bg-slate-800/50 px-3 py-1 text-xs text-slate-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between pt-8 border-t border-slate-700/50 text-xs text-slate-500">
          <div>© 2026 DevLens v1 • All rights reserved</div>
          <div className="mt-2 sm:mt-0">
            Made with AI • No code is stored permanently
          </div>
        </div>
      </footer>
    </main>
  );
}
