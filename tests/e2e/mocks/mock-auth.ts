const W = window as any;
const note = (name: string) => { (W.__fbCalls ??= []).push(`auth.${name}`); };
const user = { uid: "test", displayName: "Thura Test", email: "t@example.com", photoURL: null };
export const getAuth = () => { note("getAuth"); return {}; };
export class GoogleAuthProvider { setCustomParameters() {} }
export const onAuthStateChanged = (_a: any, cb: any) => { note("onAuthStateChanged"); setTimeout(() => cb(W.__loggedOut ? null : user), 10); return () => {}; };
export const signInWithPopup = async () => { note("signInWithPopup"); W.__signedIn = true; return { user }; };
export const signOut = async () => { note("signOut"); W.__signedOut = true; };
export type User = typeof user;
