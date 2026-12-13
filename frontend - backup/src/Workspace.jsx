
import { useEffect, useState } from "react";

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
      background: "#f5f7fb",
      color: "#182238",
      fontFamily: "Inter, Arial, sans-serif"
    },
    sidebar: {
      width: 245,
      minHeight: "100vh",
      boxSizing: "border-box",
      background: "#111b32",
      color: "white",
      padding: "28px 17px",
      display: "flex",
      flexDirection: "column",
      flexShrink: 0
    },
    logo: {
      fontSize: 23,
      fontWeight: 800,
      letterSpacing: "-1px",
      padding: "0 12px 35px"
    },
    nav: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    },
    navButton: {
      border: 0,
      textAlign: "left",
      padding: "13px 14px",
      borderRadius: 9,
      fontSize: 14,
      cursor: "pointer"
    },
    main: {
      flex: 1,
      padding: "34px 4%",
      minWidth: 0
    },
    muted: {
      color: "#78849a"
    },
    card: {
      background: "white",
      border: "1px solid #e7ebf2",
      borderRadius: 14,
      padding: 22,
      boxShadow: "0 3px 12px rgba(20,35,65,.03)"
    },
    primary: {
      background: "#365cf5",
      color: "white",
      border: 0,
      borderRadius: 9,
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
      gap: 16,
      margin: "24px 0"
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
          "Content-Type": "application/json"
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
      color: "#168653",
      background: "#eaf7ef"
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
      color: "#365cf5",
      background: "#eef2ff"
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
            color: "#365cf5",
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
    <div style={styles.app}>

      {/* SIDEBAR */}

      <aside style={styles.sidebar}>
        <div style={styles.logo}>
          BriefReady<span style={{ color: "#7f9aff" }}>.</span>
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
                color: page === item.name ? "white" : "#aab5ca",
                background: page === item.name
                  ? "#293b61"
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

      <main style={styles.main}>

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
          <>
            <section style={{ marginTop: 30 }}>
              <h1 style={{
                fontSize: 29,
                marginBottom: 8
              }}>
                Welcome to your workspace.
              </h1>

              <p style={styles.muted}>
                Turn unclear project requests into structured,
                actionable briefs.
              </p>
            </section>

            <div style={styles.grid}>
              {[
                ["Total Projects", total, "All your projects"],
                ["Active Projects", active, "Currently active"],
                [
                  "Requirements Analyzed",
                  analysisResult ? 1 : "—",
                  "Latest analysis in this session"
                ],
                [
                  "Pending Decisions",
                  "—",
                  "Decision tracking"
                ]
              ].map(([label, value, note]) => (
                <div key={label} style={styles.card}>
                  <div style={{
                    ...styles.muted,
                    fontSize: 13
                  }}>
                    {label}
                  </div>

                  <div style={{
                    fontSize: 30,
                    fontWeight: 800,
                    margin: "12px 0 5px"
                  }}>
                    {loading ? "…" : value}
                  </div>

                  <div style={{
                    ...styles.muted,
                    fontSize: 12
                  }}>
                    {note}
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              ...styles.card,
              marginTop: 20
            }}>
              <h3 style={{ marginTop: 0 }}>
                Get started
              </h3>

              <p style={styles.muted}>
                Create a project, add the client's request,
                and use AI to identify missing requirements.
              </p>

              <button
                style={styles.primary}
                onClick={() => {
                  setPage("Projects");
                  setShowForm(true);
                }}
              >
                ＋ Create a project
              </button>

              <button
                style={{
                  ...styles.primary,
                  marginLeft: 10,
                  background: "#111b32"
                }}
                onClick={() => setPage("AI Analysis")}
              >
                ✧ Start AI Analysis
              </button>
            </div>

            <div style={{
              ...styles.card,
              marginTop: 20
            }}>
              <h3 style={{ marginTop: 0 }}>
                Recent Projects
              </h3>

              {loading ? (
                <p style={styles.muted}>
                  Loading projects...
                </p>
              ) : projects.length === 0 ? (
                <p style={styles.muted}>
                  No projects yet. Create your first project.
                </p>
              ) : (
                projects.slice(0, 5).map(p => (
                  <div
                    key={p.id}
                    style={{
                      padding: "13px 0",
                      borderTop: "1px solid #edf0f5"
                    }}
                  >
                    <b>{p.name}</b>

                    <div style={{
                      ...styles.muted,
                      fontSize: 13,
                      marginTop: 5
                    }}>
                      {p.description || "No description provided"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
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
                      background: "#168653",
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
                    color: "#365cf5"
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
                      color: "#365cf5",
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
