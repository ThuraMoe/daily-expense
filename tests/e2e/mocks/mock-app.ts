// initializeApp only holds the settings (no account, no data), so it is noted apart.
export const initializeApp = () => { ((window as any).__fbAppInit = true); return {}; };
