import WebRoute from "@/WebRoute";
import OfflineScreen from "@/components/OfflineScreen";
import { TipProvider } from "@/components/Tip";

/**
 * App
 *
 * Root application component. Delegates all routing and layout to WebRoute, and shows
 * the "No internet" screen on top whenever the device is offline. TipProvider sets the
 * timing of every tooltip.
 *
 * @returns {JSX.Element} The application router.
 */
const App = () => {
  return (
    <TipProvider>
      <WebRoute />
      <OfflineScreen />
    </TipProvider>
  );
};

export default App;
