import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Zulieferer, EsgRegularien, EsgKategorien, EsgDatenmeldungen, ZertifikateNachweise, AuditProtokoll } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [zulieferer, setZulieferer] = useState<Zulieferer[]>([]);
  const [esgRegularien, setEsgRegularien] = useState<EsgRegularien[]>([]);
  const [esgKategorien, setEsgKategorien] = useState<EsgKategorien[]>([]);
  const [esgDatenmeldungen, setEsgDatenmeldungen] = useState<EsgDatenmeldungen[]>([]);
  const [zertifikateNachweise, setZertifikateNachweise] = useState<ZertifikateNachweise[]>([]);
  const [auditProtokoll, setAuditProtokoll] = useState<AuditProtokoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [zuliefererData, esgRegularienData, esgKategorienData, esgDatenmeldungenData, zertifikateNachweiseData, auditProtokollData] = await Promise.all([
        LivingAppsService.getZulieferer(),
        LivingAppsService.getEsgRegularien(),
        LivingAppsService.getEsgKategorien(),
        LivingAppsService.getEsgDatenmeldungen(),
        LivingAppsService.getZertifikateNachweise(),
        LivingAppsService.getAuditProtokoll(),
      ]);
      setZulieferer(zuliefererData);
      setEsgRegularien(esgRegularienData);
      setEsgKategorien(esgKategorienData);
      setEsgDatenmeldungen(esgDatenmeldungenData);
      setZertifikateNachweise(zertifikateNachweiseData);
      setAuditProtokoll(auditProtokollData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [zuliefererData, esgRegularienData, esgKategorienData, esgDatenmeldungenData, zertifikateNachweiseData, auditProtokollData] = await Promise.all([
          LivingAppsService.getZulieferer(),
          LivingAppsService.getEsgRegularien(),
          LivingAppsService.getEsgKategorien(),
          LivingAppsService.getEsgDatenmeldungen(),
          LivingAppsService.getZertifikateNachweise(),
          LivingAppsService.getAuditProtokoll(),
        ]);
        setZulieferer(zuliefererData);
        setEsgRegularien(esgRegularienData);
        setEsgKategorien(esgKategorienData);
        setEsgDatenmeldungen(esgDatenmeldungenData);
        setZertifikateNachweise(zertifikateNachweiseData);
        setAuditProtokoll(auditProtokollData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  const zuliefererMap = useMemo(() => {
    const m = new Map<string, Zulieferer>();
    zulieferer.forEach(r => m.set(r.record_id, r));
    return m;
  }, [zulieferer]);

  const esgRegularienMap = useMemo(() => {
    const m = new Map<string, EsgRegularien>();
    esgRegularien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [esgRegularien]);

  const esgKategorienMap = useMemo(() => {
    const m = new Map<string, EsgKategorien>();
    esgKategorien.forEach(r => m.set(r.record_id, r));
    return m;
  }, [esgKategorien]);

  const esgDatenmeldungenMap = useMemo(() => {
    const m = new Map<string, EsgDatenmeldungen>();
    esgDatenmeldungen.forEach(r => m.set(r.record_id, r));
    return m;
  }, [esgDatenmeldungen]);

  return { zulieferer, setZulieferer, esgRegularien, setEsgRegularien, esgKategorien, setEsgKategorien, esgDatenmeldungen, setEsgDatenmeldungen, zertifikateNachweise, setZertifikateNachweise, auditProtokoll, setAuditProtokoll, loading, error, fetchAll, zuliefererMap, esgRegularienMap, esgKategorienMap, esgDatenmeldungenMap };
}