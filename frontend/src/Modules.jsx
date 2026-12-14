import { useCallback, useEffect, useState } from "react";
import { Copy, Send, Trash2, Plus, Sparkles, Pencil, Check } from "lucide-react";
import "./Modules.css";

export const MODULE_PAGES = ["Requirements", "Evidence Ledger", "Clarity Chat", "Conflicts & Dependencies", "Client Questions", "Decisions", "Checklist", "Settings"];
const SUB = {
  "Requirements": "Review, edit and reclassify every requirement. Changes are saved to your database.",
  "Evidence Ledger": "Each requirement beside the client's exact words. Quotes are checked against the original text.",
  "Clarity Chat": "Ask the AI about this project. It uses your saved brief, requirements, answers and decisions.",
  "Conflicts & Dependencies": "Contradictions in the client's words, and what depends on what.",
  "Client Questions": "Track every question from Pending to Resolved and store the client's answers.",
  "Decisions": "Record project decisions and their status.",
  "Checklist": "Readiness is calculated from your real project data.",
  "Settings": "Your account."
};
const CLS = ["confirmed", "unclear", "missing", "conflicting"];
const body = (method, o) => ({ method, body: JSON.stringify(o) });

async function api(API, path, opt = {}) {
  const headers = { Authorization: `Bearer ${localStorage.getItem("briefready_token")}`, ...(opt.body ? { "Content-Type": "application/json" } : {}) };
  const r = await fetch(API + path, { ...opt, headers });
  const t = await r.text();
  let d = {};
  try { d = t ? JSON.parse(t) : {}; } catch { d = { detail: t }; }
  if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Request failed.");
  return d;
}

function useData(API, pid, path, init = []) {
  const [d, setD] = useState(init); const [e, setE] = useState(""); const [l, setL] = useState(true);
  const load = useCallback(() => api(API, `/projects/${pid}/${path}`).then(x => { setD(x); setE(""); }).catch(x => setE(x.message)).finally(() => setL(false)), [API, pid, path]);
  useEffect(() => { setL(true); load(); }, [load]);
  const act = (p, opt) => api(API, `/projects/${pid}/${p}`, opt).then(load).catch(x => setE(x.message));
  return { d, e, l, load, act, setE };
}

const Empty = ({ text }) => <div className="mod-card mod-empty">{text}</div>;
const Err = ({ e }) => e ? <div className="mod-error">{e}</div> : null;

function Reqs({ API, pid }) {
  const { d, e, l, act, load } = useData(API, pid, "requirements");
  const [q, setQ] = useState(""); const [f, setF] = useState(""); const [msg, setMsg] = useState("");
  const [nt, setNt] = useState(""); const [ed, setEd] = useState(null);
  const sync = () => api(API, `/projects/${pid}/requirements/sync`, { method: "POST" }).then(r => { setMsg(`Imported ${r.added_requirements} requirements and ${r.added_questions} questions from saved briefs.`); load(); }).catch(x => setMsg(x.message));
  const rows = d.filter(r => (!f || r.classification === f) && r.text.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mod-stack">
      <div className="mod-card mod-tools">
        <input value={q} onChange={x => setQ(x.target.value)} placeholder="Search requirements…" />
        <select value={f} onChange={x => setF(x.target.value)}><option value="">All types</option>{CLS.map(c => <option key={c}>{c}</option>)}</select>
        <button type="button" className="mod-btn primary" onClick={sync}>Import from saved briefs</button>
      </div>
      <form className="mod-card mod-add" onSubmit={x => { x.preventDefault(); if (nt.trim().length > 1) { act("requirements", body("POST", { text: nt, classification: "unclear" })); setNt(""); } }}>
        <input value={nt} onChange={x => setNt(x.target.value)} placeholder="Add your own requirement…" />
        <button className="mod-btn" type="submit"><Plus size={15} /> Add</button>
      </form>
      {msg && <div className="mod-note">{msg}</div>}<Err e={e} />
      {!l && d.length === 0 && <Empty text="No requirements yet. Save a brief from New Analysis, then press “Import from saved briefs”." />}
      {rows.map(r => (
        <article key={r.id} className={`mod-card mod-req ${r.classification}`}>
          <div className="mod-req-top">
            <span className="mod-id">R-{r.id}</span>
            {ed?.id === r.id
              ? <input value={ed.text} onChange={x => setEd({ ...ed, text: x.target.value })} />
              : <b>{r.text}</b>}
            <select value={r.classification} onChange={x => act(`requirements/${r.id}`, body("PATCH", { classification: x.target.value }))}>{CLS.map(c => <option key={c}>{c}</option>)}</select>
            {ed?.id === r.id
              ? <button type="button" className="mod-icon ok" onClick={() => { act(`requirements/${r.id}`, body("PATCH", { text: ed.text })); setEd(null); }}><Check size={16} /></button>
              : <button type="button" className="mod-icon" onClick={() => setEd({ id: r.id, text: r.text })}><Pencil size={15} /></button>}
            <button type="button" className="mod-icon bad" onClick={() => act(`requirements/${r.id}`, { method: "DELETE" })}><Trash2 size={15} /></button>
          </div>
          {r.evidence && <blockquote>{r.evidence} <em className={r.evidence_verified ? "v" : "u"}>{r.evidence_verified ? "verified" : "unverified"}</em></blockquote>}
          <label className="mod-rev"><input type="checkbox" checked={r.reviewed} onChange={x => act(`requirements/${r.id}`, body("PATCH", { reviewed: x.target.checked }))} /> Reviewed</label>
        </article>
      ))}
    </div>
  );
}

