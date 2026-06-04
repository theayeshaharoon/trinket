import { useState, useEffect } from "react";
import "./App.css";

const STORAGE_KEY = "trinket_v5";

const STICKER_MILESTONES = [
  { count: 1,  label: "first spark",   emoji: "✨" },
  { count: 5,  label: "handful",       emoji: "🌿" },
  { count: 10, label: "a full tin",    emoji: "🎀" },
  { count: 25, label: "collector",     emoji: "🪩" },
  { count: 50, label: "keeper",        emoji: "🌙" },
];

const SEASONAL_MESSAGES = {
  winter: { label: "winter",  line: "Some ideas need a long sleep.",       emoji: "❄️" },
  spring: { label: "spring",  line: "Let what's ready bloom.",             emoji: "🌸" },
  summer: { label: "summer",  line: "Bright things deserve to be kept.",   emoji: "☀️" },
  autumn: { label: "autumn",  line: "Release what's finished its turn.",   emoji: "🍂" },
};

function getSeason() {
  const m = new Date().getMonth();
  if (m <= 1 || m === 11) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "autumn";
}

function loadIdeas() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveIdeas(ideas) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas));
}

export default function App() {
  const [screen, setScreen]           = useState("home");
  const [ideas, setIdeas]             = useState(loadIdeas);
  const [draft, setDraft]             = useState("");
  const [unlockedStickers, setUnlocked] = useState([]);
  const [newSticker, setNewSticker]   = useState(null);
  const [seasonal, setSeasonal]       = useState(false);
  const [reviewIdx, setReviewIdx]     = useState(0);
  const [reviewQueue, setReviewQueue] = useState([]);

  useEffect(() => { saveIdeas(ideas); }, [ideas]);

  useEffect(() => {
    const total = ideas.length;
    STICKER_MILESTONES.forEach(m => {
      if (total >= m.count && !unlockedStickers.find(s => s.count === m.count)) {
        setUnlocked(prev => [...prev, m]);
        setNewSticker(m);
        setTimeout(() => setNewSticker(null), 3200);
      }
    });
  }, [ideas]);

  function dropIdea() {
    if (!draft.trim()) return;
    const idea = { id: Date.now(), text: draft.trim(), date: new Date().toISOString() };
    setIdeas(prev => [idea, ...prev]);
    setDraft("");
    setScreen("home");
  }

  function startReview() {
    setReviewQueue([...ideas]);
    setReviewIdx(0);
    setScreen("review");
  }

  function reviewAction(action) {
    const current = reviewQueue[reviewIdx];
    if (action === "let-go") {
      setIdeas(prev => prev.filter(i => i.id !== current.id));
    } else if (action === "time") {
      setIdeas(prev => prev.map(i => i.id === current.id ? { ...i, starred: true } : i));
    }
    if (reviewIdx + 1 >= reviewQueue.length) {
      setSeasonal(true);
    } else {
      setReviewIdx(reviewIdx + 1);
    }
  }

  function closeSeasonal() {
    setSeasonal(false);
    setScreen("home");
  }

  return (
    <div className="app">
      {newSticker && (
        <div className="sticker-toast">
          <span className="sticker-emoji">{newSticker.emoji}</span>
          <span className="sticker-label">unlocked · {newSticker.label}</span>
        </div>
      )}
      {seasonal && <SeasonalScreen onClose={closeSeasonal} />}
      {screen === "home"   && <HomeScreen ideas={ideas} onDrop={() => setScreen("drop")} onReview={startReview} unlockedStickers={unlockedStickers} />}
      {screen === "drop"   && <DropScreen draft={draft} setDraft={setDraft} onDrop={dropIdea} onBack={() => setScreen("home")} />}
      {screen === "review" && !seasonal && (
        <ReviewScreen idea={reviewQueue[reviewIdx]} index={reviewIdx} total={reviewQueue.length} onAction={reviewAction} onBack={() => setScreen("home")} />
      )}
    </div>
  );
}

/* ════════════════════════════════
   TIN COLLAGE
════════════════════════════════ */

