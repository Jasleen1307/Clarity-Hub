import { useState, useEffect, useRef } from "react";
import "./DecisionMaker.css";

const PALETTE = [
  { bg: "#E6F1FB", border: "#378ADD", text: "#0C447C", bar: "#378ADD" },
  { bg: "#E1F5EE", border: "#1D9E75", text: "#085041", bar: "#1D9E75" },
  { bg: "#FAECE7", border: "#D85A30", text: "#993C1D", bar: "#D85A30" },
  { bg: "#EEEDFE", border: "#7F77DD", text: "#3C3489", bar: "#7F77DD" },
  { bg: "#FAEEDA", border: "#BA7517", text: "#854F0B", bar: "#BA7517" },
  { bg: "#FBEAF0", border: "#D4537E", text: "#72243E", bar: "#D4537E" },
];

let nextId = 1;
function makeOption(name = "", pros = "", cons = "") {
  return { id: nextId++, name, pros, cons };
}

function parseLines(text) {
  return text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
}

function AnimatedBar({ pct, color, delay = 0, children }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setWidth(pct), 80 + delay);
    return () => clearTimeout(t);
  }, [pct, delay]);
  return (
    <div style={{
      flex: 1, height: 26, background: "#f0f0ee", borderRadius: 5, overflow: "hidden", position: "relative"
    }}>
      <div style={{
        height: "100%", background: color, borderRadius: 5,
        width: `${width}%`, transition: `width 0.7s cubic-bezier(.4,0,.2,1) ${delay}ms`,
        display: "flex", alignItems: "center", paddingLeft: 10,
        color: "#fff", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700,
        whiteSpace: "nowrap"
      }}>
        {children}
      </div>
    </div>
  );
}

function ProConBar({ pros, cons, delay = 0 }) {
  const total = pros + cons || 1;
  const [proW, setProW] = useState(0);
  const [conW, setConW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => {
      setProW(Math.round((pros / total) * 100));
      setConW(Math.round((cons / total) * 100));
    }, 120 + delay);
    return () => clearTimeout(t);
  }, [pros, cons, total, delay]);
  return (
    <div style={{ display: "flex", gap: 4, height: 20, flex: 1 }}>
      {pros > 0 && (
        <div style={{
          width: `${proW}%`, background: "#1D9E75", borderRadius: 3,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: "#fff", fontWeight: 700,
          transition: `width 0.6s ease ${delay}ms`, minWidth: 22,
        }}>{pros}</div>
      )}
      {cons > 0 && (
        <div style={{
          width: `${conW}%`, background: "#D85A30", borderRadius: 3,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", color: "#fff", fontWeight: 700,
          transition: `width 0.6s ease ${delay}ms`, minWidth: 22,
        }}>{cons}</div>
      )}
    </div>
  );
}

function ConfidenceBar({ pct }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(pct), 200);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <div style={{ background: "#9FE1CB", borderRadius: 20, height: 6, width: "100%", marginTop: 6 }}>
      <div style={{
        height: 6, background: "#085041", borderRadius: 20,
        width: `${w}%`, transition: "width 0.8s cubic-bezier(.4,0,.2,1)"
      }} />
    </div>
  );
}

