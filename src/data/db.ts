/**
 * The one door to the database. Every page and context imports these functions from
 * here, never from "firebase/database" (scripts/check-demo-safety.mjs fails the lint
 * if one does).
 *
 * - Signed in: the real Firebase Realtime Database functions, unchanged.
 * - Demo: the demo's own small database in this tab (src/demo/store.ts). The real
 *   database is never used: each real function also checks the demo switch and throws
 *   if it is on, so even a mistake elsewhere cannot reach real data from the demo.
 */
import * as fb from "firebase/database";

import { IS_DEMO, demoFlagOn } from "@/demo/mode";
import * as demo from "@/demo/store";

/**
 * guard
 *
 * Wraps a real Firebase function so it throws while the demo is on.
 *
 * @param {string} name - The function's name, for the error.
 * @param {F} fn - The real function.
 * @returns {F} The same function, refusing to run in the demo.
 */
function guard<F>(name: string, fn: F): F {
  const run = fn as unknown as (...args: unknown[]) => unknown;
  return ((...args: unknown[]) => {
    if (IS_DEMO || demoFlagOn()) throw new Error(`Demo mode: the real database is blocked (${name})`);
    return run(...args);
  }) as unknown as F;
}

/**
 * pick
 *
 * The demo version in demo mode, otherwise the guarded real one. The demo versions
 * return look-alike objects with the parts of Firebase's types the app uses.
 *
 * @param {string} name - The function's name.
 * @param {F} real - The real Firebase function.
 * @param {unknown} fake - The demo function.
 * @returns {F} The function to use.
 */
function pick<F>(name: string, real: F, fake: unknown): F {
  return IS_DEMO ? (fake as F) : guard(name, real);
}

export const getDatabase = pick("getDatabase", fb.getDatabase, demo.getDatabase);
export const ref = pick("ref", fb.ref, demo.ref);
export const get = pick("get", fb.get, demo.get);
export const onValue = pick("onValue", fb.onValue, demo.onValue);
export const push = pick("push", fb.push, demo.push);
export const set = pick("set", fb.set, demo.set);
export const update = pick("update", fb.update, demo.update);
export const remove = pick("remove", fb.remove, demo.remove);
export const query = pick("query", fb.query, demo.query);
export const orderByKey = pick("orderByKey", fb.orderByKey, demo.orderByKey);
export const startAt = pick("startAt", fb.startAt, demo.startAt);
export const endAt = pick("endAt", fb.endAt, demo.endAt);
export const limitToFirst = pick("limitToFirst", fb.limitToFirst, demo.limitToFirst);
