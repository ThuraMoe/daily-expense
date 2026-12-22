import WebRoute from "@/WebRoute";
import OfflineScreen from "@/components/OfflineScreen";

/**
 * App
 *
 * Root application component. Delegates all routing and layout to WebRoute, and shows
 * the "No internet" screen on top whenever the device is offline.
 *
 * @returns {JSX.Element} The application router.
 */
const App = () => {
  return (
    <>
      <WebRoute />
      <OfflineScreen />
    </>
  );
};

export default App;
