import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import ZuliefererPage from '@/pages/ZuliefererPage';
import EsgRegularienPage from '@/pages/EsgRegularienPage';
import EsgKategorienPage from '@/pages/EsgKategorienPage';
import EsgDatenmeldungenPage from '@/pages/EsgDatenmeldungenPage';
import ZertifikateNachweisePage from '@/pages/ZertifikateNachweisePage';
import AuditProtokollPage from '@/pages/AuditProtokollPage';
import EsgDatenMeldenPage from '@/pages/intents/EsgDatenMeldenPage';
import AuditDurchfuehrenPage from '@/pages/intents/AuditDurchfuehrenPage';

export default function App() {
  return (
    <HashRouter>
      <ActionsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<DashboardOverview />} />
            <Route path="zulieferer" element={<ZuliefererPage />} />
            <Route path="esg-regularien" element={<EsgRegularienPage />} />
            <Route path="esg-kategorien" element={<EsgKategorienPage />} />
            <Route path="esg-datenmeldungen" element={<EsgDatenmeldungenPage />} />
            <Route path="zertifikate-&-nachweise" element={<ZertifikateNachweisePage />} />
            <Route path="audit-protokoll" element={<AuditProtokollPage />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="intents/esg-daten-melden" element={<EsgDatenMeldenPage />} />
            <Route path="intents/audit-durchfuehren" element={<AuditDurchfuehrenPage />} />
          </Route>
        </Routes>
      </ActionsProvider>
    </HashRouter>
  );
}
