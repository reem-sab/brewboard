import { useState, useMemo, useRef } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUSES = [
  { label: "Wishlist",            emoji: "🌱", color: "#a3785a" },
  { label: "Applied",             emoji: "☕", color: "#6f9e7b" },
  { label: "Interview Scheduled", emoji: "🗓️",  color: "#c49a3c" },
  { label: "Offer Received",      emoji: "🎉", color: "#4a8c6f" },
  { label: "Rejected",            emoji: "🍂", color: "#b85c3a" },
];

const PRIORITIES = [
  { label: "Low",    color: "#b0957a" },
  { label: "Medium", color: "#c49a3c" },
  { label: "High",   color: "#b85c3a" },
];

const LOCATION_TYPES = ["Remote", "Hybrid", "On-site"];

const QUOTES = [
  "Every application is a fresh brew. Keep pouring. ☕",
  "The grind never stops — and neither do you. 💪",
  "Good things take time. So does the perfect cup. 🌱",
  "You only need one yes. Keep going!",
  "Steep in confidence. Your time is coming. ☕",
  "Even the best baristas learned from scratch. 🎯",
  "Rejection is just a redirect to something better. 🍂",
  "One cup, one application, one day at a time. ✨",
  "Your skills are rare. The right employer will taste the difference.",
  "Strong brew, stronger you. Today's the day. ☕",
];

const EMPTY_FORM = {
  company: "", role: "", status: "Wishlist", priority: "Medium",
  notes: "", recruiterName: "", recruiterEmail: "",
  deadline: "", salaryMin: "", salaryMax: "",
  location: "", locationType: "Remote", matchScore: null,
};

