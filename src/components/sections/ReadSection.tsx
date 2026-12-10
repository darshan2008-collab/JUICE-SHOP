"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Stage } from "@/components/Stage";
import { RIG, clamp01 } from "@/lib/rig";
import { selectActiveBeer, useStore } from "@/store/useStore";

type WordToken = {
  text: string;
  markIdx: number;
};

export function ReadSection() {
  const active = useStore(selectActiveBeer);
  const wordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const fuseRef = useRef<HTMLDivElement>(null);
  const odoRef = useRef<HTMLSpanElement>(null);
  const [activeNoteIdx, setActiveNoteIdx] = useState(0);
  const [completedMarks, setCompletedMarks] = useState<number[]>([]);

  const tokens = useMemo<WordToken[]>(() => {
    const raw = active.description.split(" ");
    const out: WordToken[] = [];
    let i = 0;
    while (i < raw.length) {
      let matched = -1;
      let matchedLen = 1;
      for (let m = 0; m < active.marks.length; m++) {
        const mWords = active.marks[m].phrase.toLowerCase().replace(/[.,]/g, "").split(" ");
        const slice = raw
          .slice(i, i + mWords.length)
          .join(" ")
          .toLowerCase()
          .replace(/[.,]/g, "");
        if (slice === mWords.join(" ")) {
          matched = m;
          matchedLen = mWords.length;
          break;
        }
      }
      if (matched >= 0) {
        for (let k = 0; k < matchedLen; k++) {
          out.push({ text: raw[i + k], markIdx: matched });
        }
        i += matchedLen;
      } else {
        out.push({ text: raw[i], markIdx: -1 });
        i++;
      }
    }
    return out;
  }, [active]);

  useEffect(() => {
    let raf = 0;
    let lastNote = -1;
    let lastDoneKey = "";
    let lastR = -1;

    const tick = () => {
      const r = Math.min(1, RIG.read / 0.9);
      if (Math.abs(r - lastR) < 0.0005) {
        raf = requestAnimationFrame(tick);
        return;
      }
      lastR = r;
      const d = clamp01((r - 0.1) / 0.76) * tokens.length;

      let latestMark = 0;
      const doneSet = new Set<number>();

      for (let i = 0; i < tokens.length; i++) {
        const el = wordsRef.current[i];
        if (!el) continue;
        const lit = clamp01(d - i);
        const cur = Math.max(0, 1 - Math.abs(d - i - 0.5) * 0.9);
        el.style.setProperty("--lit", lit.toFixed(3));
        el.style.setProperty("--cur", cur.toFixed(3));

        const mk = tokens[i].markIdx;
        if (mk >= 0) {
          if (d >= i + 0.35) latestMark = mk;
          if (lit >= 0.98) doneSet.add(mk);
        }
      }

      if (latestMark !== lastNote) {
        lastNote = latestMark;
        setActiveNoteIdx(latestMark);
      }

      const doneArr = Array.from(doneSet).sort();
      const doneKey = doneArr.join(",");
      if (doneKey !== lastDoneKey) {
        lastDoneKey = doneKey;
        setCompletedMarks(doneArr);
      }

      if (fuseRef.current) {
        fuseRef.current.style.setProperty("--fuse", clamp01((r - 0.1) / 0.76).toFixed(3));
      }
      if (odoRef.current) {
        odoRef.current.textContent = String(Math.min(tokens.length, Math.floor(d)));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tokens]);

  const activeMark = active.marks[activeNoteIdx] ?? active.marks[0];

  return (
    <Stage
      id="read"
      height="320vh"
      back={
        <div className="read-back">
          <div className="read-glow" />
          <div className="read-beam" />
        </div>
      }
      front={
        <div className="read-front">
          <span className="section-tag is-dark">(02) READ THE CAN</span>

          <div className="read-content">
            <div className="read-header">
              <span className="read-turn-icon" aria-hidden="true">↻</span>
              <span className="read-turn-text">turn it around —</span>
            </div>
            <p className="read-meta">
              BACK OF THE {active.name.toUpperCase()} CAN — {active.style.toUpperCase()} — {active.volumeMl} ML
            </p>

            <p className="read-quote">
              <span className="read-quote-mark" aria-hidden="true">“</span>
              {tokens.map((tok, i) => {
                const isMark = tok.markIdx >= 0;
                const isFirstOfMark = isMark && (i === 0 || tokens[i - 1].markIdx !== tok.markIdx);
                const isLastOfMark =
                  isMark && (i === tokens.length - 1 || tokens[i + 1].markIdx !== tok.markIdx);
                const markDone = isMark && completedMarks.includes(tok.markIdx);

                return (
                  <span key={i}>
                    <span
                      ref={(el) => {
                        wordsRef.current[i] = el;
                      }}
                      className={`read-word ${isMark ? `is-mark mark-${tok.markIdx}` : ""} ${
                        isFirstOfMark ? "is-mark-start" : ""
                      } ${isLastOfMark ? "is-mark-end" : ""}`}
                    >
                      {tok.text}
                      {isLastOfMark ? (
                        <sup className={`read-sup ${markDone ? "is-done" : ""}`}>
                          0{tok.markIdx + 1}
                        </sup>
                      ) : null}
                    </span>{" "}
                  </span>
                );
              })}
            </p>

            <div ref={fuseRef} className="read-fuse">
              <div className="read-fuse-bar" />
              <div className="read-fuse-dot" />
            </div>

            <div className="read-footer">
              <div className="read-odo">
                <span ref={odoRef} className="read-odo-num">0</span>
                <div className="read-odo-meta">
                  <span>/ {tokens.length}</span>
                  <span>WORDS READ</span>
                </div>
              </div>

              <div className="read-note">
                <span className="read-note-badge">0{activeNoteIdx + 1}</span>
                <div>
                  <p className="read-note-title">{activeMark.phrase}</p>
                  <p className="read-note-body">{activeMark.note}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    />
  );
}
