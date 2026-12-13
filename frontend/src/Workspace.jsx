
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  Folder,
  Sparkles,
  ListChecks,
  FileSearch,
  MessageCircle,
  GitBranch,
  MessagesSquare,
  CheckSquare,
  FileText,
  Archive,
  Settings,
  LogOut,
  Plus,
  ArrowRight,
  Search,
  Bell,
  RefreshCw,
  CircleCheck,
  Clock3,
  FolderOpen,
  X
} from "lucide-react";
import "./Workspace.css";

// Use the configured API URL, or the existing deployed backend.
const API =
  import.meta.env.VITE_API_URL ||
  "https://briefready-api-7ymy.onrender.com";

const navGroups = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Overview", page: "Overview", icon: LayoutDashboard },
      { label: "Projects", page: "Projects", icon: Folder },
      { label: "New Analysis", page: "AI Analysis", icon: Sparkles }
    ]
  },
  {
    title: "INTELLIGENCE",
    items: [
      { label: "Requirements", page: "Requirements", icon: ListChecks, soon: true },
      { label: "Evidence Ledger", page: "Evidence Ledger", icon: FileSearch, soon: true },
      { label: "Clarity Chat", page: "Clarity Chat", icon: MessageCircle, soon: true },
      { label: "Conflicts & Dependencies", page: "Conflicts & Dependencies", icon: GitBranch, soon: true }
    ]
  },
  {
    title: "CLIENT",
    items: [
      { label: "Client Questions", page: "Client Questions", icon: MessagesSquare, soon: true },
      { label: "Decisions", page: "Decisions", icon: CheckSquare },
      { label: "Checklist", page: "Checklist", icon: ListChecks, soon: true }
    ]
  },
  {
    title: "OUTPUT",
    items: [
      { label: "Brief Generator", page: "Structured Brief", icon: FileText },
      { label: "Saved Briefs", page: "Saved Briefs", icon: Archive }
    ]
  },
  {
    title: "ACCOUNT",
    items: [
      { label: "Settings", page: "Settings", icon: Settings, soon: true }
    ]
  }
];

const resultSections = [
  {
    title: "Confirmed Requirements",
    key: "confirmed_requirements",
    color: "#07865f",
    background: "#e9f7f0"
  },
  {
    title: "Unclear Requirements",
    key: "unclear_requirements",
    color: "#a76b13",
    background: "#fff7e6"
  },
  {
    title: "Missing Requirements",
    key: "missing_requirements",
    color: "#c74444",
    background: "#fff0f0"
  },
  {
    title: "Questions for the Client",
    key: "client_questions",
    color: "#087f63",
    background: "#edf8f3"
  }
];

const styles = {
  app: {
    minHeight: "100vh",
    display: "flex",
    background: "#f6faf8",
    color: "#17312a",
    fontFamily: "Inter, Arial, sans-serif"
  },
  main: {
    flex: 1,
    minWidth: 0,
    padding: "28px clamp(18px, 3vw, 48px)"
  },
  card: {
    background: "#ffffff",
    border: "1px solid #e2eee7",
    borderRadius: 18,
    padding: 24,
    boxShadow: "0 8px 28px rgba(21, 70, 48, 0.045)"
  },
  muted: {
    color: "#71827b"
  },
  primary: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    background: "linear-gradient(110deg, #0b9e72, #087653)",
    color: "#ffffff",
    border: 0,
    borderRadius: 10,
    padding: "12px 18px",
    fontWeight: 700,
    cursor: "pointer"
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: 13,
    border: "1px solid #dce9e2",
    borderRadius: 10,
    marginTop: 7,
    marginBottom: 17,
    fontSize: 14,
    fontFamily: "inherit",
    background: "#ffffff",
    color: "#17312a"
  }
};

function getErrorMessage(data, fallback) {
  return data?.detail || data?.message || fallback;
}

