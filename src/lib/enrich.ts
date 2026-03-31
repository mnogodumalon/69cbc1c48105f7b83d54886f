import type { EnrichedAuditProtokoll, EnrichedEsgDatenmeldungen, EnrichedZertifikateNachweise } from '@/types/enriched';
import type { AuditProtokoll, EsgDatenmeldungen, EsgKategorien, EsgRegularien, ZertifikateNachweise, Zulieferer } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface EsgDatenmeldungenMaps {
  zuliefererMap: Map<string, Zulieferer>;
  esgKategorienMap: Map<string, EsgKategorien>;
  esgRegularienMap: Map<string, EsgRegularien>;
}

export function enrichEsgDatenmeldungen(
  esgDatenmeldungen: EsgDatenmeldungen[],
  maps: EsgDatenmeldungenMaps
): EnrichedEsgDatenmeldungen[] {
  return esgDatenmeldungen.map(r => ({
    ...r,
    zulieferer_refName: resolveDisplay(r.fields.zulieferer_ref, maps.zuliefererMap, 'unternehmen_name'),
    kategorie_refName: resolveDisplay(r.fields.kategorie_ref, maps.esgKategorienMap, 'masseinheit'),
    regularien_refName: resolveDisplay(r.fields.regularien_ref, maps.esgRegularienMap, 'regulierung_name'),
  }));
}

interface ZertifikateNachweiseMaps {
  esgDatenmeldungenMap: Map<string, EsgDatenmeldungen>;
}

export function enrichZertifikateNachweise(
  zertifikateNachweise: ZertifikateNachweise[],
  maps: ZertifikateNachweiseMaps
): EnrichedZertifikateNachweise[] {
  return zertifikateNachweise.map(r => ({
    ...r,
    meldung_refName: resolveDisplay(r.fields.meldung_ref, maps.esgDatenmeldungenMap, 'meldung_titel'),
  }));
}

interface AuditProtokollMaps {
  esgDatenmeldungenMap: Map<string, EsgDatenmeldungen>;
}

export function enrichAuditProtokoll(
  auditProtokoll: AuditProtokoll[],
  maps: AuditProtokollMaps
): EnrichedAuditProtokoll[] {
  return auditProtokoll.map(r => ({
    ...r,
    geprueft_meldung_refName: resolveDisplay(r.fields.geprueft_meldung_ref, maps.esgDatenmeldungenMap, 'meldung_titel'),
  }));
}
