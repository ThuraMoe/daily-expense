import WebRoute from "@/WebRoute";
import OfflineScreen from "@/components/OfflineScreen";
import { TipProvider } from "@/components/Tip";
import { ToastProvider } from "@/components/Toast";
import CurrencySetup from "@/components/CurrencySetup";
import { ChristmasDefs } from "@/components/theme/Christmas";
import { useAuth } from "@/context/AuthContext";
import { useCurrencies } from "@/context/CurrencyContext";

/**
 * App
 *
 * Root application component. Delegates all routing and layout to WebRoute, and shows
 * the "No internet" screen on top whenever the device is offline. TipProvider sets the
 * timing of every tooltip; ToastProvider shows short messages such as "… · Undo".
 * While a signed-in user's currencies are being read, nothing is shown (so no page
 * flashes with the wrong currencies); a new user is first asked which currencies
 * they use (CurrencySetup). ChristmasDefs holds the shared artwork gradients while the
 * Christmas theme is shown.
 *
 * @returns {JSX.Element} The application router.
 */
const App = () => {
  const { currentUser } = useAuth();
  const { ready } = useCurrencies();
  if (currentUser && !ready) return <div className="min-h-dvh bg-page" aria-busy="true" />;
  return (
    <TipProvider>
      <ToastProvider>
        <ChristmasDefs />
        <CurrencySetup />
        <WebRoute />
        <OfflineScreen />
      </ToastProvider>
    </TipProvider>
  );
};

export default App;