export default function DecisionMaker() {
  const [options, setOptions] = useState([
    makeOption("Option A", "Fast\nEasy to use\nCheap", "Less features\nBasic UI"),
    makeOption("Option B", "Feature rich\nGreat community", "Expensive\nSteep learning curve\nSlow"),
  ]);
  const [wPros, setWPros] = useState(7);
  const [wCons, setWCons] = useState(5);
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);

  const updateOption = (id, field, value) => {
    setOptions((prev) => prev.map((o) => o.id === id ? { ...o, [field]: value } : o));
    setResult(null);
  };

  const addOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [...prev, makeOption()]);
    setResult(null);
  };

  const removeOption = (id) => {
    setOptions((prev) => prev.filter((o) => o.id !== id));
    setResult(null);
  };

  const analyze = () => {
    const scored = options.map((opt, i) => {
      const pros = parseLines(opt.pros);
      const cons = parseLines(opt.cons);
      const score = pros.length * wPros - cons.length * wCons;
      return { ...opt, prosArr: pros, consArr: cons, score, index: i };
    });

    scored.sort((a, b) => b.score - a.score);
    const maxScore = Math.max(...scored.map((s) => s.score));
    const minScore = Math.min(...scored.map((s) => s.score));
    const range = maxScore - minScore || 1;
    const winner = scored[0];
    const runnerUp = scored[1];
    const rawConf = ((winner.score - (runnerUp?.score ?? 0)) / range) * 100 + 40;
    const confidence = Math.min(100, Math.max(10, Math.round(rawConf)));
    const absMax = Math.max(...scored.map((s) => Math.abs(s.score))) || 1;

    setResult({ scored, winner, confidence, absMax });
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const reset = () => {
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="dm-app">
        <div className="dm-header">
          <div className="dm-badge">DECISION MAKER v1.0</div>
          <h1 className="dm-title">What should you choose?</h1>
          <p className="dm-sub">Add options, list pros & cons, get a smart recommendation</p>
        </div>

        <p className="dm-sec-label">Your options</p>

        <div className="dm-grid">
          {options.map((opt, i) => {
            const pal = PALETTE[i % PALETTE.length];
            const isWinner = result?.winner?.id === opt.id;
            return (
              
              <div
                key={opt.id}
                className={`dm-card${isWinner ? " winner" : ""}`}
                style={{ borderTop: `3px solid ${pal.border}` }}
              >
                <div className="dm-card-hdr">
                  <input
                    className="dm-opt-name"
                    placeholder={`Option ${i + 1} name...`}
                    value={opt.name}
                    onChange={(e) => updateOption(opt.id, "name", e.target.value)}
                  />
                  {options.length > 2 && (
                    <button className="dm-rm-btn" onClick={() => removeOption(opt.id)}>✕</button>
                  )}
                </div>
                <div className="dm-pc">
                  <div>
                    <label className="dm-pc-lbl" style={{ color: "#1D9E75" }}>PROS (one per line)</label>
                    <textarea
                      placeholder={"Fast\nCheap\nEasy to use"}
                      value={opt.pros}
                      onChange={(e) => updateOption(opt.id, "pros", e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="dm-pc-lbl" style={{ color: "#D85A30" }}>CONS (one per line)</label>
                    <textarea
                      placeholder={"Expensive\nRisky\nComplex"}
                      value={opt.cons}
                      onChange={(e) => updateOption(opt.id, "cons", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {options.length < 6 && (
          <button className="dm-add" onClick={addOption}>
            + Add another option
          </button>
        )}

        <div className="dm-weights">
          <p className="dm-sec-label" style={{ marginBottom: 14 }}>How much do these matter?</p>
          <div className="dm-wrow">
            <span className="dm-wlbl">Pros weight</span>
            <input type="range" min="1" max="10" value={wPros} step="1"
              onChange={(e) => setWPros(Number(e.target.value))} />
            <span className="dm-wval">{wPros}</span>
          </div>
          <div className="dm-wrow">
            <span className="dm-wlbl">Cons penalty</span>
            <input type="range" min="1" max="10" value={wCons} step="1"
              onChange={(e) => setWCons(Number(e.target.value))} />
            <span className="dm-wval">{wCons}</span>
          </div>
        </div>

        <button className="dm-analyze" onClick={analyze}>
          Analyze & Recommend →
        </button>

        {result && (
          <div ref={resultRef}>
            <div className="dm-winner">
              <div className="dm-winner-icon">★</div>
              <div style={{ flex: 1 }}>
                <div className="dm-winner-name">
                  Go with: {result.winner.name.trim() || `Option ${result.winner.index + 1}`}
                </div>
                <div className="dm-winner-sub">
                  Score: {result.winner.score} pts · {result.winner.prosArr.length} pros, {result.winner.consArr.length} cons
                </div>
                <ConfidenceBar pct={result.confidence} />
              </div>
              <div className="dm-conf-pct">{result.confidence}%</div>
            </div>

            <div className="dm-chart">
              <p className="dm-sec-label">Overall score comparison</p>
              {result.scored.map((opt, i) => {
                const pal = PALETTE[opt.index % PALETTE.length];
                const label = opt.name.trim() || `Option ${opt.index + 1}`;
                const pct = Math.max(8, Math.round((opt.score / result.absMax) * 88 + 5));
                return (
                  <div className="dm-bar-row" key={opt.id}>
                    <span className="dm-bar-lbl">{label}</span>
                    <AnimatedBar pct={pct} color={pal.bar} delay={i * 90}>
                      {opt.score} pts
                    </AnimatedBar>
                  </div>
                );
              })}
            </div>

            <div className="dm-chart">
              <p className="dm-sec-label">Pros vs Cons breakdown</p>
              {result.scored.map((opt, i) => {
                const label = opt.name.trim() || `Option ${opt.index + 1}`;
                return (
                  <div className="dm-pc-row" key={opt.id}>
                    <span className="dm-bar-lbl">{label}</span>
                    <ProConBar pros={opt.prosArr.length} cons={opt.consArr.length} delay={i * 80} />
                  </div>
                );
              })}
              <div className="dm-legend">
                <span><span className="dm-dot" style={{ background: "#1D9E75" }} />Pros</span>
                <span><span className="dm-dot" style={{ background: "#D85A30" }} />Cons</span>
              </div>
            </div>

            <button className="dm-reset" onClick={reset}>Reset & start over</button>
          </div>
        )}
      </div>
    
  );
}
