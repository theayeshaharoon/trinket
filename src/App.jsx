import { useState, useEffect } from "react";
import "./App.css";

const PROMPTS = [
  "What's rattling around in your head?",
  "A half-thought counts.",
  "Too small for a notes app. Perfect for here.",
  "What have you been quietly thinking about?",
  "Drop it. You can decide later.",
];

const TYPES = ["receipt", "polaroid", "sticky", "ticket", "folded", "charm"];
const TYPE_EMOJIS = { receipt: "🧾", polaroid: "📷", sticky: "📝", ticket: "🎫", folded: "📄", charm: "💗" };
const CHARM_EMOJIS = ["🌸", "✦", "🎀", "💫", "🌙", "🍓", "🦋", "🌷"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const SEASONS = ["❄️","❄️","🌸","🌸","🌿","🌿","☀️","☀️","🍂","🍂","❄️","❄️"];

const STICKER_RULES = [
  { id: "first",     emoji: "⭐", style: { top: "10px",   left: "8px",   transform: "rotate(-8deg)" },  check: (s) => s.totalDropped >= 1 },
  { id: "ten",       emoji: "🌸", style: { top: "6px",    right: "10px", transform: "rotate(6deg)" },   check: (s) => s.totalDropped >= 10 },
  { id: "review",    emoji: "🔴", style: { bottom: "12px",right: "8px",  transform: "rotate(-5deg)" },  check: (s) => s.totalReviews >= 1 },
  { id: "keeper",    emoji: "🎀", style: { bottom: "10px",left: "12px",  transform: "rotate(4deg)" },   check: (s) => s.totalKept >= 5 },
  { id: "butterfly", emoji: "🦋", style: { top: "48%",    right: "4px",  transform: "rotate(0deg)" },   check: (s) => s.totalReleased >= 5 },
];

function defaultState() {
  return { ideas: [], lastReview: null, stickers: [], totalDropped: 0, totalKept: 0, totalReleased: 0, totalReviews: 0, onboarded: false };
}

function loadState() {
  try { return JSON.parse(localStorage.getItem("trinket_state") || "null") || defaultState(); }
  catch { return defaultState(); }
}

function escHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatDate(iso) {
  const d = new Date(iso);
  return "dropped " + MONTHS[d.getMonth()] + " " + d.getDate();
}

// ── Mini object for inside tin ──
function MiniObject({ type }) {
  if (type === "receipt") return (
    <div className="obj-mini obj-receipt-mini">
      <div className="r-line" /><div className="r-line short" />
      <div className="r-line" /><div className="r-line short" />
    </div>
  );
  if (type === "polaroid") return <div className="obj-mini obj-polaroid-mini"><div className="p-img" /></div>;
  if (type === "sticky")   return <div className="obj-mini obj-sticky-mini" />;
  if (type === "ticket")   return <div className="obj-mini obj-ticket-mini" />;
  if (type === "folded")   return <div className="obj-mini obj-folded-mini" />;
  if (type === "charm")    return <div className="obj-mini obj-charm-mini" />;
  return null;
}

// ── Card renderers ──
function ReceiptCard({ idea }) {
  const bars = Array.from({ length: 28 }, (_, i) => (
    <div key={i} className="bar" style={{ height: (8 + Math.sin(i * 1.3) * 6) + "px" }} />
  ));
  return (
    <div className="card-receipt">
      <div className="c-top">
        <div className="c-store">✦ trinket</div>
        <div className="c-text">{idea.text}</div>
        <div className="c-date">{formatDate(idea.date)}</div>
      </div>
      <div className="c-barcode">{bars}</div>
    </div>
  );
}

function PolaroidCard({ idea }) {
  const ch = CHARM_EMOJIS[idea.id % CHARM_EMOJIS.length];
  return (
    <div className="card-polaroid">
      <div className="pol-img"><div className="pol-img-inner">{ch}</div></div>
      <div className="pol-text">{idea.text}</div>
      <div className="pol-date">{formatDate(idea.date)}</div>
    </div>
  );
}

function StickyCard({ idea }) {
  return (
    <div className="card-sticky">
      <div className="sticky-text">{idea.text}</div>
      <div className="sticky-date">{formatDate(idea.date)}</div>
    </div>
  );
}

function TicketCard({ idea }) {
  const dots = Array.from({ length: 6 }, (_, i) => <div key={i} className="ticket-dot" />);
  return (
    <div className="card-ticket">
      <div className="ticket-stub">{dots}</div>
      <div className="ticket-body">
        <div className="ticket-title">✦ admit one</div>
        <div className="ticket-text">{idea.text}</div>
        <div className="ticket-date">{formatDate(idea.date)}</div>
      </div>
    </div>
  );
}

function FoldedCard({ idea }) {
  return (
    <div className="card-folded">
      <div className="folded-text">{idea.text}</div>
      <div className="folded-date">{formatDate(idea.date)}</div>
    </div>
  );
}

function CharmCard({ idea }) {
  const ch = CHARM_EMOJIS[idea.id % CHARM_EMOJIS.length];
  return (
    <div className="card-charm">
      <div className="charm-circle">{ch}</div>
      <div>
        <div className="charm-text">{idea.text}</div>
        <div className="charm-date">{formatDate(idea.date)}</div>
      </div>
    </div>
  );
}

function IdeaCardInner({ idea }) {
  if (idea.type === "receipt")  return <ReceiptCard idea={idea} />;
  if (idea.type === "polaroid") return <PolaroidCard idea={idea} />;
  if (idea.type === "sticky")   return <StickyCard idea={idea} />;
  if (idea.type === "ticket")   return <TicketCard idea={idea} />;
  if (idea.type === "folded")   return <FoldedCard idea={idea} />;
  if (idea.type === "charm")    return <CharmCard idea={idea} />;
  return <div style={{ padding: 16 }}>{idea.text}</div>;
}

// ── Main App ──
export default function App() {
  const [state, setState] = useState(loadState);
  const [screen, setScreen] = useState("home");
  const [promptIdx, setPromptIdx] = useState(0);
  const [dropText, setDropText] = useState("");
  const [selectedVibe, setSelectedVibe] = useState(null);
  const [dropping, setDropping] = useState(false);
  const [droppingType, setDroppingType] = useState(null);
  const [toast, setToast] = useState({ msg: "", show: false });
  const [dissolved, setDissolved] = useState([]);
  const [reviewDone, setReviewDone] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setPromptIdx((i) => i + 1), 4000);
    return () => clearInterval(t);
  }, []);

  function save(newState) {
    setState(newState);
    try { localStorage.setItem("trinket_state", JSON.stringify(newState)); } catch {}
  }

  function checkStickers(s) {
    const earned = [...s.stickers];
    STICKER_RULES.forEach((r) => { if (!earned.includes(r.id) && r.check(s)) earned.push(r.id); });
    return { ...s, stickers: earned };
  }

  function showToast(msg) {
    setToast({ msg, show: true });
    setTimeout(() => setToast({ msg: "", show: false }), 2800);
  }

  function goToScreen(name) {
    setScreen(name);
    if (name === "drop") { setDropText(""); setSelectedVibe(null); }
    if (name === "review") { setDissolved([]); setReviewDone(false); }
  }

  function dropIdea() {
    if (!dropText.trim()) return;
    const type = TYPES[Math.floor(Math.random() * TYPES.length)];
    const idea = { id: Date.now(), text: dropText.trim(), type, vibe: selectedVibe, date: new Date().toISOString(), status: "in-tin" };
    setDroppingType(type);
    setDropping(true);
    setTimeout(() => {
      setDropping(false);
      const ns = checkStickers({ ...state, ideas: [...state.ideas, idea], totalDropped: state.totalDropped + 1 });
      save(ns);
      goToScreen("home");
      showToast("Tucked in. You can forget about it now.");
    }, 1100);
  }

  function actOnIdea(id, action) {
    setDissolved((d) => [...d, id]);
    let ns = { ...state, ideas: state.ideas.map((i) => i.id === id ? { ...i, status: action === "release" ? "released" : action === "pin" ? "pinned" : "in-tin" } : i) };
    if (action === "keep" || action === "pin") ns = { ...ns, totalKept: ns.totalKept + 1 };
    if (action === "release") ns = { ...ns, totalReleased: ns.totalReleased + 1 };
    ns = checkStickers(ns);
    save(ns);
    const msgs = { keep: "🫶 keeping this one", release: "gone. lighter now.", pin: "✨ pinned to the lid" };
    showToast(msgs[action]);
  }

  function endReview() {
    const ns = checkStickers({ ...state, lastReview: new Date().toISOString(), totalReviews: state.totalReviews + 1 });
    save(ns);
    setReviewDone(true);
  }

  const activeIdeas = state.ideas.filter((i) => i.status === "in-tin");
  const daysSince = state.lastReview ? (Date.now() - new Date(state.lastReview).getTime()) / 86400000 : 999;
  const showBanner = daysSince >= 30 && activeIdeas.length > 0;
  const reviewIdeas = activeIdeas.filter((i) => !dissolved.includes(i.id));

  return (
    <div className="app-root">
      {/* ONBOARDING */}
      {!state.onboarded && (
        <div className="onboarding">
          <div className="ob-title">✦ Trinket ✦</div>
          <div className="ob-body">
            This is your tin.<br /><br />
            Drop ideas in.<br />Forget about them.<br /><br />
            Once a month, open it up<br />and see what survived.<br /><br />
            That's it.
          </div>
          <button className="ob-btn" onClick={() => save({ ...state, onboarded: true })}>got it, let's go ✦</button>
        </div>
      )}

      {/* HOME */}
      <div className={`screen screen-home ${screen !== "home" ? "hidden" : ""}`}>
        <div className="app-title">Trinket</div>
        <div className="app-sub">a tin for half-finished thoughts</div>

        <div className="tin-wrap">
          <div className={`tin-lid ${activeIdeas.length > 0 && activeIdeas.length % 5 === 0 ? "open" : ""}`}>
            <span className="tin-label-text">✦ my ideas ✦</span>
            <div className="tin-stickers">
              {STICKER_RULES.filter((r) => state.stickers.includes(r.id)).map((r) => (
                <div key={r.id} className="tin-sticker" style={r.style}>{r.emoji}</div>
              ))}
            </div>
          </div>
          <div className="tin-body">
            <div className="tin-inside">
              {activeIdeas.slice(-12).map((idea, i) => {
                const angles = [-6, -3, 0, 3, 6, -4, 2, -2, 4, -5, 1, -1];
                const r = angles[i % angles.length];
                return (
                  <div key={idea.id} className="peek-object" style={{ "--r": r + "deg", transform: `rotate(${r}deg)`, animationDelay: i * 0.3 + "s" }}>
                    <MiniObject type={idea.type} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="tin-count">
          {activeIdeas.length === 0 ? "your tin is empty" : activeIdeas.length === 1 ? "1 idea living here" : `${activeIdeas.length} ideas living here`}
        </div>

        {showBanner && (
          <div className="review-banner" onClick={() => goToScreen("review")}>
            Your tin has been waiting ✦ Open it up
          </div>
        )}

        <button className="drop-btn" onClick={() => goToScreen("drop")}>+</button>
        <div className="drop-hint">drop something</div>
      </div>

      {/* DROP */}
      <div className={`screen screen-drop ${screen !== "drop" ? "hidden" : ""}`}>
        <div className="drop-header">
          <button className="close-btn" onClick={() => goToScreen("home")}>×</button>
        </div>
        <div className="drop-paper">
          <div className="drop-prompt">{PROMPTS[promptIdx % PROMPTS.length]}</div>
          <textarea
            className="drop-textarea"
            value={dropText}
            onChange={(e) => setDropText(e.target.value)}
            maxLength={280}
          />
          <div className={`char-count ${dropText.length > 240 ? "warn" : ""}`}>{dropText.length} / 280</div>
          <div className="vibes">
            {["wild idea", "someday maybe", "just a feeling"].map((v) => (
              <button key={v} className={`vibe-tag ${selectedVibe === v ? "selected" : ""}`} onClick={() => setSelectedVibe(selectedVibe === v ? null : v)}>
                ✦ {v}
              </button>
            ))}
          </div>
          <button className="drop-submit" onClick={dropIdea} disabled={!dropText.trim()}>drop it in</button>
        </div>
      </div>

      {/* REVIEW */}
      <div className={`screen screen-review ${screen !== "review" ? "hidden" : ""}`}>
        <div className="review-header">
          <div className="review-title">Here's what you've been carrying.</div>
          <div className="review-sub">{activeIdeas.length} ideas, patiently waiting.</div>
        </div>

        {reviewDone ? (
          <div className="review-end">
            <div className="season-art">{SEASONS[new Date().getMonth()]}</div>
            <div className="end-title">You've been carrying these quietly.</div>
            <div className="end-sub">That means something.<br /><br />See you next month.</div>
            <button className="end-btn" onClick={() => { goToScreen("home"); showToast("See you next month ✦"); }}>close the tin</button>
          </div>
        ) : (
          <>
            <div className="review-grid">
              {reviewIdeas.map((idea, i) => (
                <div key={idea.id} className="idea-card" style={{ animationDelay: i * 0.08 + "s" }}>
                  <IdeaCardInner idea={idea} />
                  <div className="card-actions">
                    <button className="act-btn keep" onClick={() => actOnIdea(idea.id, "keep")} title="Keep it">🫶</button>
                    <button className="act-btn go"   onClick={() => actOnIdea(idea.id, "release")} title="Let it go">🗑️</button>
                    <button className="act-btn time" onClick={() => actOnIdea(idea.id, "pin")} title="It's time">✨</button>
                  </div>
                </div>
              ))}
            </div>
            {reviewIdeas.length === 0 && <button className="end-btn" style={{marginTop:32}} onClick={endReview}>close the tin</button>}
            {reviewIdeas.length > 0 && <button className="review-done-btn" onClick={endReview}>done for now →</button>}
          </>
        )}
      </div>

      {/* Drop animation */}
      {dropping && (
        <div className="drop-anim">
          <div className="falling-obj">{TYPE_EMOJIS[droppingType]}</div>
        </div>
      )}

      {/* Toast */}
      <div className={`toast ${toast.show ? "show" : ""}`}>{toast.msg}</div>
    </div>
  );
}
