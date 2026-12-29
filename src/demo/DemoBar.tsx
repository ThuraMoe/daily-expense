import { useAuth } from "@/context/AuthContext";
import { leaveDemo } from "@/demo/mode";

/**
 * DemoBar
 *
 * A slim bar at the top of every page while the demo is on: a "Demo" badge, a short
 * line that the data is sample data and nothing is saved, and a "Sign in" button that
 * ends the demo (drops its data) and opens the login page. Shows nothing outside the demo.
 *
 * @returns {JSX.Element | null} The bar, or nothing.
 */
const DemoBar = () => {
  const { isDemo } = useAuth();
  if (!isDemo) return null;
  return (
    <div
      role="status"
      data-demo-bar
      className="relative z-[2] flex items-center gap-2.5 rounded-[20px] bg-card px-3 py-2 shadow-[0_2px_10px_rgba(0,0,0,0.06)]"
    >
      <span className="flex-none rounded-full bg-selected px-2.5 py-1 text-xs font-bold text-selected-foreground">Demo</span>
      <span className="min-w-0 flex-1 text-[13px] leading-snug text-muted-foreground">
        Sample data. Nothing you do here is saved.
      </span>
      <button
        type="button"
        onClick={leaveDemo}
        data-glossy
        className="h-9 flex-none rounded-[14px] bg-blue px-4 text-sm font-bold text-white"
      >
        Sign in
      </button>
    </div>
  );
};

export default DemoBar;
