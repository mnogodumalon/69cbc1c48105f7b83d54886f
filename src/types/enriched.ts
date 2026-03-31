import type { AuditProtokoll, EsgDatenmeldungen, ZertifikateNachweise } from './app';

export type EnrichedEsgDatenmeldungen = EsgDatenmeldungen & {
  zulieferer_refName: string;
  kategorie_refName: string;
  regularien_refName: string;
};

export type EnrichedZertifikateNachweise = ZertifikateNachweise & {
  meldung_refName: string;
};

export type EnrichedAuditProtokoll = AuditProtokoll & {
  geprueft_meldung_refName: string;
};
