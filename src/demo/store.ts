/**
 * The demo's own small database, kept in this browser tab only. It answers the same
 * calls the app makes to Firebase (ref, get, onValue, push, set, update, remove and
 * key queries), so every page works the same in the demo, but nothing ever leaves
 * the tab. The data is saved in sessionStorage ("demo:data") after each change, so a
 * reload keeps the visitor's changes until the tab closes or the demo ends.
 * Only src/data/db.ts uses this file.
 */
import { DEMO_PREFIX, DEMO_UID } from "@/demo/mode";
import { buildDemoData } from "@/demo/seed";

/** sessionStorage key for the demo data (with the demo prefix). */
const DATA_KEY = `${DEMO_PREFIX}data`;

/** The whole demo tree. Paths are the same as in the real database. */
type Tree = Record<string, unknown>;

/** A place in the demo tree, optionally with a key range (startAt / endAt / limitToFirst). */
interface DemoRef {
  path: string;
  key: string | null;
  start?: string;
  end?: string;
  limit?: number;
}

/**
 * load
 *
 * The saved demo data of this tab, or fresh sample data on the first call.
 *
 * @returns {Tree} The demo tree.
 */
function load(): Tree {
  try {
    const saved = sessionStorage.getItem(DATA_KEY);
    if (saved) return JSON.parse(saved) as Tree;
  } catch {
    // Unreadable: start again with fresh sample data.
  }
  return { expenses: { users: { [DEMO_UID]: buildDemoData() } } };
}

let tree: Tree | null = null;
/** The demo tree, loaded on first use (so nothing is built outside the demo). */
const db = (): Tree => (tree ??= load());

/** Saves the demo tree in this tab. */
function save(): void {
  try {
    sessionStorage.setItem(DATA_KEY, JSON.stringify(db()));
  } catch {
    // Storage full or blocked: changes still last until the page reloads.
  }
}

const parts = (p: string) => p.split("/").filter(Boolean);
const copy = <T,>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/**
 * allowed
 *
 * The demo only has its own made-up account. Any path outside it (another account, or
 * the list of accounts) reads as empty and cannot be written.
 *
 * @param {string} path - A database path.
 * @returns {boolean} True for paths inside the demo account.
 */
function allowed(path: string): boolean {
  const p = parts(path);
  return p[0] === "expenses" && p[1] === "users" && p[2] === DEMO_UID;
}

function getAt(path: string): unknown {
  let o: unknown = db();
  for (const k of parts(path)) {
    if (o == null || typeof o !== "object") return null;
    o = (o as Tree)[k];
  }
  return o ?? null;
}

/** Removes empty objects, as the real database does. */
function prune(o: unknown): void {
  if (!o || typeof o !== "object") return;
  for (const k of Object.keys(o as Tree)) {
    const v = (o as Tree)[k];
    prune(v);
    if (v && typeof v === "object" && Object.keys(v as Tree).length === 0) delete (o as Tree)[k];
  }
}

function setAt(path: string, value: unknown): void {
  if (!allowed(path)) throw new Error("Demo: writing outside the demo account is not allowed");
  const ks = parts(path);
  let o = db();
  for (const k of ks.slice(0, -1)) {
    if (o[k] == null || typeof o[k] !== "object") o[k] = {};
    o = o[k] as Tree;
  }
  const last = ks[ks.length - 1];
  if (value === null || value === undefined) delete o[last];
  else o[last] = copy(value);
  prune(db());
}

/** A read result with the parts of Firebase's DataSnapshot the app uses. */
class Snap {
  constructor(
    public key: string | null,
    private v: unknown,
  ) {}
  val() {
    return this.v === undefined ? null : copy(this.v);
  }
  exists() {
    return this.v !== null && this.v !== undefined;
  }
  forEach(cb: (s: Snap) => unknown) {
    if (this.v && typeof this.v === "object")
      for (const k of Object.keys(this.v as Tree).sort()) if (cb(new Snap(k, (this.v as Tree)[k])) === true) return true;
    return false;
  }
}

function read(r: DemoRef): Snap {
  let v = allowed(r.path) ? getAt(r.path) : null;
  if (v && typeof v === "object" && (r.start || r.end || r.limit)) {
    const out: Tree = {};
    let count = 0;
    for (const k of Object.keys(v as Tree).sort()) {
      if ((r.start && k < r.start) || (r.end && k > r.end)) continue;
      if (r.limit && count >= r.limit) break;
      out[k] = (v as Tree)[k];
      count++;
    }
    v = Object.keys(out).length ? out : null;
  }
  return new Snap(r.key, v);
}

const listeners: { r: DemoRef; cb: (s: Snap) => void }[] = [];

/** Tells every open listener about a change, then saves. */
function changed(): void {
  save();
  for (const l of [...listeners]) l.cb(read(l.r));
}

/** A short wait, like a real answer, so pages behave as with the real database. */
const later = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

let pushN = 0;

export const getDatabase = () => ({ demo: true });
export const ref = (_db: unknown, path = ""): DemoRef => ({ path, key: parts(path).pop() ?? null });
export const orderByKey = () => ({});
export const startAt = (v: string) => ({ start: v });
export const endAt = (v: string) => ({ end: v });
export const limitToFirst = (n: number) => ({ limit: n });
export const query = (r: DemoRef, ...rules: object[]): DemoRef => Object.assign({}, r, ...rules);

export const get = async (r: DemoRef) => {
  await later();
  return read(r);
};

export const onValue = (r: DemoRef, cb: (s: Snap) => void) => {
  const l = { r, cb };
  let stopped = false;
  setTimeout(() => {
    if (stopped) return;
    listeners.push(l);
    cb(read(r));
  }, 0);
  return () => {
    stopped = true;
    const i = listeners.indexOf(l);
    if (i >= 0) listeners.splice(i, 1);
  };
};

export const push = (r: DemoRef): DemoRef => {
  const key = `-demo${Date.now().toString(36)}${String(pushN++).padStart(4, "0")}`;
  return { path: `${r.path}/${key}`, key };
};

export const set = async (r: DemoRef, value: unknown) => {
  await later();
  setAt(r.path, value);
  changed();
};

export const update = async (r: DemoRef, values: Record<string, unknown>) => {
  await later();
  for (const [k, v] of Object.entries(values)) setAt(`${r.path}/${k}`, v);
  changed();
};

export const remove = async (r: DemoRef) => {
  await later();
  setAt(r.path, null);
  changed();
};
