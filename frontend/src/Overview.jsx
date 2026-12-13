import { Sparkles, ArrowRight, Plus, FolderOpen, CheckCircle2, AlertTriangle, HelpCircle, CircleDashed, Zap, Target, Layers3 } from "lucide-react";
import "./Overview.css";
import "./Profile.css";

const samples = [
  "Build an online store for my bakery",
  "Mobile app for gym class booking",
  "School management portal for teachers",
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Ring({ value }) {
  const r = 54, c = 2 * Math.PI * r;
  return (
    <div className="ov-ring">
      <svg viewBox="0 0 130 130">
        <defs>
          <linearGradient id="ovg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5eead4" />
            <stop offset="1" stopColor="#22c55e" />
          </linearGradient>
        </defs>
        <circle cx="65" cy="65" r={r} className="ov-ring-bg" />
        <circle cx="65" cy="65" r={r} className="ov-ring-fg"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      </svg>
      <div className="ov-ring-text"><b>{value}%</b><span>clarity</span></div>
    </div>
  );
}

export default function Overview({
  projects, firstName, loading, analysisResult, requestText, setRequestText,
  onAnalyze, onNewProject, onOpenProject, onViewAll
}) {
  const total = projects.length;
  const active = projects.filter(p => p.status?.toLowerCase() === "active").length;
  const score = Math.round(Number(analysisResult?.completeness_score) || 0);
  const count = k => (analysisResult?.[k] || []).length;
  const ready = requestText.trim().length >= 10;

  const steps = [
    { t: "Create a project", d: "Give your client work a home", done: total > 0, go: onNewProject },
    { t: "Analyse the request", d: "AI finds what is unclear or missing", done: !!analysisResult, go: () => onAnalyze(requestText) },
    { t: "Review & save the brief", d: "Share a clear, structured brief", done: false, go: () => onAnalyze(requestText) },
  ];
  const next = steps.findIndex(s => !s.done);

  const stats = [
    { icon: Layers3, label: "Total projects", value: loading ? "…" : total, note: "In your workspace", tone: "green" },
    { icon: Zap, label: "Active projects", value: loading ? "…" : active, note: "Currently in progress", tone: "mint" },
    { icon: Target, label: "Latest clarity score", value: analysisResult ? `${score}%` : "—", note: "From your last analysis", tone: "blue" },
    { icon: HelpCircle, label: "Client questions", value: analysisResult ? count("client_questions") : "—", note: "Ready to send", tone: "amber" },
  ];

  return (
    <div className="ov">
      <section className="ov-hero">
        <div className="ov-hero-main">
          <span className="ov-pill"><Sparkles size={13} /> BriefReady AI</span>
          <div className="ov-scene" aria-hidden="true">
            <div className="ov-cube"><i>AI</i><i>✦</i><i>◇</i><i>✓</i><i>▤</i><i>⌘</i></div>
          </div>
          <h1>{greeting()}{firstName ? `, ${firstName}` : ""}. What does your client <em>really</em> want?</h1>
          <p>Paste any client request. In seconds, see what is clear, what is missing, and what to ask next.</p>

          <div className="ov-box">
            <textarea rows={3} value={requestText}
              onChange={e => setRequestText(e.target.value)}
              placeholder="e.g. We need a website to sell our products online…" />
            <div className="ov-box-row">
              <div className="ov-chips">
                {samples.map(s => (
                  <button key={s} type="button" onClick={() => setRequestText(s)}>{s}</button>
                ))}
              </div>
              <button type="button" className="ov-go" disabled={!ready} onClick={() => onAnalyze(requestText)}>
                <Sparkles size={16} /> Analyse <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>

        <aside className="ov-hero-side">
          <Ring value={score} />
          {analysisResult ? (
            <div className="ov-mini">
              <span><CheckCircle2 size={14} /> {count("confirmed_requirements")} confirmed</span>
              <span><AlertTriangle size={14} /> {count("unclear_requirements")} unclear</span>
              <span><CircleDashed size={14} /> {count("missing_requirements")} missing</span>
            </div>
          ) : (
            <p className="ov-side-note">Your first analysis will light this up.</p>
          )}
        </aside>
      </section>

      <section className="ov-stats">
        {stats.map(s => {
          const Icon = s.icon;
          return (
            <article className="ov-stat" key={s.label}>
              <div className={`ov-stat-icon ${s.tone}`}><Icon size={18} /></div>
              <div className="ov-stat-value">{s.value}</div>
              <div className="ov-stat-label">{s.label}</div>
              <div className="ov-stat-note">{s.note}</div>
            </article>
          );
        })}
      </section>

      <section className="ov-grid">
        <article className="ov-card">
          <div className="ov-card-head">
            <h3>Recent projects</h3>
            <button type="button" className="ov-link" onClick={onViewAll}>View all <ArrowRight size={14} /></button>
          </div>
          {loading ? (
            <div className="ov-skel"><i /><i /><i /></div>
          ) : total === 0 ? (
            <div className="ov-empty">
              <FolderOpen size={30} />
              <b>No projects yet</b>
              <span>Create your first project to start organising requirements.</span>
              <button type="button" className="ov-go" onClick={onNewProject}><Plus size={16} /> Create project</button>
            </div>
          ) : (
            projects.slice(0, 5).map(p => (
              <button type="button" className="ov-row" key={p.id} onClick={() => onOpenProject(p.id)}>
                <span className="ov-avatar">{(p.name || "P")[0].toUpperCase()}</span>
                <span className="ov-row-meta">
                  <b>{p.name}</b>
                  <small>{p.description || "No description provided"}</small>
                </span>
                <span className="ov-status">{p.status || "Created"}</span>
                <ArrowRight size={15} />
              </button>
            ))
          )}
        </article>

        <article className="ov-card">
          <div className="ov-card-head"><h3>Your workflow</h3></div>
          <ol className="ov-steps">
            {steps.map((s, i) => (
              <li key={s.t} className={s.done ? "done" : i === next ? "next" : ""}>
                <button type="button" onClick={s.go}>
                  <span className="ov-step-dot">{s.done ? <CheckCircle2 size={16} /> : i + 1}</span>
                  <span><b>{s.t}</b><small>{s.d}</small></span>
                </button>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </div>
  );
}
