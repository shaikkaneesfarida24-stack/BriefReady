



import { useEffect, useState } from "react";
import {
  ArrowRight, Sparkles, ShieldCheck, FileCheck2,
  MessageSquareText, Menu, X, CheckCircle2, Zap,
  BrainCircuit, Network, FileText, Target, ChevronRight,
  LockKeyhole, Mail, User, Eye, EyeOff, CircleHelp,
  Layers3, Activity, Workflow, Search, Clock3
} from "lucide-react";
import "./App.css";
import Workspace from "./Workspace";
const API = import.meta.env.VITE_API_URL || "https://briefready-api-7ymy.onrender.com";
const DEMO_EMAIL = "demo@briefready.ai";
const DEMO_PASSWORD = "BriefReady@2026";
console.log("BriefReady API:", API);
const slides = [
  {
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1400&q=85",
    title: "Turn ideas into clear plans",
    description: "Transform project requests into structured, actionable briefs."
  },
  {
    image: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1400&q=85",
    title: "Build with better collaboration",
    description: "Bring clients and developers together through clarity."
  },
  {
    image: "https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=1400&q=85",
    title: "Let AI uncover what is missing",
    description: "Identify unclear requirements before development begins."
  },
  {
    image: "https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1400&q=85",
    title: "Make every decision count",
    description: "Keep requirements, questions and decisions organised."
  }
];
const realWorldPhotos = [
  {
    image: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1000&q=85",
    title: "Team Collaboration",
    category: "WORKING TOGETHER"
  },
  {
    image: "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1000&q=85",
    title: "Modern Workspaces",
    category: "CREATIVE ENVIRONMENTS"
  },
  {
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1000&q=85",
    title: "Digital Innovation",
    category: "TECHNOLOGY"
  },
  {
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1000&q=85",
    title: "Learning Together",
    category: "STUDENT COLLABORATION"
  },
  {
    image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1000&q=85",
    title: "Building Ideas",
    category: "TEAM INNOVATION"
  },
  {
    image: "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1000&q=85",
    title: "Professional Spaces",
    category: "THE FUTURE OF WORK"
  }
];

const features = [
  {
    icon: <BrainCircuit />,
    title: "Requirement Intelligence",
    description: "Separate confirmed, unclear and missing requirements with AI-powered analysis.",
    number: "01"
  },
  {
    icon: <ShieldCheck />,
    title: "Evidence Ledger",
    description: "Connect original client statements with the interpretations made by the system.",
    number: "02"
  },
  {
    icon: <MessageSquareText />,
    title: "AI Clarity Chat",
    description: "Prepare specific, meaningful questions to resolve uncertainty.",
    number: "03"
  },
  {
    icon: <Network />,
    title: "Conflict Detection",
    description: "Discover conflicting requirements, dependencies and potential project risks.",
    number: "04"
  },
  {
    icon: <Clock3 />,
    title: "Decision History",
    description: "Keep track of accepted, rejected and postponed project decisions.",
    number: "05"
  },
  {
    icon: <FileCheck2 />,
    title: "Smart Brief Generator",
    description: "Transform analysed requirements into a structured, editable project brief.",
    number: "06"
  }
];

const steps = [
  {
    number: "01",
    title: "Submit a request",
    text: "Start with a client message, document or project description."
  },
  {
    number: "02",
    title: "Analyse requirements",
    text: "Discover confirmed, unclear and missing details."
  },
  {
    number: "03",
    title: "Resolve uncertainty",
    text: "Generate useful questions and clarify important decisions."
  },
  {
    number: "04",
    title: "Generate your brief",
    text: "Build a structured foundation for confident development."
  }
];

function App() {
  const [slide, setSlide] = useState(0);
  const [authMode, setAuthMode] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
const [isAuthenticated, setIsAuthenticated] = useState(false);
const [fullName, setFullName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [authError, setAuthError] = useState("");
const [authNotice, setAuthNotice] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlide(current => (current + 1) % slides.length);
    }, 4200);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!authMode) return;

    const handleEscape = event => {
      if (event.key === "Escape") setAuthMode("");
    };

    document.addEventListener("keydown", handleEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [authMode]);

  const openAuth = mode => {
    setAuthMode(mode);
    setMenuOpen(false);
    setShowPassword(false);
    setAuthError("");
    setAuthNotice("");
  };

