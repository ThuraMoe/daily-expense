const W = window as any;
const user = { uid: "test", displayName: "Thura Test", email: "t@example.com", photoURL: null };
export const getAuth = () => ({});
export class GoogleAuthProvider { setCustomParameters() {} }
export const onAuthStateChanged = (_a: any, cb: any) => { setTimeout(() => cb(W.__loggedOut ? null : user), 10); return () => {}; };
export const signInWithPopup = async () => { W.__signedIn = true; return { user }; };
export const signOut = async () => { W.__signedOut = true; };
export type User = typeof user;