const SAMPLE_JOBS = [
  { id: 1, company: "Rosewood & Co", role: "Frontend Engineer", status: "Applied", priority: "High", notes: "Great team culture, loved the blog post about async work.", recruiterName: "Maya Lin", recruiterEmail: "maya@rosewood.io", deadline: "2026-03-01", salaryMin: "95000", salaryMax: "120000", location: "Austin, TX", locationType: "Hybrid", matchScore: 87 },
  { id: 2, company: "Steep Digital", role: "Product Designer", status: "Interview Scheduled", priority: "High", notes: "Panel interview on Zoom, 3 rounds.", recruiterName: "Tom Park", recruiterEmail: "tom@steep.co", deadline: "2026-02-25", salaryMin: "85000", salaryMax: "110000", location: "", locationType: "Remote", matchScore: 92 },
  { id: 3, company: "Grounds Studio", role: "UX Researcher", status: "Wishlist", priority: "Low", notes: "", recruiterName: "", recruiterEmail: "", deadline: "", salaryMin: "", salaryMax: "", location: "New York, NY", locationType: "On-site", matchScore: null },
  { id: 4, company: "Percolate Labs", role: "Full Stack Dev", status: "Rejected", priority: "Medium", notes: "Ask for feedback — felt like a culture mismatch.", recruiterName: "Sam Diaz", recruiterEmail: "sam@percolate.dev", deadline: "", salaryMin: "110000", salaryMax: "140000", location: "Seattle, WA", locationType: "Hybrid", matchScore: 74 },
  { id: 5, company: "The Daily Grind AI", role: "Senior Engineer", status: "Offer Received", priority: "High", notes: "Negotiating salary! 🎉 Best offer yet.", recruiterName: "Priya Patel", recruiterEmail: "priya@dailygrind.ai", deadline: "2026-03-10", salaryMin: "150000", salaryMax: "180000", location: "", locationType: "Remote", matchScore: 95 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtSalary = (min, max) => {
  if (!min && !max) return null;
  const fmt = n => `$${(+n / 1000).toFixed(0)}k`;
  if (min && max) return `${fmt(min)}–${fmt(max)}`;
  if (min) return `${fmt(min)}+`;
  return `up to ${fmt(max)}`;
};

const statusInfo = s => STATUSES.find(x => x.label === s) || STATUSES[0];
const priorityInfo = p => PRIORITIES.find(x => x.label === p) || PRIORITIES[1];

const callClaude = async (apiKey, prompt) => {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 2000, messages: [{ role: "user", content: prompt }] }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return (data.content || []).map(b => b.text || "").join("");
};

// ─── Shared styles ────────────────────────────────────────────────────────────

const card = { background: "#fffdf9", border: "1.5px solid #e8ddd0", borderRadius: "16px" };
const inputSt = { width: "100%", borderRadius: "10px", border: "1.5px solid #d9cbbf", background: "#fffdf9", color: "#3b2a1a", fontSize: "13px", padding: "10px 12px", fontFamily: "inherit", outline: "none", boxSizing: "border-box" };
const labelSt = { color: "#a3785a", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1.2px", display: "block", marginBottom: "5px" };
const sheetWrap = { position: "fixed", inset: 0, background: "rgba(59,42,26,0.45)", zIndex: 100, display: "flex", alignItems: "flex-end", justifyContent: "center", backdropFilter: "blur(2px)" };
const sheetBox = { background: "#fffdf9", borderRadius: "24px 24px 0 0", padding: "24px 20px 44px", width: "100%", maxWidth: "540px", maxHeight: "92vh", overflowY: "auto", boxShadow: "0 -8px 40px rgba(59,42,26,0.15)" };
const Pill = () => <div style={{ width: "36px", height: "4px", background: "#e8ddd0", borderRadius: "2px", margin: "0 auto 20px" }} />;
const btnPrimary = { padding: "13px", borderRadius: "12px", border: "none", background: "#6b3f1f", color: "#fffdf9", fontFamily: "'Playfair Display', serif", fontSize: "15px", cursor: "pointer", fontWeight: "700" };
const btnSecondary = { padding: "13px", borderRadius: "12px", border: "1.5px solid #e8ddd0", background: "transparent", color: "#a3785a", cursor: "pointer", fontSize: "14px" };

// ─── Match Ring ───────────────────────────────────────────────────────────────

const MatchRing = ({ score }) => {
  if (score === null || score === undefined) return <span style={{ color: "#c4a882", fontSize: "11px" }}>No score</span>;
  const color = score >= 85 ? "#4a8c6f" : score >= 65 ? "#c49a3c" : "#b85c3a";
  const circ = 2 * Math.PI * 13;
  return (
    <svg width="38" height="38" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="13" fill="none" stroke="#ede0d0" strokeWidth="3.5" />
      <circle cx="16" cy="16" r="13" fill="none" stroke={color} strokeWidth="3.5"
        strokeDasharray={`${(score / 100) * circ} ${circ}`}
        strokeLinecap="round" transform="rotate(-90 16 16)" />
      <text x="16" y="20" textAnchor="middle" fontSize="7.5" fontWeight="700" fill={color} fontFamily="sans-serif">{score}%</text>
    </svg>
  );
};

const Chip = ({ bg, color, border, children }) => (
  <span style={{ background: bg, color, border: `1px solid ${border}`, borderRadius: "8px", padding: "3px 10px", fontSize: "11px", fontWeight: "500" }}>{children}</span>
);

// ─── No-Key Gate ─────────────────────────────────────────────────────────────

function NoKeyGate({ feature, onClose, onSetupKey }) {
  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={{ ...sheetBox, textAlign: "center" }}>
        <Pill />
        <div style={{ fontSize: "48px", marginBottom: "12px" }}>☕</div>
        <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.3rem", margin: "0 0 10px" }}>{feature} needs an API key</h2>
        <p style={{ color: "#7a5030", fontSize: "13px", lineHeight: "1.7", margin: "0 0 6px" }}>
          This feature uses Anthropic's AI. <strong>Everything else in BrewBoard works without it!</strong>
        </p>
        <p style={{ color: "#a3785a", fontSize: "12px", margin: "0 0 24px", lineHeight: "1.6" }}>
          You'll need a free Anthropic API key. Each action costs about $0.01–0.05.
        </p>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Maybe later</button>
          <button onClick={() => { onClose(); onSetupKey(); }} style={{ ...btnPrimary, flex: 2 }}>Set Up API Key →</button>
        </div>
      </div>
    </div>
  );
}

// ─── API Key Modal ────────────────────────────────────────────────────────────

function APIKeyModal({ apiKey, onSave, onClose }) {
  const [draft, setDraft] = useState(apiKey || "");
  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={{ ...sheetBox, maxHeight: "80vh" }}>
        <Pill />
        <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.4rem", margin: "0 0 6px" }}>☕ AI Features Setup</h2>
        <p style={{ color: "#a3785a", fontSize: "13px", margin: "0 0 18px", lineHeight: "1.6" }}>
          Powers <strong>AI Match</strong> and <strong>Resume Tailoring</strong>. The rest of the app works great without it!
        </p>
        <div style={{ background: "#f5ede4", border: "1.5px solid #e8c4a8", borderRadius: "12px", padding: "14px 16px", marginBottom: "18px" }}>
          <p style={{ color: "#7a5030", fontSize: "12px", margin: "0 0 8px", fontWeight: "700" }}>🔑 How to get a free API key:</p>
          <ol style={{ color: "#7a5030", fontSize: "12px", margin: 0, paddingLeft: "18px", lineHeight: "2" }}>
            <li>Go to <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" style={{ color: "#6b3f1f", fontWeight: "700" }}>console.anthropic.com</a></li>
            <li>Sign up for a free account</li>
            <li>Go to <strong>API Keys</strong> → Create a new key</li>
            <li>Paste it below — each AI action costs ~$0.01–0.05</li>
          </ol>
        </div>
        <label style={labelSt}>Your Anthropic API Key</label>
        <input type="password" value={draft} onChange={e => setDraft(e.target.value)} placeholder="sk-ant-..."
          style={{ ...inputSt, marginBottom: "8px", fontFamily: "monospace", letterSpacing: "1px" }} />
        <p style={{ color: "#c9b8a4", fontSize: "11px", margin: "0 0 18px" }}>🔒 Stored only in your browser session. Never sent anywhere except Anthropic's API.</p>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>{apiKey ? "Cancel" : "Skip for now"}</button>
          <button onClick={() => { onSave(draft.trim()); onClose(); }} disabled={!draft.trim()}
            style={{ ...btnPrimary, flex: 2, background: draft.trim() ? "#6b3f1f" : "#d9cbbf", cursor: draft.trim() ? "pointer" : "default" }}>
            Save Key ☕
          </button>
        </div>
        {apiKey && (
          <button onClick={() => { onSave(""); onClose(); }} style={{ width: "100%", marginTop: "10px", padding: "10px", borderRadius: "10px", border: "none", background: "#fdecea", color: "#b85c3a", cursor: "pointer", fontSize: "13px" }}>
            🗑 Remove API Key
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Resume Modal ─────────────────────────────────────────────────────────────

function ResumeModal({ resume, onSave, onClose }) {
  const [tab, setTab] = useState(resume?.source === "paste" || !resume ? "paste" : "upload");
  const [text, setText] = useState(resume?.source === "paste" ? resume.content : "");
  const [fileName, setFileName] = useState(resume?.source === "pdf" ? resume.fileName : null);
  const [pdfB64, setPdfB64] = useState(resume?.source === "pdf" ? resume.content : null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handleFile = e => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf") { alert("Please upload a PDF file."); return; }
    setLoading(true);
    const reader = new FileReader();
    reader.onload = ev => {
      const b64 = ev.target.result.split(",")[1];
      setPdfB64(b64);
      setFileName(file.name);
      setLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const canSave = tab === "paste" ? text.trim().length > 50 : !!pdfB64;

  const handleSave = () => {
    if (tab === "paste") onSave({ source: "paste", content: text.trim(), fileName: null });
    else onSave({ source: "pdf", content: pdfB64, fileName });
    onClose();
  };

  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={sheetBox}>
        <Pill />
        <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.4rem", margin: "0 0 6px" }}>📄 My Resume</h2>
        <p style={{ color: "#a3785a", fontSize: "12px", margin: "0 0 18px", lineHeight: "1.6" }}>
          Upload once, tailor for every job. Used for AI Match scoring and Resume Tailoring.
        </p>

        {/* Tab toggle */}
        <div style={{ display: "flex", background: "#f5ede4", borderRadius: "12px", padding: "4px", marginBottom: "18px" }}>
          {[["paste", "✍️ Paste Text"], ["upload", "📎 Upload PDF"]].map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "9px", borderRadius: "9px", border: "none", background: tab === t ? "#fffdf9" : "transparent", color: tab === t ? "#6b3f1f" : "#a3785a", fontFamily: "'Playfair Display', serif", fontSize: "13px", cursor: "pointer", fontWeight: tab === t ? "700" : "400", boxShadow: tab === t ? "0 1px 4px rgba(59,42,26,0.1)" : "none", transition: "all 0.15s" }}>
              {label}
            </button>
          ))}
        </div>

        {tab === "paste" ? (
          <>
            <label style={labelSt}>Paste your resume text</label>
            <textarea value={text} onChange={e => setText(e.target.value)} rows={12}
              placeholder={"John Smith\njohn@email.com | LinkedIn | GitHub\n\nSUMMARY\nExperienced frontend engineer...\n\nEXPERIENCE\nSenior Developer — Acme Corp (2021–Present)\n• Built React dashboards serving 50k users\n..."}
              style={{ ...inputSt, resize: "none", lineHeight: "1.6", fontSize: "12px", fontFamily: "monospace" }} />
            <p style={{ color: "#c9b8a4", fontSize: "11px", margin: "8px 0 0" }}>
              {text.length > 0 ? `${text.length} characters` : "Tip: Copy from your Word doc or Google Doc"}
            </p>
          </>
        ) : (
          <div
            onClick={() => fileRef.current?.click()}
            style={{ border: "2px dashed #d9cbbf", borderRadius: "14px", padding: "36px 20px", textAlign: "center", cursor: "pointer", background: pdfB64 ? "#eef5f0" : "#fdf8f4", transition: "all 0.2s" }}
          >
            <input ref={fileRef} type="file" accept=".pdf" onChange={handleFile} style={{ display: "none" }} />
            {loading ? (
              <p style={{ color: "#a3785a", fontSize: "14px" }}>Reading PDF... ☕</p>
            ) : pdfB64 ? (
              <>
                <div style={{ fontSize: "36px", marginBottom: "8px" }}>✅</div>
                <p style={{ color: "#4a8c6f", fontWeight: "700", fontSize: "14px", margin: "0 0 4px" }}>{fileName}</p>
                <p style={{ color: "#a3785a", fontSize: "12px", margin: 0 }}>PDF loaded — tap to replace</p>
              </>
            ) : (
              <>
                <div style={{ fontSize: "36px", marginBottom: "8px" }}>📎</div>
                <p style={{ color: "#6b3f1f", fontWeight: "700", fontSize: "14px", margin: "0 0 4px" }}>Tap to upload your PDF resume</p>
                <p style={{ color: "#a3785a", fontSize: "12px", margin: 0 }}>PDF files only</p>
              </>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
          <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Cancel</button>
          <button onClick={handleSave} disabled={!canSave}
            style={{ ...btnPrimary, flex: 2, background: canSave ? "#6b3f1f" : "#d9cbbf", cursor: canSave ? "pointer" : "default" }}>
            Save Resume 📄
          </button>
        </div>

        {resume && (
          <button onClick={() => { onSave(null); onClose(); }} style={{ width: "100%", marginTop: "10px", padding: "10px", borderRadius: "10px", border: "none", background: "#fdecea", color: "#b85c3a", cursor: "pointer", fontSize: "13px" }}>
            🗑 Remove Resume
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Tailor Resume Modal ──────────────────────────────────────────────────────

function TailorModal({ job, resume, apiKey, onClose, onSetupKey, onSetupResume }) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  // Gate: no API key
  if (!apiKey) return <NoKeyGate feature="Resume Tailoring" onClose={onClose} onSetupKey={onSetupKey} />;

  // Gate: no resume
  if (!resume) {
    return (
      <div onClick={onClose} style={sheetWrap}>
        <div onClick={e => e.stopPropagation()} style={{ ...sheetBox, textAlign: "center" }}>
          <Pill />
          <div style={{ fontSize: "48px", marginBottom: "12px" }}>📄</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.3rem", margin: "0 0 10px" }}>No resume uploaded yet</h2>
          <p style={{ color: "#7a5030", fontSize: "13px", lineHeight: "1.7", margin: "0 0 24px" }}>
            Upload or paste your base resume first — BrewBoard will tailor it for each job you apply to.
          </p>
          <div style={{ display: "flex", gap: "10px" }}>
            <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Maybe later</button>
            <button onClick={() => { onClose(); onSetupResume(); }} style={{ ...btnPrimary, flex: 2 }}>Upload Resume →</button>
          </div>
        </div>
      </div>
    );
  }

  const tailor = async () => {
    setLoading(true); setError(null);
    try {
      let text;
      if (resume.source === "paste") {
        const prompt = buildPrompt(resume.content, job);
        text = await callClaude(apiKey, prompt);
      } else {
        // PDF resume — send as document
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "anthropic-dangerous-direct-browser-access": "true",
          },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514", max_tokens: 2000,
            messages: [{
              role: "user",
              content: [
                { type: "document", source: { type: "base64", media_type: "application/pdf", data: resume.content } },
                { type: "text", text: buildPrompt("(see attached PDF)", job) }
              ]
            }]
          }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error.message);
        text = (data.content || []).map(b => b.text || "").join("");
      }
      setResult(text.trim());
    } catch (e) {
      setError(e.message?.includes("invalid") ? "Invalid API key — check Settings." : "Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  const buildPrompt = (resumeText, job) => `You are an expert resume writer and career coach. Tailor the candidate's resume specifically for this job opportunity.

JOB DETAILS:
- Role: ${job.role} at ${job.company}
- Location: ${job.locationType}${job.location ? ` (${job.location})` : ""}
${job.salaryMin ? `- Salary Range: ${fmtSalary(job.salaryMin, job.salaryMax)}` : ""}
${job.notes ? `- Job Notes: ${job.notes}` : ""}

CANDIDATE'S CURRENT RESUME:
${resumeText}

YOUR TASK:
Rewrite and optimize the resume for this specific role. Keep all facts accurate — do not invent experience. But:
1. Reorder and emphasize the most relevant experience for this role
2. Rewrite bullet points to mirror keywords and language this company likely uses
3. Adjust the summary/objective to speak directly to this role
4. Highlight skills most relevant to ${job.role} at ${job.company}
5. Keep the formatting clean and ATS-friendly using plain text

Output ONLY the full tailored resume text, ready to copy. No preamble, no explanation, no markdown headers — just the resume content itself.`;

  const copy = () => {
    navigator.clipboard.writeText(result).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={sheetBox}>
        <Pill />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.4rem", margin: 0 }}>✍️ Tailor Resume</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#a3785a", fontSize: "20px", cursor: "pointer", padding: 0 }}>✕</button>
        </div>
        <p style={{ color: "#a3785a", fontSize: "12px", margin: "0 0 16px" }}>AI-optimized for this specific role</p>

        {/* Job context card */}
        <div style={{ ...card, padding: "12px 14px", marginBottom: "18px" }}>
          <p style={{ color: "#3b2a1a", fontWeight: "700", fontSize: "14px", margin: "0 0 3px", fontFamily: "'Playfair Display', serif" }}>{job.role}</p>
          <p style={{ color: "#a3785a", fontSize: "12px", margin: "0 0 6px" }}>{job.company} · {job.locationType}{job.location ? ` · ${job.location}` : ""}</p>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {fmtSalary(job.salaryMin, job.salaryMax) && <Chip bg="#eef5f0" color="#4a8c6f" border="#c5dece">💰 {fmtSalary(job.salaryMin, job.salaryMax)}</Chip>}
            <Chip bg="#f5ede4" color="#a3785a" border="#e8c4a8">📄 {resume.source === "pdf" ? resume.fileName : "Pasted resume"}</Chip>
          </div>
        </div>

        {!result && !loading && (
          <>
            <div style={{ background: "#f5ede4", border: "1.5px solid #e8c4a8", borderRadius: "12px", padding: "14px", marginBottom: "18px" }}>
              <p style={{ color: "#7a5030", fontSize: "12px", margin: "0 0 6px", fontWeight: "700" }}>What the AI will do:</p>
              <ul style={{ color: "#7a5030", fontSize: "12px", margin: 0, paddingLeft: "18px", lineHeight: "1.9" }}>
                <li>Rewrite bullet points with relevant keywords</li>
                <li>Tailor the summary for this specific role</li>
                <li>Reorder experience by relevance</li>
                <li>Highlight the most applicable skills</li>
              </ul>
              <p style={{ color: "#c9b8a4", fontSize: "11px", margin: "10px 0 0" }}>⚠️ All facts are preserved — no experience is fabricated.</p>
            </div>
            {error && (
              <div style={{ background: "#fdecea", border: "1px solid #f5c6c0", borderRadius: "10px", padding: "10px 12px", marginBottom: "14px" }}>
                <p style={{ color: "#b85c3a", fontSize: "12px", margin: 0 }}>⚠️ {error}</p>
              </div>
            )}
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Cancel</button>
              <button onClick={tailor} style={{ ...btnPrimary, flex: 2 }}>Brew My Resume ✍️</button>
            </div>
          </>
        )}

        {loading && (
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
            <div style={{ fontSize: "40px", marginBottom: "14px", animation: "spin 2s linear infinite", display: "inline-block" }}>☕</div>
            <p style={{ fontFamily: "'Playfair Display', serif", color: "#6b3f1f", fontSize: "15px", margin: "0 0 6px" }}>Brewing your tailored resume…</p>
            <p style={{ color: "#a3785a", fontSize: "12px" }}>This takes about 10–15 seconds</p>
          </div>
        )}

        {result && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <p style={{ color: "#4a8c6f", fontSize: "12px", fontWeight: "700", margin: 0 }}>✅ Tailored for {job.company}</p>
              <button onClick={copy} style={{ background: copied ? "#eef5f0" : "#f5ede4", border: `1px solid ${copied ? "#c5dece" : "#e8c4a8"}`, borderRadius: "8px", padding: "6px 12px", color: copied ? "#4a8c6f" : "#6b3f1f", fontSize: "12px", cursor: "pointer", fontWeight: "700" }}>
                {copied ? "✓ Copied!" : "📋 Copy All"}
              </button>
            </div>
            <div style={{ background: "#fdf8f4", border: "1.5px solid #e8ddd0", borderRadius: "12px", padding: "16px", maxHeight: "320px", overflowY: "auto", marginBottom: "16px" }}>
              <pre style={{ color: "#3b2a1a", fontSize: "11.5px", lineHeight: "1.8", margin: 0, whiteSpace: "pre-wrap", fontFamily: "monospace" }}>{result}</pre>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => { setResult(null); setError(null); }} style={{ ...btnSecondary, flex: 1 }}>Re-tailor</button>
              <button onClick={copy} style={{ ...btnPrimary, flex: 2 }}>{copied ? "✓ Copied to Clipboard!" : "📋 Copy Resume"}</button>
            </div>
            <p style={{ color: "#c9b8a4", fontSize: "11px", marginTop: "10px", textAlign: "center" }}>
              Paste into Word, Google Docs, or your favourite editor to format & save as PDF.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// ─── AI Match Modal ───────────────────────────────────────────────────────────

function AIMatchModal({ job, resume, apiKey, onClose, onSave, onSetupKey }) {
  const [skills, setSkills] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  if (!apiKey) return <NoKeyGate feature="AI Match" onClose={onClose} onSetupKey={onSetupKey} />;

  const analyze = async () => {
    if (!skills.trim() && !resume) return;
    setLoading(true); setError(null);
    try {
      const skillsText = skills.trim() || "(see resume above)";
      let text;

      if (resume?.source === "pdf") {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514", max_tokens: 1000,
            messages: [{ role: "user", content: [
              { type: "document", source: { type: "base64", media_type: "application/pdf", data: resume.content } },
              { type: "text", text: buildMatchPrompt(job, skillsText) }
            ]}]
          }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error.message);
        text = (data.content || []).map(b => b.text || "").join("");
      } else {
        const resumePart = resume?.source === "paste" ? `\n\nCandidate resume:\n${resume.content}` : "";
        text = await callClaude(apiKey, buildMatchPrompt(job, skillsText) + resumePart);
      }

      const clean = text.replace(/```json|```/g, "").trim();
      setResult(JSON.parse(clean));
    } catch (e) {
      setError(e.message?.includes("invalid") ? "Invalid API key — check Settings." : "Couldn't analyze — please try again.");
    }
    setLoading(false);
  };

  const buildMatchPrompt = (job, skillsText) =>
    `You are a career coach. Assess this candidate's match for the job.
Job: ${job.role} at ${job.company}
${job.salaryMin ? `Salary: ${fmtSalary(job.salaryMin, job.salaryMax)}` : ""}
Work type: ${job.locationType}
${job.notes ? `Notes: ${job.notes}` : ""}
Candidate skills/experience: ${skillsText}
Respond ONLY with JSON (no markdown): {"score":<0-100>,"summary":"<2 encouraging sentences>","strengths":["s1","s2","s3"],"gaps":["g1","g2"]}`;

  const hasResume = !!resume;

  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={sheetBox}>
        <Pill />
        <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.4rem", margin: "0 0 6px" }}>☕ Brew Your Match</h2>
        <p style={{ color: "#a3785a", fontSize: "12px", margin: "0 0 18px" }}>AI-powered fit score for this role</p>

        <div style={{ ...card, padding: "12px 14px", marginBottom: "18px" }}>
          <p style={{ color: "#3b2a1a", fontWeight: "700", margin: "0 0 3px", fontSize: "14px" }}>{job.role}</p>
          <p style={{ color: "#a3785a", margin: 0, fontSize: "12px" }}>{job.company} · {job.locationType}</p>
        </div>

        {hasResume && (
          <div style={{ background: "#eef5f0", border: "1px solid #c5dece", borderRadius: "10px", padding: "10px 12px", marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "16px" }}>📄</span>
            <p style={{ color: "#4a8c6f", fontSize: "12px", margin: 0 }}>
              <strong>Resume loaded:</strong> {resume.source === "pdf" ? resume.fileName : "Pasted text"} — will be used automatically.
            </p>
          </div>
        )}

        {!result ? (
          <>
            <label style={labelSt}>{hasResume ? "Additional skills or context (optional)" : "Your Skills & Experience"}</label>
            <textarea rows={hasResume ? 3 : 6} value={skills} onChange={e => setSkills(e.target.value)}
              placeholder={hasResume ? "Any extra context to add beyond your resume..." : "e.g. 5 years React & TypeScript, led a team of 3, built dashboards for fintech..."}
              style={{ ...inputSt, resize: "vertical", lineHeight: "1.6" }} />
            {error && (
              <div style={{ background: "#fdecea", border: "1px solid #f5c6c0", borderRadius: "10px", padding: "10px 12px", marginTop: "10px" }}>
                <p style={{ color: "#b85c3a", fontSize: "12px", margin: 0 }}>⚠️ {error}</p>
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
              <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Cancel</button>
              <button onClick={analyze} disabled={loading || (!skills.trim() && !hasResume)}
                style={{ ...btnPrimary, flex: 2, background: (loading || (!skills.trim() && !hasResume)) ? "#c9b8a4" : "#6b3f1f", cursor: (loading || (!skills.trim() && !hasResume)) ? "wait" : "pointer" }}>
                {loading ? "Brewing... ☕" : "Analyze My Fit ✨"}
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ textAlign: "center", margin: "0 0 20px" }}>
              <div style={{ fontSize: "54px", fontFamily: "'Playfair Display', serif", color: result.score >= 85 ? "#4a8c6f" : result.score >= 65 ? "#c49a3c" : "#b85c3a", lineHeight: 1 }}>{result.score}%</div>
              <div style={{ color: "#a3785a", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1.5px", marginTop: "4px" }}>Job Match Score</div>
              <p style={{ color: "#3b2a1a", fontSize: "13px", marginTop: "12px", lineHeight: "1.7", background: "#f5ede4", padding: "12px 14px", borderRadius: "12px" }}>{result.summary}</p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "18px" }}>
              <div style={{ background: "#eef5f0", border: "1px solid #c5dece", borderRadius: "12px", padding: "14px" }}>
                <p style={{ color: "#4a8c6f", fontSize: "11px", fontWeight: "700", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "1px" }}>✅ Strengths</p>
                {(result.strengths || []).map((s, i) => <p key={i} style={{ color: "#2d6b50", fontSize: "12px", margin: "4px 0", lineHeight: "1.5" }}>• {s}</p>)}
              </div>
              <div style={{ background: "#fdf3ec", border: "1px solid #e8c4a8", borderRadius: "12px", padding: "14px" }}>
                <p style={{ color: "#a3785a", fontSize: "11px", fontWeight: "700", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "1px" }}>📈 Gaps</p>
                {(result.gaps || []).map((g, i) => <p key={i} style={{ color: "#7a5030", fontSize: "12px", margin: "4px 0", lineHeight: "1.5" }}>• {g}</p>)}
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button onClick={() => setResult(null)} style={{ ...btnSecondary, flex: 1 }}>Re-analyze</button>
              <button onClick={() => { onSave(result.score); onClose(); }} style={{ ...btnPrimary, flex: 2 }}>Save Score ☕</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Job Form Modal ───────────────────────────────────────────────────────────

function JobModal({ job, onClose, onSave }) {
  const [form, setForm] = useState(job || EMPTY_FORM);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const Field = ({ label, col, children }) => (
    <div style={{ gridColumn: col || "auto" }}>
      <label style={labelSt}>{label}</label>
      {children}
    </div>
  );
  return (
    <div onClick={onClose} style={sheetWrap}>
      <div onClick={e => e.stopPropagation()} style={sheetBox}>
        <Pill />
        <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", fontSize: "1.4rem", margin: "0 0 20px" }}>{job ? "Edit Order" : "New Order ☕"}</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <Field label="Company" col="1/-1"><input style={inputSt} value={form.company} onChange={e => set("company", e.target.value)} placeholder="Company name" /></Field>
          <Field label="Role" col="1/-1"><input style={inputSt} value={form.role} onChange={e => set("role", e.target.value)} placeholder="Job title" /></Field>
          <Field label="Status">
            <select style={inputSt} value={form.status} onChange={e => set("status", e.target.value)}>
              {STATUSES.map(s => <option key={s.label}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select style={inputSt} value={form.priority} onChange={e => set("priority", e.target.value)}>
              {PRIORITIES.map(p => <option key={p.label}>{p.label}</option>)}
            </select>
          </Field>
          <Field label="Min Salary ($)"><input style={inputSt} type="number" value={form.salaryMin} onChange={e => set("salaryMin", e.target.value)} placeholder="80000" /></Field>
          <Field label="Max Salary ($)"><input style={inputSt} type="number" value={form.salaryMax} onChange={e => set("salaryMax", e.target.value)} placeholder="120000" /></Field>
          <Field label="Location"><input style={inputSt} value={form.location} onChange={e => set("location", e.target.value)} placeholder="City, State" /></Field>
          <Field label="Work Type">
            <select style={inputSt} value={form.locationType} onChange={e => set("locationType", e.target.value)}>
              {LOCATION_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Recruiter Name"><input style={inputSt} value={form.recruiterName} onChange={e => set("recruiterName", e.target.value)} placeholder="Full name" /></Field>
          <Field label="Recruiter Email"><input style={inputSt} type="email" value={form.recruiterEmail} onChange={e => set("recruiterEmail", e.target.value)} placeholder="email@co.com" /></Field>
          <Field label="Deadline" col="1/-1"><input type="date" style={{ ...inputSt, colorScheme: "light" }} value={form.deadline} onChange={e => set("deadline", e.target.value)} /></Field>
          <Field label="Notes" col="1/-1"><textarea style={{ ...inputSt, resize: "vertical" }} rows={3} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Anything worth noting…" /></Field>
        </div>
        <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
          <button onClick={onClose} style={{ ...btnSecondary, flex: 1 }}>Cancel</button>
          <button onClick={() => onSave(form)} style={{ ...btnPrimary, flex: 2 }}>Save Order ☕</button>
        </div>
      </div>
    </div>
  );
}

// ─── Job Card ─────────────────────────────────────────────────────────────────

function JobCard({ job, resume, onEdit, onDelete, onAI, onTailor }) {
  const [expanded, setExpanded] = useState(false);
  const si = statusInfo(job.status);
  const pi = priorityInfo(job.priority);
  const salary = fmtSalary(job.salaryMin, job.salaryMax);

  return (
    <div style={{ ...card, marginBottom: "10px", overflow: "hidden", boxShadow: "0 1px 4px rgba(59,42,26,0.07)" }}>
      <div onClick={() => setExpanded(e => !e)} style={{ padding: "15px 16px", cursor: "pointer" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "6px" }}>
              <span style={{ background: si.color + "18", color: si.color, border: `1.5px solid ${si.color}40`, borderRadius: "20px", padding: "2px 10px", fontSize: "11px", fontWeight: "700" }}>{si.emoji} {job.status}</span>
              <span style={{ color: pi.color, fontSize: "11px", fontWeight: "600", display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: pi.color, display: "inline-block" }} />{job.priority}
              </span>
            </div>
            <p style={{ color: "#3b2a1a", fontWeight: "700", fontSize: "16px", margin: "0 0 2px", fontFamily: "'Playfair Display', serif" }}>{job.company}</p>
            <p style={{ color: "#7a5c40", fontSize: "13px", margin: 0 }}>{job.role}</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "8px", flexShrink: 0 }}>
            <MatchRing score={job.matchScore} />
            <span style={{ color: "#c9b8a4", fontSize: "11px" }}>{expanded ? "▲" : "▼"}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
          {salary && <Chip bg="#eef5f0" color="#4a8c6f" border="#c5dece">💰 {salary}</Chip>}
          <Chip bg="#f0ece8" color="#7a5c40" border="#d9cbbf">
            {job.locationType === "Remote" ? "🌎" : job.locationType === "Hybrid" ? "🏠" : "🏢"} {job.locationType}{job.location ? ` · ${job.location}` : ""}
          </Chip>
          {job.deadline && <Chip bg="#fdf3ec" color="#a3785a" border="#e8c4a8">📅 {job.deadline}</Chip>}
        </div>
      </div>

      {expanded && (
        <div style={{ borderTop: "1.5px solid #f0e6dc", padding: "14px 16px", background: "#fdf8f4" }}>
          {(job.recruiterName || job.recruiterEmail) && (
            <div style={{ marginBottom: "12px" }}>
              <p style={{ ...labelSt, marginBottom: "4px" }}>Recruiter</p>
              {job.recruiterName && <p style={{ color: "#3b2a1a", fontSize: "13px", margin: "0 0 2px" }}>{job.recruiterName}</p>}
              {job.recruiterEmail && <a href={`mailto:${job.recruiterEmail}`} style={{ color: "#6b3f1f", fontSize: "12px" }}>{job.recruiterEmail}</a>}
            </div>
          )}
          {job.notes && (
            <div style={{ marginBottom: "14px" }}>
              <p style={{ ...labelSt, marginBottom: "4px" }}>Notes</p>
              <p style={{ color: "#7a5c40", fontSize: "13px", margin: 0, lineHeight: "1.6" }}>{job.notes}</p>
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
            <button onClick={() => onAI(job)} style={{ padding: "11px", borderRadius: "10px", border: "none", background: "#6b3f1f", color: "#fffdf9", fontFamily: "'Playfair Display', serif", fontSize: "13px", cursor: "pointer", fontWeight: "700" }}>☕ AI Match</button>
            <button onClick={() => onTailor(job)} style={{ padding: "11px", borderRadius: "10px", border: "none", background: resume ? "#4a8c6f" : "#c9b8a4", color: "#fffdf9", fontFamily: "'Playfair Display', serif", fontSize: "13px", cursor: "pointer", fontWeight: "700" }}>✍️ Tailor Resume</button>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button onClick={() => onEdit(job)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "1.5px solid #e8ddd0", background: "transparent", color: "#a3785a", cursor: "pointer", fontSize: "13px" }}>✏️ Edit</button>
            <button onClick={() => onDelete(job.id)} style={{ padding: "10px 16px", borderRadius: "10px", border: "none", background: "#fdecea", color: "#b85c3a", cursor: "pointer", fontSize: "13px" }}>🗑</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [jobs, setJobs] = useState(SAMPLE_JOBS);
  const [modal, setModal] = useState(null);
  const [aiJob, setAiJob] = useState(null);
  const [tailorJob, setTailorJob] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showResume, setShowResume] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [resume, setResume] = useState(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  const [view, setView] = useState("list");

  const nextId = useMemo(() => Math.max(0, ...jobs.map(j => j.id)) + 1, [jobs]);
  const handleSave = form => { if (form.id) setJobs(js => js.map(j => j.id === form.id ? form : j)); else setJobs(js => [...js, { ...form, id: nextId }]); setModal(null); };
  const handleAISave = score => setJobs(js => js.map(j => j.id === aiJob.id ? { ...j, matchScore: score } : j));
  const handleDelete = id => setJobs(js => js.filter(j => j.id !== id));

  const filtered = jobs.filter(j =>
    (filter === "All" || j.status === filter) &&
    (!search || j.company.toLowerCase().includes(search.toLowerCase()) || j.role.toLowerCase().includes(search.toLowerCase()))
  );

  const statusData = useMemo(() =>
    STATUSES.map(s => ({ name: s.label, value: jobs.filter(j => j.status === s.label).length, color: s.color, emoji: s.emoji })).filter(d => d.value > 0)
  , [jobs]);

  const avgMatch = useMemo(() => {
    const scored = jobs.filter(j => j.matchScore != null);
    return scored.length ? Math.round(scored.reduce((a, j) => a + j.matchScore, 0) / scored.length) : null;
  }, [jobs]);

  return (
    <div style={{ minHeight: "100vh", background: "#f7f0e8", fontFamily: "'Lato', sans-serif", color: "#3b2a1a", maxWidth: "600px", margin: "0 auto" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Lato:wght@300;400;700&display=swap');
        * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        input:focus, textarea:focus, select:focus { border-color: #6b3f1f !important; outline: none; }
        ::-webkit-scrollbar { width: 4px; height: 4px; } ::-webkit-scrollbar-thumb { background: #d9cbbf; border-radius: 4px; }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>

      {/* ── Sticky Nav ── */}
      <div style={{ background: "#fffdf9", borderBottom: "1.5px solid #e8ddd0", padding: "20px 20px 0", position: "sticky", top: 0, zIndex: 10, boxShadow: "0 2px 12px rgba(59,42,26,0.06)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.9rem", margin: 0, color: "#3b2a1a", letterSpacing: "-0.5px" }}>☕ BrewBoard</h1>
            <p style={{ color: "#a3785a", fontSize: "12px", margin: "3px 0 0", fontWeight: "300" }}>
              {jobs.length} in the queue · {jobs.filter(j => j.status === "Offer Received").length} offer{jobs.filter(j => j.status === "Offer Received").length !== 1 ? "s" : ""} on the counter
            </p>
          </div>
          <div style={{ display: "flex", gap: "7px", alignItems: "center" }}>
            {/* Resume button */}
            <button onClick={() => setShowResume(true)} title="My Resume" style={{ background: resume ? "#eef5f0" : "#fdf3ec", border: `1.5px solid ${resume ? "#c5dece" : "#e8c4a8"}`, color: resume ? "#4a8c6f" : "#a3785a", borderRadius: "50px", padding: "9px 13px", fontSize: "14px", cursor: "pointer", fontWeight: "700" }}>
              {resume ? "📄✓" : "📄"}
            </button>
            {/* API key button */}
            <button onClick={() => setShowSettings(true)} title="AI Settings" style={{ background: apiKey ? "#eef5f0" : "#fdf3ec", border: `1.5px solid ${apiKey ? "#c5dece" : "#e8c4a8"}`, color: apiKey ? "#4a8c6f" : "#a3785a", borderRadius: "50px", padding: "9px 13px", fontSize: "14px", cursor: "pointer", fontWeight: "700" }}>
              {apiKey ? "🔑✓" : "🔑"}
            </button>
            <button onClick={() => setModal("new")} style={{ background: "#6b3f1f", border: "none", color: "#fffdf9", borderRadius: "50px", padding: "10px 18px", fontFamily: "'Playfair Display', serif", fontSize: "14px", cursor: "pointer", boxShadow: "0 3px 14px rgba(107,63,31,0.3)", fontWeight: "700" }}>
              + Order
            </button>
          </div>
        </div>
        <div style={{ display: "flex" }}>
          {[["list", "☕ Orders"], ["charts", "📊 Overview"]].map(([v, label]) => (
            <button key={v} onClick={() => setView(v)} style={{ flex: 1, padding: "10px", border: "none", background: "transparent", color: view === v ? "#6b3f1f" : "#a3785a", fontFamily: "'Playfair Display', serif", fontSize: "14px", cursor: "pointer", borderBottom: view === v ? "2.5px solid #6b3f1f" : "2.5px solid transparent", fontWeight: view === v ? "700" : "400", transition: "all 0.2s" }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div style={{ padding: "20px 16px 100px" }}>

        {/* Daily quote */}
        <div style={{ background: "#fffdf9", border: "1.5px solid #e8ddd0", borderRadius: "16px", padding: "16px 18px", marginBottom: "18px", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: "16px", top: "50%", transform: "translateY(-50%)", fontSize: "42px", opacity: 0.08 }}>☕</div>
          <p style={{ color: "#a3785a", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1.5px", margin: "0 0 6px", fontWeight: "700" }}>Today's Brew ✨</p>
          <p style={{ color: "#3b2a1a", fontSize: "13px", margin: 0, fontStyle: "italic", lineHeight: "1.7", fontFamily: "'Playfair Display', serif" }}>"{quote}"</p>
        </div>

        {view === "list" ? (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "8px", marginBottom: "18px" }}>
              {[
                { label: "Applied", val: jobs.filter(j => j.status === "Applied").length, color: "#6f9e7b" },
                { label: "Interviews", val: jobs.filter(j => j.status === "Interview Scheduled").length, color: "#c49a3c" },
                { label: "Offers", val: jobs.filter(j => j.status === "Offer Received").length, color: "#4a8c6f" },
                { label: "Avg Match", val: avgMatch != null ? `${avgMatch}%` : "–", color: "#a3785a" },
              ].map(s => (
                <div key={s.label} style={{ ...card, padding: "10px 6px", textAlign: "center", boxShadow: "0 1px 4px rgba(59,42,26,0.06)" }}>
                  <p style={{ color: s.color, fontFamily: "'Playfair Display', serif", fontSize: "1.3rem", margin: "0 0 2px", lineHeight: 1, fontWeight: "700" }}>{s.val}</p>
                  <p style={{ color: "#a3785a", fontSize: "9px", margin: 0, textTransform: "uppercase", letterSpacing: "0.5px" }}>{s.label}</p>
                </div>
              ))}
            </div>

            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search company or role…"
              style={{ ...inputSt, marginBottom: "12px", padding: "12px 16px" }} />

            <div style={{ display: "flex", gap: "7px", overflowX: "auto", paddingBottom: "10px", marginBottom: "14px", scrollbarWidth: "none" }}>
              {["All", ...STATUSES.map(s => s.label)].map(f => {
                const si = STATUSES.find(s => s.label === f);
                const active = filter === f;
                const color = si?.color || "#6b3f1f";
                return (
                  <button key={f} onClick={() => setFilter(f)} style={{ whiteSpace: "nowrap", padding: "7px 14px", borderRadius: "20px", border: `1.5px solid ${active ? color : "#e8ddd0"}`, background: active ? color + "18" : "#fffdf9", color: active ? color : "#a3785a", fontSize: "12px", cursor: "pointer", fontWeight: active ? "700" : "400", transition: "all 0.15s" }}>
                    {si ? si.emoji + " " : ""}{f}
                  </button>
                );
              })}
            </div>

            {filtered.length === 0 ? (
              <div style={{ textAlign: "center", padding: "70px 20px", color: "#c9b8a4" }}>
                <div style={{ fontSize: "48px", marginBottom: "12px" }}>☕</div>
                <p style={{ fontFamily: "'Playfair Display', serif", fontSize: "15px", color: "#a3785a" }}>The queue is empty.</p>
                <p style={{ fontSize: "12px", marginTop: "4px" }}>Place a new order to get started!</p>
              </div>
            ) : (
              filtered.map(job => (
                <JobCard key={job.id} job={job} resume={resume}
                  onEdit={j => setModal(j)} onDelete={handleDelete}
                  onAI={j => setAiJob(j)} onTailor={j => setTailorJob(j)} />
              ))
            )}
          </>
        ) : (
          <>
            <div style={{ ...card, padding: "20px", marginBottom: "16px", boxShadow: "0 1px 6px rgba(59,42,26,0.07)" }}>
              <p style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", margin: "0 0 4px", fontSize: "1.1rem", fontWeight: "700" }}>Applications by Status</p>
              <p style={{ color: "#a3785a", fontSize: "11px", margin: "0 0 16px" }}>Your full order history at a glance</p>
              {statusData.length === 0 ? (
                <p style={{ color: "#c9b8a4", textAlign: "center", padding: "40px 0", fontSize: "14px" }}>No orders yet — place one! ☕</p>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={65} outerRadius={95} paddingAngle={4} dataKey="value" strokeWidth={0}>
                        {statusData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: "#fffdf9", border: "1.5px solid #e8ddd0", borderRadius: "10px", color: "#3b2a1a", fontSize: "12px", boxShadow: "0 4px 16px rgba(59,42,26,0.1)" }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" }}>
                    {statusData.map(d => (
                      <span key={d.name} style={{ background: d.color + "18", color: d.color, border: `1.5px solid ${d.color}40`, borderRadius: "20px", padding: "4px 12px", fontSize: "12px", fontWeight: "600" }}>
                        {d.emoji} {d.name} ({d.value})
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>

            <p style={{ fontFamily: "'Playfair Display', serif", color: "#3b2a1a", margin: "0 0 12px", fontSize: "1.1rem", fontWeight: "700" }}>☕ AI Match Leaderboard</p>
            {jobs.filter(j => j.matchScore != null).sort((a, b) => b.matchScore - a.matchScore).map((j, i) => (
              <div key={j.id} style={{ ...card, padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px", boxShadow: "0 1px 4px rgba(59,42,26,0.06)" }}>
                <span style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.1rem", color: i === 0 ? "#c49a3c" : i === 1 ? "#a3785a" : i === 2 ? "#9a7355" : "#c9b8a4", minWidth: "22px", fontWeight: "700" }}>#{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ color: "#3b2a1a", fontWeight: "700", fontSize: "14px", margin: "0 0 2px", fontFamily: "'Playfair Display', serif" }}>{j.company}</p>
                  <p style={{ color: "#a3785a", fontSize: "12px", margin: 0 }}>{j.role}</p>
                </div>
                <MatchRing score={j.matchScore} />
              </div>
            ))}
            {jobs.filter(j => j.matchScore != null).length === 0 && (
              <div style={{ textAlign: "center", padding: "30px", color: "#c9b8a4", fontSize: "13px" }}>Open a job card and tap "☕ AI Match" to score</div>
            )}
          </>
        )}
      </div>

      {/* ── Modals ── */}
      {modal && <JobModal job={modal === "new" ? null : modal} onClose={() => setModal(null)} onSave={handleSave} />}
      {aiJob && <AIMatchModal job={aiJob} resume={resume} apiKey={apiKey} onClose={() => setAiJob(null)} onSave={handleAISave} onSetupKey={() => setShowSettings(true)} />}
      {tailorJob && <TailorModal job={tailorJob} resume={resume} apiKey={apiKey} onClose={() => setTailorJob(null)} onSetupKey={() => setShowSettings(true)} onSetupResume={() => setShowResume(true)} />}
      {showSettings && <APIKeyModal apiKey={apiKey} onSave={setApiKey} onClose={() => setShowSettings(false)} />}
      {showResume && <ResumeModal resume={resume} onSave={setResume} onClose={() => setShowResume(false)} />}
    </div>
  );
}