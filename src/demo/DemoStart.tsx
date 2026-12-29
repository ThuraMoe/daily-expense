import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { startDemo } from "@/demo/mode";

/**
 * DemoStart
 *
 * The /demo link: starts the demo at once (fresh sample data) and opens Home.
 * Only reached when nobody is signed in on this browser (PublicRoute sends a
 * signed-in person to their own Home instead). If the browser blocks tab storage,
 * the demo cannot start and a short message says so.
 *
 * @returns {JSX.Element} An empty page while the demo starts, or the message.
 */
const DemoStart = () => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!startDemo()) setFailed(true);
  }, []);

  if (!failed) return <div className="min-h-dvh bg-page" aria-busy="true" />;
  return (
    <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-page px-6 text-center">
      <p className="text-lg font-bold text-foreground">The demo could not start</p>
      <p className="text-[15px] text-muted-foreground">This browser blocks the storage the demo needs.</p>
      <Link to="/login" className="font-semibold text-link">
        Back to sign in
      </Link>
    </div>
  );
};

export default DemoStart;
