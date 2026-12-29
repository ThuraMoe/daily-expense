/*
 * Demo safety check (part of `npm run lint`; also `npm run check:demo`).
 *
 * The demo must never reach Firebase or a signed-in person's saved data. That holds
 * only while every database call goes through src/data/db.ts, sign-in goes through
 * getAppAuth() in src/firebaseConfig.ts, and browser storage goes through appStorage
 * in src/demo/mode.ts. This script fails if any file in src/ goes around them.
 *
 * Run: node scripts/check-demo-safety.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");

/** Every .ts / .tsx / .js / .jsx file under a folder. */
function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return files(full);
    return /\.(tsx?|jsx?)$/.test(name) ? [full] : [];
  });
}

/** Import lines (a whole `import … from "x"` statement, also over several lines) and the module named. */
function imports(text) {
  const out = [];
  const re = /import\s+(type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g;
  let m;
  while ((m = re.exec(text))) out.push({ typeOnly: Boolean(m[1]), what: m[2], from: m[3] });
  // import("x") calls
  for (const d of text.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)) out.push({ typeOnly: false, what: "", from: d[1] });
  return out;
}

const rel = (f) => path.relative(root, f).split(path.sep).join("/");

/** Only these files may import Firebase modules (other than `import type`). */
const ALLOWED = {
  "firebase/database": ["src/data/db.ts"],
  "firebase/app": ["src/firebaseConfig.ts"],
  "firebase/analytics": ["src/firebaseConfig.ts"],
  "firebase/auth": ["src/firebaseConfig.ts", "src/context/AuthContext.tsx", "src/pages/Login.tsx", "src/pages/Settings.tsx"],
};
/** Firebase parts the app does not use: nothing may import them without updating this check. */
const BLOCKED = ["firebase/firestore", "firebase/storage", "firebase/functions", "firebase/compat"];
/** Only this file may touch localStorage (everything else uses appStorage). */
const STORAGE_FILES = ["src/demo/mode.ts"];

const problems = [];
for (const file of files(src)) {
  const name = rel(file);
  const text = readFileSync(file, "utf8");
  for (const imp of imports(text)) {
    if (BLOCKED.some((b) => imp.from === b || imp.from.startsWith(b + "/")))
      problems.push(`${name}: imports ${imp.from}, which the demo safety check does not allow`);
    if (imp.from === "firebase" || (imp.from.startsWith("firebase/") && !ALLOWED[imp.from] && !imp.typeOnly))
      problems.push(`${name}: imports ${imp.from}; use src/data/db.ts or src/firebaseConfig.ts`);
    const allowed = ALLOWED[imp.from];
    if (allowed && !imp.typeOnly && !allowed.includes(name)) {
      // `import { type X }` with only types is fine too.
      const onlyTypes = /^\{[\s\S]*\}$/.test(imp.what.trim()) &&
        imp.what.replace(/[{}]/g, "").split(",").map((s) => s.trim()).filter(Boolean).every((s) => s.startsWith("type "));
      if (!onlyTypes) problems.push(`${name}: imports ${imp.from} directly; go through ${allowed[0]}`);
    }
  }
  // Signed-in Auth only through getAppAuth() (it refuses in the demo).
  if (/\bgetAuth\s*\(/.test(text) && name !== "src/firebaseConfig.ts")
    problems.push(`${name}: calls getAuth(); use getAppAuth() from src/firebaseConfig.ts`);
  // Strip comments before looking for localStorage, so notes about it are fine.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  if (/\blocalStorage\b/.test(code) && !STORAGE_FILES.includes(name))
    problems.push(`${name}: uses localStorage; use appStorage from src/demo/mode.ts`);
}

if (problems.length) {
  console.error("Demo safety check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log("Demo safety check passed.");