async function readResponse(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

export default function Workspace({ onLogout }) {
  const [page, setPage] = useState("Overview");

  // Project states
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");

  // Analysis states
  const [requestText, setRequestText] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  // Brief states
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [savingBrief, setSavingBrief] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedBriefs, setSavedBriefs] = useState([]);
  const [loadingBriefs, setLoadingBriefs] = useState(false);
  const [briefsError, setBriefsError] = useState("");
const projectRequestId = useRef(0);
  const token = localStorage.getItem("briefready_token");

  const headers = {
    Authorization: `Bearer ${token}`
  };

  // --------------------------------
  // LOAD PROJECTS
  // --------------------------------

  
async function loadProjects() {
  const requestId = ++projectRequestId.current;

  setLoading(true);
  setError("");

  try {
    const currentToken = localStorage.getItem("briefready_token");

    if (!currentToken) {
      throw new Error("Please sign in again to access your projects.");
    }

    const response = await fetch(`${API}/projects/`, {
      headers: {
        Authorization: `Bearer ${currentToken}`
      }
    });

    const data = await readResponse(response);

    // Ignore an older request if a newer one has started.
    if (requestId !== projectRequestId.current) return;

    if (!response.ok) {
      throw new Error(
        getErrorMessage(data, "Could not load projects.")
      );
    }

    setProjects(
      Array.isArray(data)
        ? data
        : data.projects || data.items || []
    );

    // Clear any previous error after successful loading.
    setError("");

  } catch (err) {
    if (requestId !== projectRequestId.current) return;

    setError(err.message || "Unable to connect to the server.");

  } finally {
    if (requestId === projectRequestId.current) {
      setLoading(false);
    }
  }
}


  useEffect(() => {
    loadProjects();
  }, []);

  // --------------------------------
  // CREATE PROJECT
  // --------------------------------

  async function createProject(e) {
    e.preventDefault();

    if (!projectName.trim()) {
      setError("Please enter a project name.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API}/projects/`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: projectName.trim(),
          description: description.trim()
        })
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Project creation failed.")
        );
      }

      setProjectName("");
      setDescription("");
      setShowForm(false);

      if (data.id) {
        setSelectedProjectId(String(data.id));
      }

      await loadProjects();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // --------------------------------
  // RUN AI ANALYSIS
  // --------------------------------

  async function runAnalysis(e) {
    e.preventDefault();

    if (requestText.trim().length < 10) {
      setAnalysisError("Please enter at least 10 characters.");
      return;
    }

    setAnalyzing(true);
    setAnalysisError("");
    setAnalysisResult(null);
    setSaveMessage("");

    try {
      const response = await fetch(`${API}/analysis/analyze`, {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          original_text: requestText.trim()
        })
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "AI analysis failed.")
        );
      }

      setAnalysisResult(data);
    } catch (err) {
      setAnalysisError(
        err.message || "Could not connect to the AI service."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  // --------------------------------
  // SAVE BRIEF
  // --------------------------------

  async function saveBrief() {
    if (!selectedProjectId) {
      setSaveMessage("Please select a project first.");
      return;
    }

    if (!analysisResult) {
      setSaveMessage("Please analyze a request first.");
      return;
    }

    setSavingBrief(true);
    setSaveMessage("");

    try {
      const response = await fetch(
        `${API}/projects/${selectedProjectId}/briefs`,
        {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            original_text: requestText.trim(),
            confirmed_requirements:
              analysisResult.confirmed_requirements || [],
            unclear_requirements:
              analysisResult.unclear_requirements || [],
            missing_requirements:
              analysisResult.missing_requirements || [],
            client_questions:
              analysisResult.client_questions || [],
            completeness_score:
              Number(analysisResult.completeness_score)
          })
        }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Could not save brief.")
        );
      }

      setSaveMessage(
        `Brief saved successfully! Brief ID: ${data.id}`
      );

      await loadSavedBriefs(selectedProjectId);
    } catch (err) {
      setSaveMessage(err.message);
    } finally {
      setSavingBrief(false);
    }
  }

  // --------------------------------
  // LOAD SAVED BRIEFS
  // --------------------------------

  async function loadSavedBriefs(projectId = selectedProjectId) {
    if (!projectId) {
      setBriefsError("Please select a project.");
      return;
    }

    setLoadingBriefs(true);
    setBriefsError("");

    try {
      const response = await fetch(
        `${API}/projects/${projectId}/briefs`,
        { headers }
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Could not load saved briefs.")
        );
      }

      setSavedBriefs(Array.isArray(data) ? data : []);
    } catch (err) {
      setBriefsError(err.message);
    } finally {
      setLoadingBriefs(false);
    }
  }

  // --------------------------------
  // OPEN A SAVED BRIEF
  // --------------------------------

  function openBrief(brief) {
    setRequestText(brief.original_text || "");

    setAnalysisResult({
      confirmed_requirements:
        brief.confirmed_requirements || [],
      unclear_requirements:
        brief.unclear_requirements || [],
      missing_requirements:
        brief.missing_requirements || [],
      client_questions:
        brief.client_questions || [],
      completeness_score:
        brief.completeness_score || 0
    });

    setSelectedProjectId(String(brief.project_id));
    setPage("Structured Brief");
  }

  // --------------------------------
  // HELPERS
  // --------------------------------

  const total = projects.length;

  const active = projects.filter(
    project => project.status?.toLowerCase() === "active"
  ).length;

  const filteredProjects = projects.filter(project =>
    `${project.name || ""} ${project.description || ""}`
      .toLowerCase()
      .includes(projectSearch.toLowerCase())
  );

  function navigateToAnalysis(projectId = selectedProjectId) {
    setSelectedProjectId(String(projectId || ""));
    setAnalysisError("");
    setSaveMessage("");
    setPage("AI Analysis");
  }

  function renderAnalysisResults() {
    if (!analysisResult) return null;

    return (
      <div style={{ marginTop: 22 }}>
        <div
          style={{
            ...styles.card,
            textAlign: "center"
          }}
        >
          <p style={styles.muted}>Requirements Completeness Score</p>

          <div
            style={{
              fontSize: 48,
              fontWeight: 800,
              color: "#07865f",
              margin: 10
            }}
          >
            {Math.round(
              Number(analysisResult.completeness_score) || 0
            )}%
          </div>

          <p style={styles.muted}>
            AI-generated completeness assessment
          </p>
        </div>

        {resultSections.map(section => {
          const items = analysisResult[section.key] || [];

          return (
            <div
              key={section.key}
              style={{
                ...styles.card,
                marginTop: 17
              }}
            >
              <h3 style={{ color: section.color }}>
                {section.title}
              </h3>

              {items.length > 0 ? (
                <ul style={{ lineHeight: 2 }}>
                  {items.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p style={styles.muted}>No items identified.</p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  function renderComingSoon(title) {
    return (
      <div style={{ ...styles.card, marginTop: 28 }}>
        <div
          style={{
            width: 55,
            height: 55,
            display: "grid",
            placeItems: "center",
            borderRadius: 15,
            background: "#e8f8f0",
            color: "#07865f"
          }}
        >
          <Sparkles size={26} />
        </div>

        <h2>{title}</h2>

        <p style={styles.muted}>
          This module is planned for the next BriefReady frontend
          development stage. It is not connected yet.
        </p>

        <button
          style={styles.primary}
          onClick={() => setPage("Overview")}
        >
          Back to Overview <ArrowRight size={16} />
        </button>
      </div>
    );
  }

  // --------------------------------
  // MAIN WORKSPACE
  // --------------------------------

  return (
    <div className="workspace-app" style={styles.app}>

      {/* SIDEBAR */}

      <aside className="workspace-sidebar">
        <div className="workspace-brand">
          <div className="workspace-brand-icon">B</div>

          <div>
            <strong>BriefReady</strong>
            <span>WORKSPACE</span>
          </div>
        </div>

        <nav className="workspace-nav">
          {navGroups.map(group => (
            <section
              className="workspace-nav-group"
              key={group.title}
            >
              <p className="workspace-nav-heading">
                {group.title}
              </p>

              {group.items.map(item => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.page}
                    type="button"
                    disabled={item.soon}
                    title={
                      item.soon
                        ? "This module is planned but not ready yet."
                        : item.label
                    }
                    className={`workspace-nav-button ${
                      page === item.page ? "active" : ""
                    }`}
                    onClick={() => setPage(item.page)}
                  >
                    <Icon size={18} strokeWidth={1.9} />

                    <span>{item.label}</span>

                    {item.soon && <small>SOON</small>}
                  </button>
                );
              })}
            </section>
          ))}
        </nav>

        <div className="workspace-sidebar-footer">
          <p>AI-powered requirements intelligence</p>

          <button
            type="button"
            className="workspace-signout"
            onClick={onLogout}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="workspace-main" style={styles.main}>

        {/* TOP HEADER */}

        <header className="br-top-header">
          <div>
            <div className="br-top-eyebrow">
              ASCENDRA / BRIEFREADY
            </div>

            <h2>{page}</h2>
          </div>

          <div className="br-header-actions">
            <span>Project Intelligence Platform</span>

            <button
              type="button"
              title="Refresh projects"
              onClick={loadProjects}
              className="br-icon-button"
            >
              <RefreshCw size={17} />
            </button>

            <div className="br-header-status">
              <span />
              Workspace active
            </div>
          </div>
        </header>

        {error && (
          <div className="br-error-message">
            {error}
            <button onClick={() => setError("")}>
              <X size={15} />
            </button>
          </div>
        )}

        {/* OVERVIEW */}

        {page === "Overview" && (
          <div className="br-overview">

            <section className="br-welcome-row">
              <div>
                <div className="br-eyebrow">
                  <span className="br-eyebrow-dot" />
                  YOUR PROJECT COMMAND CENTRE
                </div>

                <h1>Welcome to BriefReady.</h1>

                <p>
                  Bring every project requirement into focus.
                  Turn uncertainty into a clear plan.
                </p>
              </div>

              <div className="br-date-pill">
                <span className="br-live-dot" />
                Workspace active
              </div>
            </section>

            <section className="br-hero-panel">
              <div className="br-hero-copy">
                <div className="br-hero-kicker">
                  <span>✦</span> BRIEFREADY INTELLIGENCE
                </div>

                <h2>
                  Clarity first.
                  <br />
                  <em>Better projects follow.</em>
                </h2>

                <p>
                  Analyse client requests, uncover missing
                  details and shape stronger project briefs —
                  all in one workspace.
                </p>

                <div className="br-hero-actions">
                  <button
                    className="br-btn-primary"
                    onClick={() => navigateToAnalysis()}
                  >
                    <Sparkles size={17} />
                    Start AI analysis
                    <ArrowRight size={16} />
                  </button>

                  <button
                    className="br-btn-quiet"
                    onClick={() => {
                      setShowForm(true);
                      setPage("Projects");
                    }}
                  >
                    <Plus size={17} />
                    Create a project
                  </button>
                </div>

                <div className="br-trust-points">
                  <span>✓ Clear requirements</span>
                  <span>✓ Smarter questions</span>
                  <span>✓ Structured briefs</span>
                </div>
              </div>

              <div
                className="br-visual"
                aria-label="BriefReady AI illustration"
              >
                <div className="br-orbit br-orbit-one" />
                <div className="br-orbit br-orbit-two" />

                <div className="br-ai-core">
                  <span className="br-ai-spark">✧</span>
                  <strong>AI</strong>
                  <small>INSIGHT ENGINE</small>
                </div>

                <div className="br-float-card br-float-top">
                  <span className="br-float-icon">✧</span>
                  <div>
                    <b>AI intelligence</b>
                    <small>Finding project clarity</small>
                  </div>
                </div>

                <div className="br-float-card br-float-bottom">
                  <span className="br-float-check">✓</span>
                  <div>
                    <b>Requirements organised</b>
                    <small>Ready for your review</small>
                  </div>
                </div>

                <div className="br-orbit-node br-node-one">▤</div>
                <div className="br-orbit-node br-node-two">☷</div>
                <div className="br-orbit-node br-node-three">⌘</div>
                <div className="br-orbit-node br-node-four">✓</div>
              </div>
            </section>

            {/* METRICS */}

            <section className="br-stat-grid">
              {[
                [
                  "Total projects",
                  loading ? "…" : total,
                  "Across your workspace",
                  "▦",
                  "green"
                ],
                [
                  "Active projects",
                  loading ? "…" : active,
                  "Currently in progress",
                  "↗",
                  "mint"
                ],
                [
                  "Analyses this session",
                  analysisResult ? 1 : "—",
                  "Latest AI activity",
                  "✧",
                  "blue"
                ],
                [
                  "Pending decisions",
                  "—",
                  "Decision tracking",
                  "◇",
                  "amber"
                ]
              ].map(([label, value, note, icon, tone]) => (
                <article className="br-stat-card" key={label}>
                  <div className={`br-stat-icon ${tone}`}>
                    {icon}
                  </div>

                  <div className="br-stat-label">{label}</div>
                  <div className="br-stat-value">{value}</div>
                  <div className="br-stat-note">{note}</div>
                </article>
              ))}
            </section>

            {/* QUICK ACTIONS AND RECENT PROJECTS */}

            <section className="br-lower-grid">
              <article className="br-content-card br-quick-card">
                <div className="br-card-heading">
                  <div>
                    <span className="br-section-kicker">
                      GET MOVING
                    </span>
                    <h3>Your next step</h3>
                  </div>

                  <span className="br-heading-mark">✦</span>
                </div>

                <p>
                  Start with a project or analyse a client request
                  to uncover what needs clarification.
                </p>

                <div className="br-quick-actions">
                  <button
                    onClick={() => {
                      setShowForm(true);
                      setPage("Projects");
                    }}
                  >
                    <span><Plus size={20} /></span>
                    <div>
                      <b>Create a project</b>
                      <small>Set up a new workspace item</small>
                    </div>
                    <strong>→</strong>
                  </button>

                  <button onClick={() => navigateToAnalysis()}>
                    <span><Sparkles size={20} /></span>
                    <div>
                      <b>Analyse a request</b>
                      <small>Find gaps before development</small>
                    </div>
                    <strong>→</strong>
                  </button>
                </div>
              </article>

              <article className="br-content-card br-project-card">
                <div className="br-card-heading">
                  <div>
                    <span className="br-section-kicker">
                      WORKSPACE ACTIVITY
                    </span>
                    <h3>Recent projects</h3>
                  </div>

                  <button
                    className="br-text-link"
                    onClick={() => setPage("Projects")}
                  >
                    View all →
                  </button>
                </div>

                {loading ? (
                  <div className="br-empty-state">
                    Loading your projects…
                  </div>
                ) : projects.length === 0 ? (
                  <div className="br-empty-state">
                    No projects yet. Create your first project.
                  </div>
                ) : (
                  projects.slice(0, 4).map(project => (
                    <button
                      className="br-project-row"
                      key={project.id}
                      onClick={() => {
                        setSelectedProjectId(String(project.id));
                        navigateToAnalysis(project.id);
                      }}
                    >
                      <span className="br-project-avatar">
                        {(project.name || "P")
                          .slice(0, 1)
                          .toUpperCase()}
                      </span>

                      <span className="br-project-meta">
                        <b>{project.name}</b>
                        <small>
                          {project.description ||
                            "No description provided"}
                        </small>
                      </span>

                      <span className="br-project-status">
                        {project.status || "Created"}
                      </span>

                      <strong>→</strong>
                    </button>
                  ))
                )}
              </article>
            </section>

            <div className="br-footer-note">
              <span>✦</span>
              Built for clarity. Designed for better decisions.
            </div>
          </div>
        )}

        {/* PROJECTS */}

        {page === "Projects" && (
          <div style={{ marginTop: 28 }}>
            <div className="br-page-heading">
              <div>
                <h2>Your Projects</h2>
                <p style={styles.muted}>
                  Create and manage your project workspaces.
                </p>
              </div>

              <button
                style={styles.primary}
                onClick={() => setShowForm(!showForm)}
              >
                {showForm ? <X size={17} /> : <Plus size={17} />}
                {showForm ? "Close form" : "New Project"}
              </button>
            </div>

            {showForm && (
              <form
                onSubmit={createProject}
                style={{
                  ...styles.card,
                  marginTop: 20
                }}
              >
                <h3>Create a Project</h3>

                <label>Project Name</label>
                <input
                  required
                  minLength={2}
                  value={projectName}
                  onChange={e => setProjectName(e.target.value)}
                  placeholder="Enter project name"
                  style={styles.input}
                />

                <label>Project Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="What is this project about?"
                  rows={3}
                  style={styles.input}
                />

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...styles.primary,
                    opacity: saving ? 0.6 : 1
                  }}
                >
                  {saving ? "Creating..." : "Create Project"}
                </button>
              </form>
            )}

            <div style={{ marginTop: 24 }}>
              <div className="br-project-search">
                <Search size={18} />
                <input
                  value={projectSearch}
                  onChange={e => setProjectSearch(e.target.value)}
                  placeholder="Search your projects..."
                />
              </div>

              <div style={{ ...styles.card, marginTop: 17 }}>
                {loading ? (
                  <p>Loading projects...</p>
                ) : filteredProjects.length === 0 ? (
                  <p style={styles.muted}>
                    No matching projects found.
                  </p>
                ) : (
                  filteredProjects.map(project => (
                    <div
                      key={project.id}
                      className="br-managed-project"
                    >
                      <div>
                        <h3>{project.name}</h3>
                        <p style={styles.muted}>
                          {project.description ||
                            "No description provided"}
                        </p>

                        <span className="br-project-status">
                          {project.status || "Created"}
                        </span>
                      </div>

                      <button
                        style={{
                          ...styles.primary,
                          padding: "10px 13px"
                        }}
                        onClick={() =>
                          navigateToAnalysis(project.id)
                        }
                      >
                        Analyse <ArrowRight size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* AI ANALYSIS */}

        {page === "AI Analysis" && (
          <div style={{ marginTop: 28 }}>
            <div style={styles.card}>
              <div className="br-section-kicker">
                BRIEFREADY AI ENGINE
              </div>

              <h2>AI Requirements Analysis</h2>

              <p style={styles.muted}>
                Convert client requests into clear, structured
                requirements using BriefReady AI.
              </p>

              <form onSubmit={runAnalysis}>
                <label>Select Project</label>

                <select
                  value={selectedProjectId}
                  onChange={e =>
                    setSelectedProjectId(e.target.value)
                  }
                  style={styles.input}
                >
                  <option value="">Choose a project</option>

                  {projects.map(project => (
                    <option
                      key={project.id}
                      value={String(project.id)}
                    >
                      {project.name}
                    </option>
                  ))}
                </select>

                <label>Client's Project Request</label>

                <textarea
                  rows={9}
                  value={requestText}
                  onChange={e => setRequestText(e.target.value)}
                  placeholder="Paste the client's complete project request here..."
                  style={styles.input}
                />

                <div className="br-character-count">
                  {requestText.length} characters
                </div>

                {analysisError && (
                  <div className="br-error-message">
                    {analysisError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={analyzing}
                  style={{
                    ...styles.primary,
                    opacity: analyzing ? 0.6 : 1
                  }}
                >
                  <Sparkles size={17} />
                  {analyzing
                    ? "Analyzing with AI..."
                    : "Analyze Requirements"}
                </button>
              </form>

              {analysisResult && (
                <div style={{ marginTop: 22 }}>
                  <button
                    type="button"
                    onClick={saveBrief}
                    disabled={savingBrief || !selectedProjectId}
                    style={{
                      ...styles.primary,
                      opacity:
                        savingBrief || !selectedProjectId
                          ? 0.6
                          : 1
                    }}
                  >
                    <Archive size={17} />
                    {savingBrief
                      ? "Saving Brief..."
                      : "Save Brief to Database"}
                  </button>

                  {saveMessage && (
                    <p
                      style={{
                        color: saveMessage.startsWith("Brief saved")
                          ? "#168653"
                          : "#b42318",
                        marginTop: 12
                      }}
                    >
                      {saveMessage}
                    </p>
                  )}
                </div>
              )}
            </div>

            {analyzing && (
              <div
                style={{
                  ...styles.card,
                  marginTop: 20,
                  textAlign: "center"
                }}
              >
                <Sparkles size={28} color="#07865f" />
                <h3>BriefReady AI is analysing your request...</h3>
                <p style={styles.muted}>
                  Please wait while the AI processes your requirements.
                </p>
              </div>
            )}

            {renderAnalysisResults()}

            {analysisResult && (
              <button
                style={{
                  ...styles.primary,
                  marginTop: 20
                }}
                onClick={() => setPage("Structured Brief")}
              >
                View Structured Brief <ArrowRight size={16} />
              </button>
            )}
          </div>
        )}

        {/* STRUCTURED BRIEF */}

        {page === "Structured Brief" && (
          <div style={{ marginTop: 28 }}>
            <div style={styles.card}>
              <div className="br-section-kicker">
                PROJECT DOCUMENTATION
              </div>

              <h2>Structured Project Brief</h2>

              <p style={styles.muted}>
                Organised project requirements generated by BriefReady AI.
              </p>

              {!analysisResult ? (
                <>
                  <p>No generated brief is available yet.</p>

                  <button
                    style={styles.primary}
                    onClick={() => setPage("AI Analysis")}
                  >
                    Start AI Analysis <ArrowRight size={16} />
                  </button>
                </>
              ) : (
                <>
                  <h3>Original Client Request</h3>

                  <p className="br-original-request">
                    {requestText}
                  </p>

                  <h3>Completeness Score</h3>

                  <div
                    style={{
                      fontSize: 38,
                      fontWeight: 800,
                      color: "#07865f"
                    }}
                  >
                    {Math.round(
                      Number(analysisResult.completeness_score) || 0
                    )}%
                  </div>

                  {resultSections.map(section => (
                    <div key={section.key}>
                      <h3 style={{ color: section.color }}>
                        {section.title}
                      </h3>

                      {(analysisResult[section.key] || []).length > 0 ? (
                        <ul style={{ lineHeight: 2 }}>
                          {analysisResult[section.key].map(
                            (item, index) => (
                              <li key={index}>{item}</li>
                            )
                          )}
                        </ul>
                      ) : (
                        <p style={styles.muted}>
                          No items identified.
                        </p>
                      )}
                    </div>
                  ))}

                  <button
                    style={{
                      ...styles.primary,
                      marginTop: 20
                    }}
                    onClick={saveBrief}
                    disabled={savingBrief || !selectedProjectId}
                  >
                    <Archive size={17} />
                    {savingBrief ? "Saving..." : "Save This Brief"}
                  </button>

                  {saveMessage && <p>{saveMessage}</p>}
                </>
              )}
            </div>
          </div>
        )}

        {/* SAVED BRIEFS */}

        {page === "Saved Briefs" && (
          <div style={{ marginTop: 28 }}>
            <div style={styles.card}>
              <div className="br-section-kicker">
                YOUR DOCUMENT LIBRARY
              </div>

              <h2>Saved Project Briefs</h2>

              <p style={styles.muted}>
                Access and reopen your previously saved project briefs.
              </p>

              <label>Select Project</label>

              <select
                value={selectedProjectId}
                onChange={e => {
                  setSelectedProjectId(e.target.value);
                  setSavedBriefs([]);
                  setBriefsError("");
                }}
                style={styles.input}
              >
                <option value="">Choose a project</option>

                {projects.map(project => (
                  <option
                    key={project.id}
                    value={String(project.id)}
                  >
                    {project.name}
                  </option>
                ))}
              </select>

              <button
                style={styles.primary}
                onClick={() => loadSavedBriefs()}
                disabled={loadingBriefs || !selectedProjectId}
              >
                <Archive size={17} />
                {loadingBriefs ? "Loading..." : "Load Saved Briefs"}
              </button>

              {briefsError && (
                <p style={{ color: "#b42318", marginTop: 15 }}>
                  {briefsError}
                </p>
              )}

              {savedBriefs.length === 0 &&
                !loadingBriefs &&
                !briefsError && (
                  <p style={styles.muted}>
                    No saved briefs loaded yet.
                  </p>
                )}

              {savedBriefs.map(brief => (
                <div
                  key={brief.id}
                  className="br-saved-brief"
                >
                  <div className="br-saved-brief-heading">
                    <b>Brief #{brief.id}</b>

                    <span>
                      {Math.round(
                        Number(brief.completeness_score) || 0
                      )}%
                    </span>
                  </div>

                  <p>{brief.original_text}</p>

                  <small style={styles.muted}>
                    Saved:{" "}
                    {brief.created_at
                      ? new Date(brief.created_at).toLocaleString()
                      : "Date unavailable"}
                  </small>

                  <div>
                    <button
                      style={{
                        ...styles.primary,
                        padding: "9px 14px",
                        marginTop: 13
                      }}
                      onClick={() => openBrief(brief)}
                    >
                      Open Brief <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DECISIONS */}

        {page === "Decisions" && (
          <div style={{ ...styles.card, marginTop: 28 }}>
            <div className="br-section-kicker">
              CLIENT COLLABORATION
            </div>

            <h2>Decision Tracking</h2>

            <p style={styles.muted}>
              Track confirmed client decisions and pending clarifications.
            </p>

            <p>
              The Decisions interface is planned for the next
              development stage. Decision management is not yet
              connected to the backend.
            </p>

            <button
              style={styles.primary}
              onClick={() => setPage("AI Analysis")}
            >
              Go to AI Analysis <ArrowRight size={16} />
            </button>
          </div>
        )}

        {/* PLANNED MODULES */}

        {[
          "Requirements",
          "Evidence Ledger",
          "Clarity Chat",
          "Conflicts & Dependencies",
          "Client Questions",
          "Checklist",
          "Settings"
        ].includes(page) && renderComingSoon(page)}

      </main>
    </div>
  );
}
