import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

import TopBar from "@/layout/TopBar";

/**
 * Analytics
 *
 * "AI tips" page placeholder. TASK-021 will send aggregated category totals to
 * the Anthropic API and show saving tips per category.
 *
 * @returns {JSX.Element} The AI tips placeholder page.
 */
const Analytics = () => (
  <>
    <TopBar title="AI tips" hideAddButton hideThemeButton />
    <div className="flex flex-col items-center gap-3 rounded-[32px] bg-card px-6 py-16 text-center md:max-w-[640px]">
      <span className="flex h-16 w-16 items-center justify-center rounded-[20px] bg-highlight text-link">
        <Sparkles size={30} strokeWidth={1.7} />
      </span>
      <h2 className="text-2xl font-bold">Coming soon</h2>
      <p className="max-w-[360px] text-[15px] text-muted-foreground">
        Tips on where you could spend less, based on your category totals. Only totals will be used, never names or notes.
      </p>
      <Link to="/compare" className="mt-2 text-[15px] font-semibold text-link">
        Compare months meanwhile
      </Link>
    </div>
  </>
);

export default Analytics;
