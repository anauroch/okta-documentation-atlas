import { useMemo, useState } from "react";
import { DEV_RELEASES } from "@/data/devReleases";
import type { Release } from "@/data/types";
import { copyText, isNew, nowDate, relText, shortDate, splitStatus, weekOf, WINDOW_CHOICES } from "@/lib/releases";

interface Props {
  winDays: number;
  setWinDays: (n: number) => void;
  read: Set<string>;
  setRead: (s: Set<string>) => void;
  onShow: (id: string) => void;
}

const LINES = [...new Set(DEV_RELEASES.map((r) => r.line ?? ""))];
const sinceLabel = (days: number) => {
  const d = nowDate(); d.setDate(d.getDate() - days);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function summarise(rs: Release[], days: number): string {
  return [`Okta API changes since ${sinceLabel(days)}`, "", ...rs.map((r) => {
    const wk = weekOf(r.ver);
    return `- **${r.line} API ${r.ver}${wk ? ` (week ${wk})` : ""}, ${shortDate(r)}**\n${r.items.map((i) => `  - ${i}`).join("\n")}\n  ${r.url}`;
  })].join("\n");
}

/** What changed on developer.okta.com in the last 7, 14, 30 or 90 days. The same window drives the glow on the map. */
export default function DevChangelog({ winDays, setWinDays, read, setRead, onShow }: Props) {
  const [line, setLine] = useState("");
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");

  const pool = useMemo(() => DEV_RELEASES.filter((r) => !line || r.line === line), [line]);
  const list = pool.filter((r) => isNew(r, winDays));
  const unread = list.filter((r) => !read.has(r.id)).length;

  const toggle = (id: string) => { const s = new Set(read); if (s.has(id)) s.delete(id); else s.add(id); setRead(s); };
  const markAll = () => setRead(new Set([...read, ...list.map((r) => r.id)]));
  const copy = async () => {
    setCopied((await copyText(summarise(list, winDays))) ? "ok" : "fail");
    setTimeout(() => setCopied(""), 2500);
  };

  return (
    <div className="card">
      <div className="radar-head">
        <span className="eyebrow">API changelog</span>
        {unread > 0 && <span className="badge">{unread} new</span>}
        <span className="flex-1" />
        <button className="btn" onClick={markAll} disabled={!unread}>Mark all read</button>
      </div>
      <h2 className="mt-1.5">What changed for developers</h2>
      <div className="radar-tools">
        <span className="eyebrow" id="cl-win">Last</span>
        <div className="seg cl-win" role="group" aria-labelledby="cl-win">
          {WINDOW_CHOICES.map((d) => (
            <button key={d} aria-pressed={winDays === d} onClick={() => setWinDays(d)}>
              {d} days <span className="n">{pool.filter((r) => isNew(r, d)).length}</span>
            </button>
          ))}
        </div>
        <label htmlFor="cl-line" className="eyebrow">Product</label>
        <select id="cl-line" value={line} onChange={(e) => setLine(e.target.value)}>
          <option value="">All</option>
          {LINES.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
      <div className="list-tools">
        <span className="eyebrow">Since {sinceLabel(winDays)}: {plural(list.length, "release", "releases")}</span>
        <button className="btn" onClick={copy} disabled={!list.length} aria-live="polite">
          {copied === "ok" ? "Copied" : copied === "fail" ? "Copy failed: select and copy manually" : "Copy summary"}
        </button>
      </div>
      <ul className="rlist">
        {list.length === 0 && <li className="empty">No API changes since {sinceLabel(winDays)}. Try a longer period.</li>}
        {list.map((r) => {
          const wk = weekOf(r.ver), rd = read.has(r.id);
          return (
            <li key={r.id} id={`rel-${r.id}`} className={"rel-item" + (rd ? " read" : " is-new")}>
              <div className="row">
                <span className="prod">{r.line}</span>
                <span className="when">{relText(r)}</span>
              </div>
              <div className="ver">{r.ver}{wk && <span className="wk" title="Okta versions are year.week since October 2026">week {wk}</span>}</div>
              <ul>
                {r.items.map((i) => {
                  const { text, status } = splitStatus(i);
                  return <li key={i}>{text}{status && <span className="pill st">{status}</span>}</li>;
                })}
              </ul>
              <div className="acts">
                <a href={r.url} target="_blank" rel="noopener noreferrer">Read notes ↗</a>
                <button onClick={() => onShow(r.id)}>Show on map</button>
                <button onClick={() => toggle(r.id)}>{rd ? "Mark unread" : "Mark read"}</button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="cl-foot">Dates are when Okta expected the change in Preview orgs, as printed on developer.okta.com. Entries that show only a month have no date there. Snapshot, not a live feed.</p>
    </div>
  );
}
