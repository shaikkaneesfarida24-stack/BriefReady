
import { useEffect, useState } from "react";
import "./Workspace.css";

const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function Workspace({ onLogout }) {
  const [page, setPage] = useState("Overview");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const [requestText, setRequestText] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  // Saved brief states
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [savingBrief, setSavingBrief] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedBriefs, setSavedBriefs] = useState([]);
  const [loadingBriefs, setLoadingBriefs] = useState(false);
  const [briefsError, setBriefsError] = useState("");

  const token = localStorage.getItem("briefready_token");

  const navItems = [
    { name: "Overview", icon: "◫" },
    { name: "Projects", icon: "▤" },
    { name: "AI Analysis", icon: "✧" },
    { name: "Structured Brief", icon: "☷" },
    { name: "Saved Briefs", icon: "▣" },
    { name: "Decisions", icon: "✓" }
  ];

  const styles = {
    app: {
      minHeight: "100vh",
      display: "flex",
      background: "linear-gradient(135deg, #f2faf6 0%, #f8fcfa 48%, #eef8f3 100%)",
      color: "#101b3a",
      fontFamily: "Inter, Arial, sans-serif"
    },
    sidebar: {
      width: 258,
      minHeight: "100vh",
      boxSizing: "border-box",
      background: "linear-gradient(180deg, #0b1735 0%, #101f49 58%, #0b1735 100%)",
      color: "white",
      padding: "28px 17px",
      display: "flex",
      flexDirection: "column",
      flexShrink: 0
    },
    logo: {
      fontSize: 24,
      fontWeight: 850,
      letterSpacing: "-1.2px",
      padding: "0 12px 38px"
    },
    nav: {
      display: "flex",
      flexDirection: "column",
      gap: 9
    },
    navButton: {
      border: 0,
      textAlign: "left",
      padding: "14px 14px",
      borderRadius: 12,
      fontSize: 14,
      cursor: "pointer"
    },
    main: {
      flex: 1,
      padding: "30px clamp(22px, 3.4vw, 56px)",
      minWidth: 0
    },
    muted: {
      color: "#71877e"
    },
    card: {
      background: "rgba(255,255,255,.92)",
      border: "1px solid #dcece5",
      borderRadius: 18,
      padding: 24,
      boxShadow: "0 12px 32px rgba(27,57,112,.065)"
    },
    primary: {
      background: "linear-gradient(115deg, #10a37f, #087f63 65%, #075c4b)",
      color: "white",
      border: 0,
      borderRadius: 11,
      padding: "12px 18px",
      fontWeight: 700,
      cursor: "pointer"
    },
    input: {
      width: "100%",
      boxSizing: "border-box",
      padding: 12,
      border: "1px solid #dce2ec",
      borderRadius: 8,
      marginTop: 7,
      marginBottom: 16,
      fontSize: 14,
      fontFamily: "inherit"
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))",
      gap: 17,
      margin: "25px 0"
    }
  };

  // LOAD PROJECTS

  async function loadProjects() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/projects/`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load projects.");
      }

      setProjects(
        Array.isArray(data)
          ? data
          : data.projects || data.items || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  // CREATE PROJECT

  async function createProject(e) {
    e.preventDefault();

    setSaving(true);
    setError("");

    try {
      const response = await fetch(`${API}/projects/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: projectName.trim(),
          description: description.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Project creation failed.");
      }

      setProjectName("");
      setDescription("");
      setShowForm(false);
      setSelectedProjectId(String(data.id));

      await loadProjects();

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  // RUN AI ANALYSIS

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
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          original_text: requestText.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "AI analysis failed.");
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

  // SAVE BRIEF TO DATABASE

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
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not save brief.");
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

  // LOAD SAVED BRIEFS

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
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not load saved briefs."
        );
      }

      setSavedBriefs(Array.isArray(data) ? data : []);

    } catch (err) {
      setBriefsError(err.message);
    } finally {
      setLoadingBriefs(false);
    }
  }

  const total = projects.length;

  const active = projects.filter(
    p => p.status === "active"
  ).length;

  const resultSections = [
    {
      title: "Confirmed Requirements",
      key: "confirmed_requirements",
      color: "#0f9f75",
      background: "#e9f7f0"
    },
    {
      title: "Unclear Requirements",
      key: "unclear_requirements",
      color: "#b7791f",
      background: "#fff7e6"
    },
    {
      title: "Missing Requirements",
      key: "missing_requirements",
      color: "#d14c4c",
      background: "#fff0f0"
    },
    {
      title: "Questions for the Client",
      key: "client_questions",
      color: "#087f63",
      background: "#edf8f3"
    }
  ];

  // DISPLAY ANALYSIS RESULTS

  function renderAnalysisResults() {
    if (!analysisResult) return null;

    return (
      <>
        <div style={{
          ...styles.card,
          marginTop: 22,
          textAlign: "center"
        }}>
          <div style={styles.muted}>
            Requirements Completeness Score
          </div>

          <div style={{
            fontSize: 46,
            fontWeight: 800,
            color: "#087f63",
            margin: 12
          }}>
            {Math.round(analysisResult.completeness_score)}%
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
                marginTop: 18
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
                <p style={styles.muted}>
                  No items identified.
                </p>
              )}
            </div>
          );
        })}
      </>
    );
  }

  return (
    <div className="workspace-app" style={styles.app}>

      {/* SIDEBAR */}

      <aside className="workspace-sidebar" style={styles.sidebar}>
        <div style={styles.logo}>
          BriefReady<span style={{ color: "#67d6b1" }}>.</span>
        </div>

        <div style={{
          color: "#8794ad",
          fontSize: 11,
          fontWeight: 700,
          padding: "0 12px 12px"
        }}>
          WORKSPACE
        </div>

        <nav style={styles.nav}>
          {navItems.map(item => (
            <button
              key={item.name}
              onClick={() => setPage(item.name)}
              style={{
                ...styles.navButton,
                color: page === item.name ? "white" : "#c2cce0",
                background: page === item.name
                  ? "linear-gradient(110deg, #087f63, #075c4b)"
                  : "transparent",
                width: "100%"
              }}
            >
              <span style={{ marginRight: 12 }}>
                {item.icon}
              </span>
              {item.name}
            </button>
          ))}
        </nav>

        <div style={{
          marginTop: "auto",
          borderTop: "1px solid #2b3851",
          paddingTop: 18
        }}>
          <div style={{
            color: "#aab5ca",
            fontSize: 12,
            margin: "0 10px 14px"
          }}>
            Requirements intelligence workspace
          </div>

          <button
            onClick={onLogout}
            style={{
              ...styles.navButton,
              width: "100%",
              color: "#ffb6b6",
              background: "transparent"
            }}
          >
            ↪ Sign out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="workspace-main" style={styles.main}>

        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 15,
          flexWrap: "wrap",
          borderBottom: "1px solid #e5eaf1",
          paddingBottom: 20
        }}>
          <div>
            <div style={{
              fontSize: 13,
              ...styles.muted
            }}>
              ASCENDRA / BRIEFREADY
            </div>

            <h2 style={{
              margin: "7px 0 0",
              fontSize: 25
            }}>
              {page}
            </h2>
          </div>

          <div style={{
            fontSize: 13,
            color: "#66738a"
          }}>
            Project Intelligence Platform
          </div>
        </header>

        {error && (
          <div style={{
            background: "#fff0f0",
            color: "#b42318",
            padding: 13,
            borderRadius: 8,
            marginTop: 18
          }}>
            {error}
          </div>
        )}

        {/* OVERVIEW */}

        {page === "Overview" && (
          <div className="br-overview">
            <section className="br-welcome-row">
              <div>
                <div className="br-eyebrow"><span className="br-eyebrow-dot" /> YOUR PROJECT COMMAND CENTRE</div>
                <h1>Good to see you again.</h1>
                <p>Bring every project requirement into focus. Turn uncertainty into a clear plan.</p>
              </div>
              <div className="br-date-pill"><span className="br-live-dot" /> Workspace active</div>
            </section>

            <section className="br-hero-panel">
              <div className="br-hero-copy">
                <div className="br-hero-kicker"><span>✦</span> BRIEFREADY INTELLIGENCE</div>
                <h2>Clarity first.<br/><em>Better projects follow.</em></h2>
                <p>Analyse client requests, uncover missing details and shape stronger project briefs — all in one workspace.</p>
                <div className="br-hero-actions">
                  <button className="br-btn-primary" onClick={() => { setPage("AI Analysis"); }}> <span>✧</span> Start AI analysis <b>→</b></button>
                  <button className="br-btn-quiet" onClick={() => { setPage("Projects"); setShowForm(true); }}>＋ Create a project</button>
                </div>
                <div className="br-trust-points"><span>✓ Clear requirements</span><span>✓ Smarter questions</span><span>✓ Structured briefs</span></div>
              </div>
              <div className="br-visual" aria-label="BriefReady AI requirements illustration">
                <div className="br-orbit br-orbit-one"/><div className="br-orbit br-orbit-two"/>
                <div className="br-ai-core"><span className="br-ai-spark">✧</span><strong>AI</strong><small>INSIGHT ENGINE</small></div>
                <div className="br-float-card br-float-top"><span className="br-float-icon">✧</span><div><b>AI intelligence</b><small>Finding project clarity</small></div><i/></div>
                <div className="br-float-card br-float-bottom"><span className="br-float-check">✓</span><div><b>Requirements organised</b><small>Ready for your review</small></div></div>
                <div className="br-orbit-node br-node-one">▤</div><div className="br-orbit-node br-node-two">☷</div><div className="br-orbit-node br-node-three">⌘</div><div className="br-orbit-node br-node-four">✓</div>
              </div>
            </section>

            <section className="br-stat-grid">
              {[
                ["Total projects", loading ? "…" : total, "Across your workspace", "▦", "green"],
                ["Active projects", loading ? "…" : active, "Currently in progress", "↗", "mint"],
                ["Analyses this session", analysisResult ? 1 : "—", "Latest AI activity", "✧", "blue"],
                ["Pending decisions", "—", "Decision tracking", "◇", "amber"]
              ].map(([label, value, note, icon, tone]) => (
                <article className="br-stat-card" key={label}>
                  <div className={`br-stat-icon ${tone}`}>{icon}</div>
                  <div className="br-stat-label">{label}</div>
                  <div className="br-stat-value">{value}</div>
                  <div className="br-stat-note">{note}</div>
                </article>
              ))}
            </section>

            <section className="br-lower-grid">
              <article className="br-content-card br-quick-card">
                <div className="br-card-heading"><div><span className="br-section-kicker">GET MOVING</span><h3>Your next step</h3></div><span className="br-heading-mark">✦</span></div>
                <p>Start with a project or paste a client request to let BriefReady uncover what needs clarification.</p>
                <div className="br-quick-actions">
                  <button onClick={() => { setPage("Projects"); setShowForm(true); }}><span>＋</span><div><b>Create a project</b><small>Set up a new workspace item</small></div><strong>→</strong></button>
                  <button onClick={() => setPage("AI Analysis")}><span>✧</span><div><b>Analyse a request</b><small>Find gaps before development</small></div><strong>→</strong></button>
                </div>
              </article>
              <article className="br-content-card br-project-card">
                <div className="br-card-heading"><div><span className="br-section-kicker">WORKSPACE ACTIVITY</span><h3>Recent projects</h3></div><button className="br-text-link" onClick={() => setPage("Projects")}>View all →</button></div>
                {loading ? <div className="br-empty-state">Loading your projects…</div> : projects.length === 0 ? <div className="br-empty-state">No projects yet. Create your first project to get started.</div> : projects.slice(0, 4).map(p => (
                  <button className="br-project-row" key={p.id} onClick={() => { setSelectedProjectId(String(p.id)); setPage("AI Analysis"); setAnalysisResult(null); setSaveMessage(""); }}>
                    <span className="br-project-avatar">{(p.name || "P").slice(0,1).toUpperCase()}</span>
                    <span className="br-project-meta"><b>{p.name}</b><small>{p.description || "No description provided"}</small></span>
                    <span className="br-project-status">{p.status || "Created"}</span><strong>→</strong>
                  </button>
                ))}
              </article>
            </section>
            <div className="br-footer-note"><span>✦</span> Built for clarity. Designed for better decisions.</div>
          </div>
        )}

        {/* PROJECTS */}

        {page === "Projects" && (
          <>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 28,
              gap: 12,
              flexWrap: "wrap"
            }}>
              <div>
                <h2 style={{ marginBottom: 5 }}>
                  Your Projects
                </h2>

                <p style={styles.muted}>
                  Create and manage your project requirements.
                </p>
              </div>

              <button
                style={styles.primary}
                onClick={() => setShowForm(!showForm)}
              >
                ＋ New Project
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

            <div style={{
              ...styles.card,
              marginTop: 20
            }}>
              {loading ? (
                <p>Loading projects...</p>
              ) : projects.length === 0 ? (
                <p style={styles.muted}>
                  No projects found. Select New Project to create one.
                </p>
              ) : (
                projects.map(p => (
                  <div
                    key={p.id}
                    style={{
                      padding: "17px 0",
                      borderBottom: "1px solid #edf0f5"
                    }}
                  >
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 10
                    }}>
                      <b>{p.name}</b>

                      <span style={{
                        color: "#23865b",
                        fontSize: 12
                      }}>
                        {p.status || "Created"}
                      </span>
                    </div>

                    <p style={{
                      ...styles.muted,
                      fontSize: 13
                    }}>
                      {p.description || "No description provided"}
                    </p>

                    <button
                      onClick={() => {
                        setSelectedProjectId(String(p.id));
                        setPage("AI Analysis");
                        setAnalysisResult(null);
                        setSaveMessage("");
                      }}
                      style={{
                        ...styles.primary,
                        padding: "9px 13px",
                        fontSize: 12
                      }}
                    >
                      Analyze Requirements →
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* AI ANALYSIS */}

        {page === "AI Analysis" && (
          <div style={{ marginTop: 28 }}>
            <div style={styles.card}>
              <h2>AI Requirements Analysis</h2>

              <p style={styles.muted}>
                Convert vague client requests into clear,
                structured requirements using BriefReady AI.
              </p>

              <form onSubmit={runAnalysis}>

                <label>Select Project</label>

                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  style={styles.input}
                >
                  <option value="">Choose a project</option>

                  {projects.map(p => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <label>Client's Project Request</label>

                <textarea
                  rows={8}
                  value={requestText}
                  onChange={e => setRequestText(e.target.value)}
                  placeholder="Example: I need a website for my college where students can view announcements, register for events and contact faculty..."
                  style={styles.input}
                />

                {analysisError && (
                  <p style={{
                    color: "#b42318",
                    background: "#fff0f0",
                    padding: 12,
                    borderRadius: 8
                  }}>
                    {analysisError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={analyzing}
                  style={{
                    ...styles.primary,
                    opacity: analyzing ? 0.6 : 1
                  }}
                >
                  {analyzing
                    ? "Analyzing with AI..."
                    : "✧ Analyze Requirements"}
                </button>
              </form>

              {analysisResult && (
                <div style={{ marginTop: 18 }}>

                  <button
                    type="button"
                    onClick={saveBrief}
                    disabled={savingBrief || !selectedProjectId}
                    style={{
                      ...styles.primary,
                      background: "#0f9f75",
                      opacity:
                        savingBrief || !selectedProjectId ? 0.6 : 1
                    }}
                  >
                    {savingBrief
                      ? "Saving Brief..."
                      : "Save Brief to Database"}
                  </button>

                  {saveMessage && (
                    <p style={{
                      color: saveMessage.startsWith("Brief saved")
                        ? "#168653"
                        : "#b42318",
                      marginTop: 12
                    }}>
                      {saveMessage}
                    </p>
                  )}

                </div>
              )}
            </div>

            {analyzing && (
              <div style={{
                ...styles.card,
                marginTop: 20,
                textAlign: "center"
              }}>
                <p>BriefReady AI is analyzing your request...</p>
                <p style={styles.muted}>
                  Please wait while Ollama processes the requirements.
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
                View Structured Brief →
              </button>
            )}
          </div>
        )}

        {/* STRUCTURED BRIEF */}

        {page === "Structured Brief" && (
          <div style={{ marginTop: 28 }}>
            <div style={styles.card}>
              <h2>Structured Project Brief</h2>

              <p style={styles.muted}>
                Organized project requirements generated by BriefReady AI.
              </p>

              {!analysisResult ? (
                <>
                  <p>No generated brief is available yet.</p>

                  <button
                    style={styles.primary}
                    onClick={() => setPage("AI Analysis")}
                  >
                    Start AI Analysis →
                  </button>
                </>
              ) : (
                <>
                  <h3>Original Client Request</h3>

                  <p style={{
                    background: "#f5f7fb",
                    padding: 15,
                    borderRadius: 8,
                    lineHeight: 1.7
                  }}>
                    {requestText}
                  </p>

                  <h3>Completeness Score</h3>

                  <div style={{
                    fontSize: 34,
                    fontWeight: 800,
                    color: "#087f63"
                  }}>
                    {Math.round(analysisResult.completeness_score)}%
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

                  <p style={{
                    ...styles.muted,
                    fontSize: 12,
                    borderTop: "1px solid #edf0f5",
                    paddingTop: 12
                  }}>
                    This brief is stored in the BriefReady database.
                    You can access it anytime through Saved Briefs.
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* SAVED BRIEFS */}

        {page === "Saved Briefs" && (
          <div style={{ marginTop: 28 }}>

            <div style={styles.card}>
              <h2>Saved Project Briefs</h2>

              <p style={styles.muted}>
                Access and reopen your previously saved project requirements.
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

                {projects.map(p => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>

              <button
                style={styles.primary}
                onClick={() => loadSavedBriefs()}
                disabled={loadingBriefs || !selectedProjectId}
              >
                {loadingBriefs ? "Loading..." : "Load Saved Briefs"}
              </button>

              {briefsError && (
                <p style={{ color: "#b42318" }}>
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
                  style={{
                    borderTop: "1px solid #edf0f5",
                    padding: "20px 0",
                    marginTop: 20
                  }}
                >
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap"
                  }}>
                    <b>Brief #{brief.id}</b>

                    <span style={{
                      color: "#087f63",
                      fontWeight: 700
                    }}>
                      {Math.round(brief.completeness_score)}%
                    </span>
                  </div>

                  <p style={{ lineHeight: 1.7 }}>
                    {brief.original_text}
                  </p>

                  <p style={styles.muted}>
                    Saved: {new Date(brief.created_at).toLocaleString()}
                  </p>

                  <button
                    style={{
                      ...styles.primary,
                      padding: "9px 14px"
                    }}
                    onClick={() => {
                      setRequestText(brief.original_text);

                      setAnalysisResult({
                        confirmed_requirements:
                          brief.confirmed_requirements,
                        unclear_requirements:
                          brief.unclear_requirements,
                        missing_requirements:
                          brief.missing_requirements,
                        client_questions:
                          brief.client_questions,
                        completeness_score:
                          brief.completeness_score
                      });

                      setSelectedProjectId(String(brief.project_id));
                      setPage("Structured Brief");
                    }}
                  >
                    Open Brief →
                  </button>
                </div>
              ))}

            </div>
          </div>
        )}

        {/* DECISIONS */}

        {page === "Decisions" && (
          <div style={{
            ...styles.card,
            marginTop: 28
          }}>
            <h2>Decision Tracking</h2>

            <p style={styles.muted}>
              Track confirmed client decisions and pending clarifications.
            </p>

            <p>
              Decision management will be connected to the backend
              in the next development step.
            </p>

            <button
              style={styles.primary}
              onClick={() => setPage("AI Analysis")}
            >
              Go to AI Analysis →
            </button>
          </div>
        )}

      </main>
    </div>
  );
}