const handleAuthSubmit = async (event) => {
  event.preventDefault();

  setAuthError("");
  setAuthNotice("");
  setIsSubmitting(true);

  const isRegistering = authMode === "register";

  try {
    const response = await fetch(
      `${API}/auth/${isRegistering ? "register" : "login"}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(
          isRegistering
            ? { name: fullName.trim(), email: email.trim(), password }
            : { email: email.trim(), password }
        )
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        typeof data.detail === "string"
          ? data.detail
          : "Authentication failed. Please check your details."
      );
    }

    if (isRegistering) {
      setAuthMode("login");
      setPassword("");
      setAuthNotice("Account created successfully! Please sign in.");
    } else {
      localStorage.setItem("briefready_token", data.access_token);
setAuthNotice("Login successful!");
setAuthMode("");
setIsAuthenticated(true);
    }
  } catch (error) {
    setAuthError(
      error.message || "Unable to connect to the server."
    );
  } finally {
    setIsSubmitting(false);
  }
};
const handleDemoLogin = async () => {
  setAuthError("");
  setAuthNotice("");
  setIsSubmitting(true);

  try {
    const response = await fetch(`${API}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail || "Demo login failed. Please try again."
      );
    }

    localStorage.setItem("briefready_token", data.access_token);
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setAuthMode("");
    setIsAuthenticated(true);

  } catch (error) {
    setAuthError(error.message || "Unable to connect to the server.");
  } finally {
    setIsSubmitting(false);
  }
};
if (isAuthenticated) {
  return (
    <Workspace
      onLogout={() => {
        localStorage.removeItem("briefready_token");
        setIsAuthenticated(false);
      }}
    />
  );
}

  return (
    <main className="site">
      <div className="ambient-background" aria-hidden="true">
        <span>{"{ }"}</span>
        <span>{"</>"}</span>
        <span>AI</span>
        <span>0101</span>
        <span>{"[ ]"}</span>
        <span>{"{...}"}</span>
        <span>01 / 10</span>
        <span>{"</AI>"}</span>
      </div>

      <header className="navbar">
        <a className="brand" href="#home" aria-label="BriefReady home">
          <span className="brand-icon"><Sparkles size={22} /></span>
          <span className="brand-name">Brief<span>Ready</span></span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#showcase" onClick={() => setMenuOpen(false)}>Product</a>
          <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
        </nav>

        <div className="nav-actions">
          <button className="login-link" onClick={() => openAuth("login")}>
            Log in
          </button>
          <button className="nav-cta" onClick={() => openAuth("register")}>
            Get started <ArrowRight size={16} />
          </button>
        </div>
      </header>

      <section className="hero" id="home">
        <div className="hero-grid-pattern" aria-hidden="true" />
        <div className="hero-content">
          <div className="eyebrow">
            <Sparkles size={15} /> AI-POWERED PROJECT INTELLIGENCE
          </div>

          <h1>
            Great projects begin with <span>clear thinking.</span>
          </h1>

          <p className="hero-description">
            Turn vague project requests into structured briefs.
            Discover missing requirements, ask smarter questions
            and build with confidence.
          </p>

          <div className="hero-buttons">
            <button className="primary-button" onClick={() => openAuth("register")}>
              Start building <ArrowRight size={18} />
            </button>
            <a className="secondary-button" href="#how">
              Explore how it works <ChevronRight size={16} />
            </a>
          </div>

          <div className="hero-points">
            <span><CheckCircle2 size={16} /> Clear requirements</span>
            <span><CheckCircle2 size={16} /> Better questions</span>
            <span><CheckCircle2 size={16} /> Structured briefs</span>
          </div>

          <div className="hero-proof">
            <span className="proof-icon"><ShieldCheck size={17} /></span>
            <span>Built for clarity. Designed for better decisions.</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="hero-3d-core">
            <div className="core-glow" />
            <div className="core-ring ring-one" />
            <div className="core-ring ring-two" />
            <div className="core-center">
              <BrainCircuit size={54} strokeWidth={1.35} />
              <span>AI</span>
            </div>
            <div className="core-node node-one"><FileCheck2 size={20} /></div>
            <div className="core-node node-two"><MessageSquareText size={20} /></div>
            <div className="core-node node-three"><Network size={20} /></div>
            <div className="core-node node-four"><ShieldCheck size={20} /></div>
          </div>

          <div className="hero-mini-card mini-top">
            <span className="mini-card-icon"><Sparkles size={16} /></span>
            <span><strong>AI intelligence</strong><small>Analysing project clarity</small></span>
            <span className="live-dot" />
          </div>

          <div className="hero-mini-card mini-bottom">
            <span className="mini-card-icon"><CheckCircle2 size={17} /></span>
            <span><strong>Requirements organised</strong><small>Ready for review</small></span>
          </div>

          <div className="hero-visual-caption">
            <span className="caption-line" />
            <span>ONE WORKSPACE. CLEARER PROJECTS.</span>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <span>LESS GUESSWORK</span><i />
        <span>SMARTER QUESTIONS</span><i />
        <span>TRACEABLE DECISIONS</span><i />
        <span>BETTER PROJECT BRIEFS</span>
      </section>

      <section className="showcase-section" id="showcase">
        <div className="section-heading">
          <span className="eyebrow">INSIDE BRIEFREADY</span>
          <h2>See the intelligence <span>behind the clarity.</span></h2>
          <p>A connected workspace designed to turn scattered ideas into organised project knowledge.</p>
        </div>

        <div className="showcase-layout">
          <div className="showcase-copy">
            <span className="showcase-index">01 / REQUIREMENT ANALYSIS</span>
            <h3>Understand what the client actually needs.</h3>
            <p>
              BriefReady separates what is confirmed from what is uncertain
              and what still needs an answer. No more treating assumptions
              as requirements.
            </p>
            <ul>
              <li><CheckCircle2 size={17} /> Confirmed requirements</li>
              <li><CheckCircle2 size={17} /> Unclear statements</li>
              <li><CheckCircle2 size={17} /> Missing project decisions</li>
            </ul>
            <a href="#features" className="text-link">
              Explore intelligence features <ArrowRight size={16} />
            </a>
          </div>

          <div className="dashboard-preview">
            <div className="dashboard-topbar">
              <div className="dashboard-brand"><span /> BriefReady <small>WORKSPACE</small></div>
              <div className="dashboard-top-actions">
                <span><Search size={14} /></span>
                <span className="avatar">F</span>
              </div>
            </div>

            <div className="dashboard-body">
              <div className="dashboard-welcome">
                <div><small>PROJECT OVERVIEW</small><h4>Website Redesign</h4></div>
                <span className="status-pill"><i /> Analysed</span>
              </div>

              <div className="dashboard-score">
                <div className="score-circle"><strong>78</strong><small>/100</small></div>
                <div><strong>Project clarity score</strong><p>Some details need your attention.</p><span className="score-progress"><i /></span></div>
              </div>

              <div className="requirement-columns">
                <div className="requirement-box confirmed">
                  <span><CheckCircle2 size={15} /> Confirmed</span>
                  <strong>08</strong><small>Requirements</small>
                </div>
                <div className="requirement-box unclear">
                  <span><CircleHelp size={15} /> Unclear</span>
                  <strong>03</strong><small>Statements</small>
                </div>
                <div className="requirement-box missing">
                  <span><Target size={15} /> Missing</span>
                  <strong>04</strong><small>Decisions</small>
                </div>
              </div>

              <div className="dashboard-bottom">
                <div><span className="dashboard-label">LATEST ANALYSIS</span><strong>Client requirements review</strong><small>Updated just now</small></div>
                <span className="dashboard-arrow"><ArrowRight size={17} /></span>
              </div>
            </div>
            <div className="dashboard-decoration" />
          </div>
        </div>

        <div className="visual-gallery">
          <div className="gallery-card gallery-large">
            <img src={slides[2].image} alt="Developer workspace representing AI analysis" />
            <div className="gallery-overlay"><span>INTELLIGENCE ENGINE</span><strong>From vague words to meaningful insights.</strong></div>
          </div>
          <div className="gallery-card">
            <img src={slides[1].image} alt="Collaborative project team" />
            <div className="gallery-overlay"><span>COLLABORATION</span><strong>Keep everyone aligned.</strong></div>
          </div>
          <div className="gallery-card">
            <img src={slides[3].image} alt="Team working on a digital project" />
            <div className="gallery-overlay"><span>PROJECT CLARITY</span><strong>Make decisions with confidence.</strong></div>
          </div>
        </div>
      </section>

     <section className="real-world-section">
  <div className="section-heading">
    <span className="eyebrow">IDEAS COME TO LIFE</span>
    <h2>Where people, ideas and <span>technology connect.</span></h2>
    <p>
      Great projects are built through collaboration,
      creativity and the courage to turn ideas into reality.
    </p>
  </div>

  <div className="real-world-grid">
    {realWorldPhotos.map((photo, index) => (
      <article className="real-world-card" key={photo.title}>
        <img src={photo.image} alt={photo.title} loading="lazy" />
        <div className="real-world-overlay">
          <span>{photo.category}</span>
          <h3>{photo.title}</h3>
          <span className="real-world-number">
            0{index + 1}
          </span>
        </div>
      </article>
    ))}
  </div>
</section>
      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="eyebrow">THE BRIEFREADY INTELLIGENCE SYSTEM</span>
          <h2>Six engines. <span>One clear direction.</span></h2>
          <p>Everything you need to understand a request, uncover uncertainty and create a stronger project foundation.</p>
        </div>

        <div className="feature-grid">
          {features.map(feature => (
            <Feature key={feature.number} {...feature} />
          ))}
        </div>
      </section>

      <section className="workflow-section" id="how">
        <div className="section-heading">
          <span className="eyebrow">A CLEARER WAY TO WORK</span>
          <h2>From vague request to <span>ready brief.</span></h2>
          <p>A simple, connected process that brings structure to the beginning of every project.</p>
        </div>

        <div className="workflow-visual">
          <div className="workflow-line" />
          {steps.map((step, index) => (
            <div className="workflow-step" key={step.number}>
              <div className="workflow-node">
                {index === 0 && <FileText />}
                {index === 1 && <BrainCircuit />}
                {index === 2 && <MessageSquareText />}
                {index === 3 && <FileCheck2 />}
                <span>{step.number}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="slideshow-section">
        <div className="slideshow-copy">
          <span className="eyebrow">BUILT AROUND BETTER PROJECTS</span>
          <h2>Clarity is not an extra step. <span>It is the starting point.</span></h2>
          <p>Bring requirements, evidence, questions and decisions into one organised project journey.</p>
          <button className="primary-button" onClick={() => openAuth("register")}>
            Create your workspace <ArrowRight size={17} />
          </button>
        </div>

        <div className="photo-slideshow">
          {slides.map((item, index) => (
            <div className={index === slide ? "photo-slide active" : "photo-slide"} key={item.title}>
              <img src={item.image} alt={item.title} />
              <div className="photo-slide-overlay">
                <span>0{index + 1} / 0{slides.length}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
          <div className="photo-dots">
            {slides.map((item, index) => (
              <button
                key={item.title}
                aria-label={`Show slide ${index + 1}`}
                className={index === slide ? "photo-dot active" : "photo-dot"}
                onClick={() => setSlide(index)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="final-cta" id="about">
        <div className="cta-orb cta-orb-one" />
        <div className="cta-orb cta-orb-two" />
        <div className="cta-content">
          <span className="eyebrow"><Sparkles size={14} /> MAKE CLARITY YOUR ADVANTAGE</span>
          <h2>Stop guessing. <span>Start building with clarity.</span></h2>
          <p>Give every project a stronger beginning with BriefReady.</p>
          <button className="primary-button" onClick={() => openAuth("register")}>
            Get started today <ArrowRight size={18} />
          </button>
          <div className="cta-footnote"><ShieldCheck size={15} /> A smarter beginning for every project.</div>
        </div>
      </section>

      <footer className="footer">
        <div className="footer-main">
          <a className="brand" href="#home">
            <span className="brand-icon"><Sparkles size={20} /></span>
            <span className="brand-name">Brief<span>Ready</span></span>
          </a>
          <p>Clarity before complexity.</p>
          <div className="footer-links">
            <a href="#features">Features</a>
            <a href="#showcase">Product</a>
            <a href="#how">How it works</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 BriefReady · ASCENDRA</span>
          <span>Built around clarity. Designed for confidence.</span>
        </div>
      </footer>

      {authMode && (
        <div className="auth-backdrop" onMouseDown={() => setAuthMode("")}>
          <section className="auth-shell" onMouseDown={event => event.stopPropagation()}>
            <button className="auth-close" onClick={() => setAuthMode("")} aria-label="Close">
              <X size={20} />
            </button>

            <div className="auth-visual">
              <div className="auth-visual-grid" />
              <div className="auth-orbit auth-orbit-one" />
              <div className="auth-orbit auth-orbit-two" />
              <div className="auth-visual-brand">
                <span className="brand-icon"><Sparkles size={21} /></span>
                <span>Brief<span>Ready</span></span>
              </div>
              <div className="auth-art">
                <div className="auth-art-ring" />
                <div className="auth-art-ring ring-small" />
                <div className="auth-art-core"><BrainCircuit size={47} /></div>
                <div className="auth-art-node auth-node-one"><FileCheck2 /></div>
                <div className="auth-art-node auth-node-two"><Network /></div>
                <div className="auth-art-node auth-node-three"><MessageSquareText /></div>
              </div>
              <div className="auth-visual-message">
                <span>THE POWER OF CLARITY</span>
                <h2>Turn complexity into confidence.</h2>
                <p>Understand the request. Uncover what is missing. Begin with a better brief.</p>
              </div>
              <div className="auth-visual-footer">
                <span><ShieldCheck size={15} /> Structured thinking starts here</span>
                <span>ASCENDRA</span>
              </div>
            </div>

            <div className="auth-form-panel">
              <div className="auth-mobile-brand">
                <span className="brand-icon"><Sparkles size={19} /></span>
                <span>Brief<span>Ready</span></span>
              </div>

              <span className="auth-kicker">
                {authMode === "login" ? "WELCOME BACK" : "YOUR CLEARER WORKFLOW STARTS HERE"}
              </span>
              <h2>{authMode === "login" ? "Welcome back." : "Create your account."}</h2>
              <p className="auth-subtitle">
                {authMode === "login"
                  ? "Sign in to continue to your project workspace."
                  : "Join BriefReady and give your projects a stronger beginning."}
              </p>

              <form onSubmit={handleAuthSubmit}>
                {authMode === "register" && (
                  <label className="auth-field">
                    <span>Full name</span>
                    <div className="auth-input-wrap">
                      <User size={17} />
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        placeholder="Enter your full name"
                        autoComplete="name"
                        value={fullName}
                        onChange={event => setFullName(event.target.value)}
                      />
                    </div>
                  </label>
                )}

                <label className="auth-field">
                  <span>Email address</span>
                  <div className="auth-input-wrap">
                    <Mail size={17} />
                    <input
                      required
                      type="email"
                      maxLength={255}
                      placeholder="you@example.com"
                      autoComplete="email"
                      value={email}
                      onChange={event => setEmail(event.target.value)}
                    />
                  </div>
                </label>

                <label className="auth-field">
                  <span>Password</span>
                  <div className="auth-input-wrap">
                    <LockKeyhole size={17} />
                    <input
                      required
                      minLength={8}
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      autoComplete={authMode === "login" ? "current-password" : "new-password"}
                      value={password}
                      onChange={event => setPassword(event.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </label>

                {authError && (
                  <p className="auth-feedback auth-error" role="alert">
                    {authError}
                  </p>
                )}
                {authNotice && (
                  <p className="auth-feedback auth-success" role="status">
                    {authNotice}
                  </p>
                )}

                {authMode === "register" && (
                  <label className="auth-consent">
                    <input type="checkbox" required />
                    <span>I agree to use BriefReady responsibly and keep my account details secure.</span>
                  </label>
                )}

                <button className="auth-submit" type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? "Please wait..."
                    : authMode === "login"
                      ? "Sign in to workspace"
                      : "Create my account"}
                  {!isSubmitting && <ArrowRight size={18} />}
                </button>
              </form>

              <div className="auth-divider"><span>OR</span></div>
              {authMode === "login" && (
  <div className="demo-account-card">
    <div className="demo-account-heading">
      <span className="demo-star">★</span>
      <div>
        <h3>Try BriefReady AI Demo</h3>
        <p>Explore the platform using our demo account.</p>
      </div>
    </div>

    <div className="demo-credentials">
      <p>
        <strong>Email:</strong> {DEMO_EMAIL}
      </p>
      <p>
        <strong>Password:</strong> {DEMO_PASSWORD}
      </p>
    </div>

    <button
      type="button"
      className="demo-login-button"
      onClick={handleDemoLogin}
      disabled={isSubmitting}
    >
      {isSubmitting ? "Opening Demo..." : "▶ Try Demo Account"}
      {!isSubmitting && <ArrowRight size={17} />}
    </button>
  </div>
)}

              <p className="auth-switch">
                {authMode === "login" ? "New to BriefReady?" : "Already have an account?"}
                <button onClick={() => openAuth(authMode === "login" ? "register" : "login")}>
                  {authMode === "login" ? "Create an account" : "Sign in"}
                </button>
              </p>

              <div className="auth-security">
                <ShieldCheck size={15} />
                <span>Your workspace experience starts with secure access.</span>
              </div>
              <p className="auth-preview-note">
                Connected to the BriefReady authentication service.
              </p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function Feature({ icon, title, description, number }) {
  return (
    <article className="feature-card">
      <div className="feature-card-top">
        <div className="feature-icon">{icon}</div>
        <span>{number}</span>
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      <div className="feature-card-bottom">
        <span>BRIEFREADY INTELLIGENCE</span>
        <ArrowRight size={17} />
      </div>
    </article>
  );
}


export default App;



