import { useEffect, useRef, useState } from "react";
import { User, LogOut, ChevronDown, Mail, Briefcase, Check, ShieldCheck } from "lucide-react";
import "./Profile.css";

export const initials = n =>
  (n || "").trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join("") || "U";

export function ProfileMenu({ profile, onProfile, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const name = profile.name || "Your account";

  return (
    <div className="pf-menu" ref={ref}>
      <button type="button" className="pf-trigger" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="pf-avatar">{initials(profile.name)}</span>
        <span className="pf-trigger-text"><b>{name}</b><small>{profile.role || "Workspace member"}</small></span>
        <ChevronDown size={15} />
      </button>

      {open && (
        <div className="pf-dropdown">
          <div className="pf-dd-head">
            <span className="pf-avatar lg">{initials(profile.name)}</span>
            <div><b>{name}</b><small>{profile.email || "No email added yet"}</small></div>
          </div>
          <button type="button" onClick={() => { setOpen(false); onProfile(); }}>
            <User size={16} /> Update profile
          </button>
          <div className="pf-sep" />
          <button type="button" className="danger" onClick={onLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function ProfilePage({ profile, onSave, onLogout }) {
  const [draft, setDraft] = useState({ name: "", email: "", role: "", ...profile });
  const [saved, setSaved] = useState(false);
  const set = k => e => { setSaved(false); setDraft({ ...draft, [k]: e.target.value }); };

  return (
    <div className="pf-page">
      <section className="pf-banner">
        <span className="pf-avatar xl">{initials(draft.name)}</span>
        <div>
          <h2>{draft.name || "Your name"}</h2>
          <p>{draft.role || "Add your role"} · {draft.email || "Add your email"}</p>
        </div>
      </section>

      <div className="pf-cols">
        <form className="pf-card" onSubmit={e => { e.preventDefault(); onSave(draft); setSaved(true); }}>
          <h3>Personal details</h3>
          <label><User size={14} /> Full name</label>
          <input value={draft.name} onChange={set("name")} placeholder="Your full name" />
          <label><Mail size={14} /> Email</label>
          <input type="email" value={draft.email} onChange={set("email")} placeholder="you@company.com" />
          <label><Briefcase size={14} /> Role / company</label>
          <input value={draft.role} onChange={set("role")} placeholder="e.g. Product Manager, Ascendra" />
          <button type="submit" className="pf-save">
            {saved ? <><Check size={16} /> Saved</> : "Save changes"}
          </button>
          <p className="pf-hint">Profile details are saved on this device.</p>
        </form>

        <aside className="pf-card">
          <h3>Account</h3>
          <div className="pf-status"><ShieldCheck size={18} /> <span><b>Signed in</b><small>Your session is active</small></span></div>
          <button type="button" className="pf-out" onClick={onLogout}><LogOut size={16} /> Sign out</button>
        </aside>
      </div>
    </div>
  );
}
