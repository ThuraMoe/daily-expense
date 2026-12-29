// In-memory fake of firebase/database for local testing.
type Listener = { path: string; q: any; cb: (s: any) => void };
const W = window as any;
/**
 * The seeded look: Color · Blue with seasonal themes off, so the other test scripts keep
 * testing the normal look even though the fixed date (22 Dec) is in the Christmas window.
 * theme.cjs turns seasonal on or picks Christmas itself.
 */
const SEED_APPEARANCE = { theme: "color", color: "blue", seasonal: false, animations: true };

function seed() {
  const de: any = {};
  let n = 0;
  const id = () => `-N${String(1000000 + n++).padStart(9, "0")}`;
  const cats = ["Groceries","Dining Out","Snacks","Drink","Transport","Entertainment","Bill","Personal Care","Healthcare","Family","Friends","Trip","Others"];
  const today = new Date();
  for (let back = 75; back >= 0; back--) {
    if (back % 7 === 3) continue; // leave some missing days
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    const day: any = {};
    const count = 1 + ((back * 7) % 4);
    for (let i = 0; i < count; i++) {
      const cat = cats[(back * 3 + i * 5) % cats.length];
      const cur = (back + i) % 9 === 0 ? "៛" : (back + i) % 11 === 0 ? "Ks" : "$";
      const amt = cur === "$" ? Math.round(((back * 13 + i * 7) % 40 + 2.5) * 100) / 100 : cur === "៛" ? 4000 + (back % 5) * 1000 : 3000 + (i % 3) * 2000;
      const rec: any = { name: cat === "Drink" ? "Coffee" : cat, amount: amt, currency: cur, category: cat, date: key, note: "" };
      if (!((back + i) % 13 === 0)) rec.active = (back + i) % 17 !== 0;
      day[id()] = rec;
    }
    de[key] = day;
  }
  const inc: any = {};
  // Titles that repeat inside a category, with different case and spaces (Home "Top titles").
  // In November (20, 18, 16, 13 Nov), so December's totals stay as the other scripts expect.
  const extra: [number, string, string, number, string?][] = [
    [32, "Dining Out", "Lunch near office", 6.5, "with team"],
    [34, "Dining Out", "lunch near office ", 6],
    [36, "Dining Out", "Lunch  Near Office", 6.5],
    [39, "Dining Out", "Lunch near office", 5.5, "2nd lunch"],
    [39, "Dining Out", "Noodle shop", 7.5],
  ];
  let t = 0;
  for (const [back, cat, name, amount, note] of extra) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    if (!de[key]) continue;
    de[key][`-T${String(1000000 + t++).padStart(9, "0")}`] = { name, amount, currency: "$", category: cat, date: key, note: note ?? "", active: true };
  }
  for (let b = 0; b < 3; b++) {
    const d = new Date(today.getFullYear(), today.getMonth() - b, 1);
    const m = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
    inc[m] = { [id()]: { amount: 1800 - b * 100, currency: "$", source: "Salary", date: `${m}-01`, note: "" },
               [id()]: { amount: 120000, currency: "Ks", source: "Freelance", date: `${m}-05`, note: "" } };
  }
  return { expenses: { users: { test: { "daily-expenses": de, income: inc, preferences: { maskAmounts: false, appearance: SEED_APPEARANCE } } } } };
}
const DB: any = W.__emptyDb ? { expenses: { users: { test: {} } } } : seed();
W.__DB = DB;
// Same device as last time: the saved look is in the browser too, so the app starts in it
// (Color · Blue) instead of the Christmas default before the fake Firebase answers.
// theme.cjs sets window.__freshDevice to start with nothing saved.
if (!W.__emptyDb && !W.__freshDevice && !localStorage.getItem("appearance")) {
  localStorage.setItem("appearance", JSON.stringify(SEED_APPEARANCE));
}
const listeners: Listener[] = [];
let pushN = 0;
const parts = (p: string) => p.split("/").filter(Boolean);
function getAt(p: string) { let o = DB; for (const k of parts(p)) { if (o == null) return null; o = o[k]; } return o ?? null; }
function setAt(p: string, v: any) {
  const ks = parts(p); let o = DB;
  for (const k of ks.slice(0, -1)) { if (o[k] == null || typeof o[k] !== "object") o[k] = {}; o = o[k]; }
  const last = ks[ks.length - 1];
  if (v === null || v === undefined) delete o[last]; else o[last] = JSON.parse(JSON.stringify(v));
  prune(DB);
}
function prune(o: any) { if (o && typeof o === "object") for (const k of Object.keys(o)) { prune(o[k]); if (o[k] && typeof o[k] === "object" && Object.keys(o[k]).length === 0) delete o[k]; } }
class Snap {
  constructor(public key: string | null, private v: any) {}
  val() { return this.v === undefined ? null : JSON.parse(JSON.stringify(this.v)); }
  exists() { return this.v !== null && this.v !== undefined; }
  forEach(cb: (s: Snap) => any) { if (this.v && typeof this.v === "object") for (const k of Object.keys(this.v).sort()) { if (cb(new Snap(k, this.v[k])) === true) break; } return false; }
}
function read(q: any) {
  let v = getAt(q.path);
  if (v && typeof v === "object" && (q.start || q.end)) {
    const out: any = {};
    for (const k of Object.keys(v).sort()) if ((!q.start || k >= q.start) && (!q.end || k <= q.end)) out[k] = v[k];
    v = Object.keys(out).length ? out : null;
  }
  return new Snap(parts(q.path).pop() ?? null, v);
}
function notify() { for (const l of [...listeners]) l.cb(read(l.q)); }
const delay = () => new Promise((r) => setTimeout(r, W.__delay ?? 120));
// Every call is noted in window.__fbCalls, so demo.cjs can check the demo never uses Firebase.
const note = (name: string) => { (W.__fbCalls ??= []).push(`db.${name}`); };
export const getDatabase = () => { note("getDatabase"); return ({}); };
export const ref = (_db: any, path = "") => { note("ref"); return ({ path, key: parts(path).pop() ?? null }); };
export const orderByKey = () => { note("orderByKey"); return ({}); };
export const limitToFirst = (n: number) => { note("limitToFirst"); return ({ limit: n }); };
export const startAt = (v: string) => { note("startAt"); return ({ start: v }); };
export const endAt = (v: string) => { note("endAt"); return ({ end: v }); };
export const query = (r: any, ...c: any[]) => { note("query"); return Object.assign({}, r, ...c); };
export const get = async (q: any) => { note("get"); await delay(); if (W.__fail) throw new Error("boom"); return read(q); };
export const onValue = (q: any, cb: any, err?: any) => { note("onValue");
  const l = { path: q.path, q, cb };
  setTimeout(() => { if (W.__fail) { err?.(new Error("boom")); return; } listeners.push(l); cb(read(q)); }, W.__delay ?? 120);
  return () => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); };
};
export const push = (r: any) => { note("push"); const key = `-Z${String(Date.now())}${String(pushN++).padStart(4, "0")}`; return { path: `${r.path}/${key}`, key }; };
export const set = async (r: any, v: any) => { note("set"); await delay(); setAt(r.path, v); notify(); };
export const update = async (r: any, v: any) => { note("update"); await delay(); for (const [k, val] of Object.entries(v)) setAt(`${r.path}/${k}`, val); notify(); };
export const remove = async (r: any) => { note("remove"); await delay(); setAt(r.path, null); notify(); };
export const child = (r: any, p: string) => { note("child"); return ({ path: `${r.path}/${p}`, key: p }); };
export type DataSnapshot = Snap;
