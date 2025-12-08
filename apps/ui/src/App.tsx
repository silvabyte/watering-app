import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Toaster } from "@/components/ui/sonner";
import { getRootStore } from "@/stores";
import "./index.css";

const App = observer(function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getRootStore().init();
    setReady(true);
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <>
      <AppShell />
      <Toaster position="bottom-right" />
    </>
  );
});

export { App };
export default App;