function Evidence({ API, pid }) {
  const { d, e, l, load } = useData(API, pid, "requirements");
  const br = useData(API, pid, "briefs");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const run = () => { setBusy(true); setMsg(""); api(API, `/projects/${pid}/requirements/evidence`, { method: "POST" }).then(r => { setMsg(`Checked ${r.checked}. ${r.verified} quotes were found word-for-word in the client request.`); load(); }).catch(x => setMsg(x.message)).finally(() => setBusy(false)); };
  const rows = d.filter(r => r.classification !== "missing");
  return (
    <div className="mod-stack">
      <div className="mod-card mod-row">
        <div><b>Original client request</b><small className="mod-muted">{br.d[0]?.original_text || "No saved brief yet."}</small></div>
        <button type="button" className="mod-btn primary" disabled={busy} onClick={run}><Sparkles size={15} /> {busy ? "Searching…" : "Find evidence with AI"}</button>
      </div>
      {msg && <div className="mod-note">{msg}</div>}<Err e={e} />
      {!l && rows.length === 0 && <Empty text="No requirements to show. Import them in the Requirements page." />}
      {rows.length > 0 && (
        <div className="mod-card mod-table"><table><thead><tr><th>ID</th><th>Requirement</th><th>Type</th><th>Client's exact words</th><th>Status</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}><td>R-{r.id}</td><td>{r.text}</td><td><span className={`mod-tag ${r.classification}`}>{r.classification}</span></td>
              <td>{r.evidence ? `“${r.evidence}”` : <span className="mod-muted">—</span>}</td>
              <td><span className={`mod-ver ${r.evidence_verified ? "v" : r.evidence ? "u" : "n"}`}>{r.evidence_verified ? "Verified" : r.evidence ? "Unverified" : "No evidence yet"}</span></td></tr>
          ))}</tbody></table></div>
      )}
    </div>
  );
}

function Questions({ API, pid }) {
  const { d, e, l, act } = useData(API, pid, "questions");
  const [t, setT] = useState("");
  const open = d.filter(x => x.status === "pending" || x.status === "sent");
  return (
    <div className="mod-stack">
      <form className="mod-card mod-add" onSubmit={x => { x.preventDefault(); if (t.trim().length > 2) { act("questions", body("POST", { text: t })); setT(""); } }}>
        <input value={t} onChange={x => setT(x.target.value)} placeholder="Add a question for the client…" />
        <button className="mod-btn" type="submit"><Plus size={15} /> Add</button>
        <button type="button" className="mod-btn" onClick={() => navigator.clipboard.writeText(open.map((x, i) => `${i + 1}. ${x.text}`).join("\n"))}><Copy size={15} /> Copy open</button>
      </form>
      <Err e={e} />
      {!l && d.length === 0 && <Empty text="No questions yet. Import them from the Requirements page, or add one above." />}
      {d.map(x => (
        <article key={x.id} className="mod-card">
          <div className="mod-req-top"><b>{x.text}</b>
            <select value={x.status} onChange={y => act(`questions/${x.id}`, body("PATCH", { status: y.target.value }))}>{["pending", "sent", "answered", "resolved"].map(s => <option key={s}>{s}</option>)}</select>
            <button type="button" className="mod-icon bad" onClick={() => act(`questions/${x.id}`, { method: "DELETE" })}><Trash2 size={15} /></button></div>
          <textarea key={x.answer} defaultValue={x.answer} placeholder="Client's answer…" rows={2} onBlur={y => y.target.value !== x.answer && act(`questions/${x.id}`, body("PATCH", { answer: y.target.value }))} />
        </article>
      ))}
    </div>
  );
}

