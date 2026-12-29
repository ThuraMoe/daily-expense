import { useState } from "react";
import { Eye } from "lucide-react";
import { signInWithPopup, GoogleAuthProvider } from "firebase/auth";

import { getAppAuth } from "@/firebaseConfig";
import { startDemo } from "@/demo/mode";
import appIcon from "@/assets/app-icon.svg";
import { FreeFlakes, GoldBorder, LoginGround, PanelScene, SantaHat, SnowCap } from "@/components/theme/Christmas";
import { ForestScene } from "@/components/theme/Forest";
import { NewYearScene } from "@/components/theme/NewYear";

/**
 * friendlyError
 *
 * Turns a Firebase sign-in error into a short message for the user.
 *
 * @param {unknown} err - The error thrown by signInWithPopup.
 * @returns {string | null} A message, or null when the user just closed the popup.
 */
function friendlyError(err: unknown): string | null {
  const code = (err as { code?: string })?.code ?? "";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return null;
  if (code === "auth/popup-blocked") return "The sign-in window was blocked. Allow pop-ups for this site and try again.";
  if (code === "auth/network-request-failed") return "No internet connection. Check it and try again.";
  return "Sign-in failed. Please try again.";
}

/**
 * Login
 *
 * Sign-in page: a stack of sample money cards, the headline, a
 * "Continue with Google" button (Firebase popup) and "Try the demo" (the app with
 * sample data, no account; see src/demo/mode.ts), also as a "Try demo" pill at the
 * top right so it shows without scrolling on every screen. Redirect to / after
 * sign-in is handled by PublicRoute in WebRoute.tsx.
 *
 * @returns {JSX.Element} The login page.
 */
const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * handleGoogleSignIn
   *
   * Opens the Google sign-in popup and shows a short message if it fails.
   *
   * @returns {Promise<void>}
   */
  const tryDemo = () => {
    if (!startDemo()) setError("This browser blocks the storage the demo needs.");
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signInWithPopup(getAppAuth(), new GoogleAuthProvider());
    } catch (err: unknown) {
      console.error("Sign-in failed:", err);
      setError(friendlyError(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div data-fo-login className="min-h-dvh bg-panel md:flex md:items-center md:justify-center md:bg-page md:p-6">
      <div
        data-xm-login
        data-ny-host
        className="xm-host flex min-h-dvh flex-col gap-[22px] px-[22px] pb-[max(30px,env(safe-area-inset-bottom))] pt-7 text-foreground md:min-h-0 md:w-full md:max-w-[460px] md:rounded-[40px] md:p-10"
        style={{
          background:
            "radial-gradient(circle at 100% 0%, var(--login-glow-a) 0%, transparent 45%), radial-gradient(circle at 0% 100%, var(--login-glow-b) 0%, transparent 40%), var(--panel)",
        }}
      >
        <PanelScene />
        <NewYearScene variant="login" />
        <ForestScene variant="login" />
        <FreeFlakes count={18} seed={3} />
        <div className="flex items-center justify-between gap-3">
          <span className="xm-host h-12 w-12 flex-none">
            <img src={appIcon} alt="Daily Expense" width={48} height={48} className="h-12 w-12" />
            <SantaHat />
          </span>
          {/* Seen at once on every screen, even short phones where the buttons at the bottom need a scroll. */}
          <button
            type="button"
            onClick={tryDemo}
            data-glossy
            className="relative z-[2] flex h-11 items-center gap-2 rounded-full bg-selected px-4 text-[15px] font-bold text-selected-foreground shadow-[0_4px_14px_rgba(0,0,0,0.18)]"
          >
            <Eye size={18} strokeWidth={2.2} aria-hidden="true" />
            Try demo
          </button>
        </div>

        {/* Sample card stack (illustration only) */}
        <div className="relative mt-6 h-[230px]" aria-hidden="true">
          <div className="absolute left-[70px] top-[26px] h-[170px] w-[250px] rotate-[8deg] rounded-[28px] bg-money-behind-2" />
          <div className="absolute left-10 top-3.5 h-[170px] w-[250px] rotate-[3deg] rounded-[28px] bg-money-behind-1" />
          <div className="absolute left-2.5 top-0 flex h-[176px] w-[270px] flex-col justify-between rounded-[28px] bg-money px-[22px] py-5 text-white shadow-money">
            <GoldBorder inset={6} radius={22} />
            <SnowCap seed={11} />
            <span className="text-sm font-semibold">Today</span>
            <span className="text-[38px] font-bold">$8.00</span>
            <span className="text-sm">4 things logged</span>
          </div>
        </div>

        {/* Same 22px gap as the page column. */}
        <div data-fo-login-text className="flex flex-col gap-[22px]">
          <h1 className="text-[40px] font-bold leading-[1.05] tracking-[-1px] text-title">Know where every dollar goes.</h1>
          <p className="text-[17px] leading-normal text-muted-foreground">
            Log a day of spending in seconds, in $, ៛ or Ks.
          </p>
        </div>

        <div className="xm-host min-h-6 flex-1">
          <LoginGround />
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 text-sm font-medium text-warn">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          data-glossy
          className="xm-host flex h-[60px] items-center justify-center gap-3 rounded-[22px] bg-selected text-[17px] font-bold text-selected-foreground disabled:opacity-60"
        >
          <SnowCap side="left" seed={9} />
          <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-white">
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
          </span>
          {isLoading ? "Signing in…" : "Continue with Google"}
        </button>

        {/* Try the app without signing in: sample data in this tab only (src/demo). */}
        <button
          type="button"
          onClick={tryDemo}
          data-frost
          className="relative z-[2] -mt-2 flex h-[60px] items-center justify-center gap-3 rounded-[22px] border-2 border-selected bg-card text-left text-foreground shadow-[0_4px_14px_rgba(0,0,0,0.10)]"
        >
          <Eye size={22} strokeWidth={2} aria-hidden="true" className="flex-none" />
          <span className="flex flex-col">
            <span className="text-[17px] font-bold leading-tight">Try the demo</span>
            <span className="text-xs font-medium text-muted-foreground">No account needed · nothing is saved</span>
          </span>
        </button>
      </div>
    </div>
  );
};

export default Login;
