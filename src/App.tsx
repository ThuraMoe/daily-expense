import WebRoute from "@/WebRoute";
import OfflineScreen from "@/components/OfflineScreen";
import { TipProvider } from "@/components/Tip";
import { ToastProvider } from "@/components/Toast";

/**
 * App
 *
 * Root application component. Delegates all routing and layout to WebRoute, and shows
 * the "No internet" screen on top whenever the device is offline. TipProvider sets the
 * timing of every tooltip; ToastProvider shows short messages such as "… · Undo".
 *
 * @returns {JSX.Element} The application router.
 */
const App = () => {
  return (
    <TipProvider>
      <ToastProvider>
        <WebRoute />
        <OfflineScreen />
      </ToastProvider>
    </TipProvider>
  );
};

export default App;