function Conflicts({ API, pid }) {
  const { d, e, l, act, load } = useData(API, pid, "findings");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const run = () => { setBusy(true); setMsg(""); api(API, `/projects/${pid}/findings/detect`, { method: "POST" }).then(r => { setMsg(`Found ${r.conflicts} conflicts and ${r.dependencies} dependencies.`); load(); }).catch(x => setMsg(x.message)).finally(() => setBusy(false)); };
  const cs = d.filter(x => x.kind === "conflict"), ds = d.filter(x => x.kind === "dependency");
  return (
    <div className="mod-stack">
      <div className="mod-card mod-row"><div><b>Check for conflicts and dependencies</b><small className="mod-muted">The AI only reports real contradictions. “None found” is a valid result.</small></div>
        <button type="button" className="mod-btn primary" disabled={busy} onClick={run}><Sparkles size={15} /> {busy ? "Analysing…" : "Run analysis"}</button></div>
      {msg && <div className="mod-note">{msg}</div>}<Err e={e} />
      {!l && d.length === 0 && !msg && <Empty text="Nothing analysed yet." />}
      <div className="mod-cols two">
        <section className="mod-card bad"><h3>Conflicts<span>{cs.length}</span></h3>
          {cs.map(c => <div key={c.id} className={`mod-find ${c.status}`}><b>{c.title}</b><p>{c.detail}</p><blockquote>“{c.a}”</blockquote><blockquote>“{c.b}”</blockquote>
            <button type="button" className="mod-btn" onClick={() => act(`findings/${c.id}`, body("PATCH", { status: c.status === "open" ? "resolved" : "open" }))}>{c.status === "open" ? "Mark resolved" : "Reopen"}</button></div>)}
          {!cs.length && <p className="mod-muted">No conflicts recorded.</p>}</section>
        <section className="mod-card ok"><h3>Dependencies<span>{ds.length}</span></h3>
          {ds.map(x => <div key={x.id} className="mod-find"><p><b>{x.a}</b> needs <b>{x.b}</b></p><small className="mod-muted">{x.detail}</small></div>)}
          {!ds.length && <p className="mod-muted">No dependencies recorded.</p>}</section>
      </div>
    </div>
  );
}

function Decisions({ API, pid }) {
  const { d, e, l, act } = useData(API, pid, "decisions");
  const [t, setT] = useState(""); const [ed, setEd] = useState(null);
  return (
    <div className="mod-stack">
      <form className="mod-card mod-add" onSubmit={x => { x.preventDefault(); if (t.trim().length > 1) { act("decisions", body("POST", { title: t })); setT(""); } }}>
        <input value={t} onChange={x => setT(x.target.value)} placeholder="e.g. Use Stripe for payments" />
        <button className="mod-btn primary" type="submit"><Plus size={15} /> Add decision</button>
      </form>
      <Err e={e} />
      {!l && d.length === 0 && <Empty text="No decisions yet." />}
      {d.map(x => (
        <article key={x.id} className="mod-card">
          {ed?.id === x.id ? (
            <div className="mod-stack"><input value={ed.title} onChange={y => setEd({ ...ed, title: y.target.value })} />
              <textarea rows={2} value={ed.description} onChange={y => setEd({ ...ed, description: y.target.value })} placeholder="Context or reason…" />
              <div><button type="button" className="mod-btn primary" onClick={() => { act(`decisions/${x.id}`, body("PATCH", { title: ed.title, description: ed.description })); setEd(null); }}>Save</button></div></div>
          ) : (
            <div className="mod-req-top"><div className="mod-grow"><b>{x.title}</b>{x.description && <p className="mod-muted">{x.description}</p>}<small className="mod-muted">{new Date(x.created_at).toLocaleDateString()}</small></div>
              <button type="button" className={`mod-pill ${x.status}`} onClick={() => act(`decisions/${x.id}`, body("PATCH", { status: x.status === "decided" ? "pending" : "decided" }))}>{x.status}</button>
              <button type="button" className="mod-icon" onClick={() => setEd({ id: x.id, title: x.title, description: x.description || "" })}><Pencil size={15} /></button>
              <button type="button" className="mod-icon bad" onClick={() => act(`decisions/${x.id}`, { method: "DELETE" })}><Trash2 size={15} /></button></div>
          )}
        </article>
      ))}
    </div>
  );
}

