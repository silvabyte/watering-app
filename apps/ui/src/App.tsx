import { observer } from 'mobx-react-lite';
import { StoreProvider } from '@/stores/StoreProvider';
import { Toaster } from '@/components/ui/sonner';
import { AppShell } from '@/components/layout/AppShell';
import './index.css';

function AppContent() {
  return (
    <>
      <AppShell />
      <Toaster position="bottom-right" />
    </>
  );
}

const ObservedAppContent = observer(AppContent);

export function App() {
  return (
    <StoreProvider>
      <ObservedAppContent />
    </StoreProvider>
  );
}

export default App;