// Seeded pseudo-random — deterministic per idea id so positions don't jump on re-render
function seededRand(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

const NOTE_COLORS = ["#E6E0C4", "#f5edb0", "#c8ddf0", "#f0d4d4", "#d4ecd4", "#fde8c8"];

// Tray canvas dimensions (matches CSS: left 17%, right 15% of 280px tin = ~190px wide; top 50% bottom 7% of 230px = ~99px tall)
const TRAY_W = 188;
const TRAY_H = 96;
const NOTE_W = 44;
const NOTE_H = 30;

function TinCollage({ ideas }) {

  // Build layout items: notes for every idea + fixed charms
  const noteItems = ideas.map((idea, i) => {
    const rng = seededRand(idea.id % 0xffffffff);
    const x   = rng() * (TRAY_W - NOTE_W - 4) + 2;       // 2..TRAY_W-NOTE_W-2
    const y   = rng() * (TRAY_H - NOTE_H - 4) + 2;
    const rot = (rng() - 0.5) * 22;                        // -11..+11 deg
    const bg  = NOTE_COLORS[i % NOTE_COLORS.length];
    const z   = 10 + (i % 12);                             // layer variation
    return { idea, x, y, rot, bg, z };
  });

  return (
    <div className="tin-scene">
      <img src="/tin10.png" className="tin-photo" alt="trinket tin" />

      <div className="tin-canvas">

        {/* ── Notes: one per idea, distributed across full tray ── */}
        {noteItems.map(({ idea, x, y, rot, bg, z }) => (
          <div
            key={idea.id}
            className="tin-note"
            style={{
              left:      `${x}px`,
              top:       `${y}px`,
              transform: `rotate(${rot}deg)`,
              background: bg,
              zIndex:    z,
            }}
          >
            {idea.text.slice(0, 28)}{idea.text.length > 28 ? "…" : ""}
          </div>
        ))}

        {/* ── Decorative charms — always on top ── */}
        <img src="/6.png" className="charm-deco patch-deco"  alt="" />
        <img src="/2.png" className="charm-deco heart-deco"  alt="" />
        <img src="/3.png" className="charm-deco lock-deco"   alt="" />
        <img src="/7.png" className="charm-deco star-deco"   alt="" />

      </div>
    </div>
  );
}

/* ════════════════════════════════
   HOME SCREEN
════════════════════════════════ */
function HomeScreen({ ideas, onDrop, onReview, unlockedStickers }) {
  const count = ideas.length;
  return (
    <div className="screen home-screen">
      <header className="home-header">
        <h1 className="app-title">Trinket</h1>
        <p className="app-sub">a tin for unfinished things</p>
      </header>

      <TinCollage ideas={ideas} />

      <p className="idea-count">
        {count === 0 ? "your tin is empty" : `${count} idea${count !== 1 ? "s" : ""} inside`}
      </p>

      <div className="home-actions">
        <button className="btn-primary" onClick={onDrop}>drop something in</button>
        {count > 0 && (
          <button className="btn-ghost" onClick={onReview}>open the tin</button>
        )}
      </div>

      {unlockedStickers.length > 0 && (
        <div className="sticker-row">
          {unlockedStickers.map(s => (
            <span key={s.count} title={s.label} className="sticker-badge">{s.emoji}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════
   DROP SCREEN
════════════════════════════════ */
function DropScreen({ draft, setDraft, onDrop, onBack }) {
  return (
    <div className="screen drop-screen">
      <button className="back-btn" onClick={onBack}>← back</button>
      <div className="notebook">
        <div className="notebook-lines" aria-hidden="true" />
        <p className="notebook-label">what's on your mind?</p>
        <textarea
          className="idea-input"
          placeholder="a half-formed thought, a what-if, a someday…"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          autoFocus
          maxLength={280}
        />
        <div className="drop-footer">
          <span className="char-count">{draft.length}/280</span>
          <button className="btn-primary" onClick={onDrop} disabled={!draft.trim()}>
            tuck it away
          </button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════
   REVIEW SCREEN
════════════════════════════════ */
function ReviewScreen({ idea, index, total, onAction, onBack }) {
  if (!idea) return null;
  const date = new Date(idea.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="screen review-screen">
      <button className="back-btn" onClick={onBack}>← back</button>
      <p className="review-progress">{index + 1} of {total}</p>
      <div className="review-card">
        {idea.starred && <span className="starred-badge">✨ it's time</span>}
        <p className="review-text">{idea.text}</p>
        <p className="review-date">{date}</p>
      </div>
      <div className="review-actions">
        <button className="review-btn keep"   onClick={() => onAction("keep")}>   <span>🫶</span> keep    </button>
        <button className="review-btn let-go" onClick={() => onAction("let-go")}> <span>🗑️</span> let go  </button>
        <button className="review-btn time"   onClick={() => onAction("time")}>   <span>✨</span> it's time </button>
      </div>
    </div>
  );
}

/* ════════════════════════════════
   SEASONAL SCREEN
════════════════════════════════ */
function SeasonalScreen({ onClose }) {
  const s = SEASONAL_MESSAGES[getSeason()];
  return (
    <div className="seasonal-overlay">
      <div className="seasonal-card">
        <span className="seasonal-emoji">{s.emoji}</span>
        <p className="seasonal-line">{s.line}</p>
        <p className="seasonal-season">{s.label}</p>
        <button className="btn-primary" onClick={onClose}>close the tin</button>
      </div>
    </div>
  );
}