function Checklist({ API, pid }) {
  const { d, e, l } = useData(API, pid, "checklist", { items: [], percent: 0 });
  return (
    <div className="mod-stack"><Err e={e} />
      <div className="mod-card"><b>{d.percent}% ready</b><div className="mod-bar"><i style={{ width: `${d.percent}%` }} /></div>
        <small className="mod-muted">Items tick themselves when your real data meets the condition.</small></div>
      {!l && d.items.map(i => (
        <div key={i.label} className={`mod-check ${i.done ? "done" : ""}`}><span className={`mod-dot ${i.done ? "on" : ""}`}>{i.done ? "✓" : ""}</span><span>{i.label}</span><em>{i.detail}</em></div>
      ))}
    </div>
  );
}

function Chat({ API, pid }) {
  const [msgs, setMsgs] = useState([]); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => setMsgs([]), [pid]);
  const ask = async text => {
    if (!text.trim() || busy) return;
    setMsgs(m => [...m, { who: "me", text }]); setQ(""); setBusy(true);
    try { const r = await api(API, "/analysis/chat", body("POST", { project_id: Number(pid), question: text })); setMsgs(m => [...m, { who: "ai", text: r.answer }]); }
    catch (x) { setMsgs(m => [...m, { who: "ai", text: x.message, bad: true }]); }
    setBusy(false);
  };
  return (
    <div className="mod-card mod-chat">
      <div className="mod-msgs">
        {!msgs.length && <div className="mod-chips">{["What is still missing?", "What should I ask the client first?", "What is known versus assumed?"].map(c => <button key={c} type="button" onClick={() => ask(c)}>{c}</button>)}</div>}
        {msgs.map((m, i) => <p key={i} className={`mod-msg ${m.who} ${m.bad ? "bad" : ""}`}>{m.text}</p>)}
        {busy && <p className="mod-msg ai">Thinking…</p>}
      </div>
      <form onSubmit={x => { x.preventDefault(); ask(q); }} className="mod-add">
        <input value={q} onChange={x => setQ(x.target.value)} placeholder="Ask about this project…" />
        <button className="mod-btn primary" type="submit" disabled={busy}><Send size={15} /> Send</button>
      </form>
    </div>
  );
}

function Settings({ API, onLogout }) {
  const [me, setMe] = useState(null); const [name, setName] = useState(""); const [pw, setPw] = useState({ current: "", new: "" }); const [msg, setMsg] = useState("");
  useEffect(() => { api(API, "/account/me").then(x => { setMe(x); setName(x.name); }).catch(x => setMsg(x.message)); }, [API]);
  const say = p => p.then(r => setMsg(r.message || "Saved.")).catch(x => setMsg(x.message));
  return (
    <div className="mod-stack">
      {msg && <div className="mod-note">{msg}</div>}
      <form className="mod-card" onSubmit={x => { x.preventDefault(); say(api(API, "/account/me", body("PUT", { name }))); }}>
        <h3>Profile</h3><label>Email</label><input value={me?.email || ""} disabled />
        <label>Full name</label><input value={name} onChange={x => setName(x.target.value)} />
        <button className="mod-btn primary" type="submit">Save name</button></form>
      <form className="mod-card" onSubmit={x => { x.preventDefault(); say(api(API, "/account/password", body("POST", pw)).then(r => { setPw({ current: "", new: "" }); return r; })); }}>
        <h3>Change password</h3>
        <label>Current password</label><input type="password" value={pw.current} onChange={x => setPw({ ...pw, current: x.target.value })} />
        <label>New password (min 8 characters)</label><input type="password" value={pw.new} onChange={x => setPw({ ...pw, new: x.target.value })} />
        <button className="mod-btn primary" type="submit">Change password</button></form>
      <div className="mod-card"><button type="button" className="mod-btn" onClick={onLogout}>Sign out</button></div>
    </div>
  );
}

export default function Modules({ page, API, projects, onLogout }) {
  const [pid, setPid] = useState(projects[0] ? String(projects[0].id) : "");
  useEffect(() => { if (!pid && projects[0]) setPid(String(projects[0].id)); }, [projects, pid]);
  const V = { "Requirements": Reqs, "Evidence Ledger": Evidence, "Clarity Chat": Chat, "Conflicts & Dependencies": Conflicts, "Client Questions": Questions, "Decisions": Decisions, "Checklist": Checklist }[page];
  return (
    <div className="mod">
      <div className="mod-head">
        <p className="mod-muted">{SUB[page]}</p>
        {V && <select value={pid} onChange={x => setPid(x.target.value)}><option value="">Choose a project</option>{projects.map(p => <option key={p.id} value={String(p.id)}>{p.name}</option>)}</select>}
      </div>
      {!V ? <Settings API={API} onLogout={onLogout} /> : !pid ? <Empty text="Create a project first, then choose it above." /> : <V key={`${page}-${pid}`} API={API} pid={pid} />}
    </div>
  );
}
