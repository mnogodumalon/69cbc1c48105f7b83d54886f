import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Zulieferer, EsgRegularien, EsgKategorien, EsgDatenmeldungen, ZertifikateNachweise, AuditProtokoll } from '@/types/app';
import { LivingAppsService, extractRecordId, cleanFieldsForApi } from '@/services/livingAppsService';
import { ZuliefererDialog } from '@/components/dialogs/ZuliefererDialog';
import { ZuliefererViewDialog } from '@/components/dialogs/ZuliefererViewDialog';
import { EsgRegularienDialog } from '@/components/dialogs/EsgRegularienDialog';
import { EsgRegularienViewDialog } from '@/components/dialogs/EsgRegularienViewDialog';
import { EsgKategorienDialog } from '@/components/dialogs/EsgKategorienDialog';
import { EsgKategorienViewDialog } from '@/components/dialogs/EsgKategorienViewDialog';
import { EsgDatenmeldungenDialog } from '@/components/dialogs/EsgDatenmeldungenDialog';
import { EsgDatenmeldungenViewDialog } from '@/components/dialogs/EsgDatenmeldungenViewDialog';
import { ZertifikateNachweiseDialog } from '@/components/dialogs/ZertifikateNachweiseDialog';
import { ZertifikateNachweiseViewDialog } from '@/components/dialogs/ZertifikateNachweiseViewDialog';
import { AuditProtokollDialog } from '@/components/dialogs/AuditProtokollDialog';
import { AuditProtokollViewDialog } from '@/components/dialogs/AuditProtokollViewDialog';
import { BulkEditDialog } from '@/components/dialogs/BulkEditDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { IconPencil, IconTrash, IconPlus, IconFilter, IconX, IconArrowsUpDown, IconArrowUp, IconArrowDown, IconSearch, IconCopy, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function fmtDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

// Field metadata per entity for bulk edit and column filters
const ZULIEFERER_FIELDS = [
  { key: 'unternehmen_name', label: 'Unternehmensname', type: 'string/text' },
  { key: 'branche', label: 'Branche', type: 'lookup/select', options: [{ key: 'fertigung', label: 'Fertigung & Produktion' }, { key: 'logistik', label: 'Logistik & Transport' }, { key: 'rohstoffe', label: 'Rohstoffe & Bergbau' }, { key: 'energie', label: 'Energie & Versorgung' }, { key: 'it', label: 'Informationstechnologie' }, { key: 'lebensmittel', label: 'Lebensmittel & Agrar' }, { key: 'chemie', label: 'Chemie & Pharma' }, { key: 'textil', label: 'Textil & Bekleidung' }, { key: 'bauwesen', label: 'Bauwesen' }, { key: 'sonstige', label: 'Sonstige' }] },
  { key: 'lieferanten_klassifikation', label: 'Lieferantenklassifikation', type: 'lookup/radio', options: [{ key: 'tier1', label: 'Tier-1 (Direktlieferant)' }, { key: 'tier2', label: 'Tier-2 (Unterlieferant)' }, { key: 'tier3', label: 'Tier-3 (Rohstofflieferant)' }] },
  { key: 'kontakt_vorname', label: 'Vorname Ansprechpartner', type: 'string/text' },
  { key: 'kontakt_nachname', label: 'Nachname Ansprechpartner', type: 'string/text' },
  { key: 'kontakt_email', label: 'E-Mail Ansprechpartner', type: 'string/email' },
  { key: 'kontakt_telefon', label: 'Telefon Ansprechpartner', type: 'string/tel' },
  { key: 'strasse', label: 'Straße', type: 'string/text' },
  { key: 'hausnummer', label: 'Hausnummer', type: 'string/text' },
  { key: 'postleitzahl', label: 'Postleitzahl', type: 'string/text' },
  { key: 'stadt', label: 'Stadt', type: 'string/text' },
  { key: 'land', label: 'Land', type: 'string/text' },
  { key: 'website', label: 'Website', type: 'string/url' },
  { key: 'bemerkungen', label: 'Bemerkungen', type: 'string/textarea' },
];
const ESGREGULARIEN_FIELDS = [
  { key: 'regulierung_name', label: 'Name der Regulierung', type: 'string/text' },
  { key: 'regulierung_kuerzel', label: 'Kürzel / Akronym', type: 'string/text' },
  { key: 'regulierung_typ', label: 'Regulierungstyp', type: 'lookup/select', options: [{ key: 'eu_richtlinie', label: 'EU-Richtlinie' }, { key: 'eu_verordnung', label: 'EU-Verordnung' }, { key: 'nationales_gesetz', label: 'Nationales Gesetz' }, { key: 'standard', label: 'Standard / Norm' }, { key: 'branche_anforderung', label: 'Branchenspezifische Anforderung' }] },
  { key: 'esg_bereich', label: 'ESG-Bereich', type: 'multiplelookup/checkbox', options: [{ key: 'environmental', label: 'Environmental (Umwelt)' }, { key: 'social', label: 'Social (Soziales)' }, { key: 'governance', label: 'Governance (Unternehmensführung)' }] },
  { key: 'geltungsbereich', label: 'Geltungsbereich', type: 'string/textarea' },
  { key: 'beschreibung', label: 'Beschreibung der Anforderungen', type: 'string/textarea' },
  { key: 'gueltig_ab', label: 'Gültig ab', type: 'date/date' },
  { key: 'gueltig_bis', label: 'Gültig bis (optional)', type: 'date/date' },
  { key: 'status', label: 'Status', type: 'lookup/radio', options: [{ key: 'aktiv', label: 'Aktiv' }, { key: 'in_kraft_tretend', label: 'In Kraft tretend' }, { key: 'veraltet', label: 'Veraltet / Abgelöst' }] },
  { key: 'berichtspflicht', label: 'Berichtspflicht vorhanden', type: 'bool' },
  { key: 'sanktionen', label: 'Mögliche Sanktionen bei Nichteinhaltung', type: 'string/textarea' },
  { key: 'quelle_url', label: 'Quelle / Offizieller Link', type: 'string/url' },
  { key: 'letzte_aenderung', label: 'Letzte Aktualisierung', type: 'date/date' },
];
const ESGKATEGORIEN_FIELDS = [
  { key: 'masseinheit', label: 'Maßeinheit', type: 'string/text' },
  { key: 'messmethode', label: 'Messmethode', type: 'lookup/select', options: [{ key: 'direkte_messung', label: 'Direkte Messung' }, { key: 'berechnung', label: 'Berechnung / Schätzung' }, { key: 'zertifizierung', label: 'Zertifizierung Dritter' }, { key: 'selbstauskunft', label: 'Selbstauskunft' }, { key: 'audit_basiert', label: 'Audit-basiert' }] },
  { key: 'berichtsrahmen', label: 'Berichtsrahmen', type: 'multiplelookup/checkbox', options: [{ key: 'gri', label: 'GRI (Global Reporting Initiative)' }, { key: 'esrs', label: 'ESRS (European Sustainability Reporting Standards)' }, { key: 'tcfd', label: 'TCFD' }, { key: 'cdp', label: 'CDP' }, { key: 'sdg', label: 'UN SDGs' }, { key: 'iso14001', label: 'ISO 14001' }, { key: 'sa8000', label: 'SA8000' }] },
  { key: 'zielwert', label: 'Zielwert (optional)', type: 'number' },
  { key: 'kategorie_aktiv', label: 'Kategorie aktiv', type: 'bool' },
  { key: 'kategorie_name', label: 'Kategoriename', type: 'string/text' },
  { key: 'esg_dimension', label: 'ESG-Dimension', type: 'lookup/radio', options: [{ key: 'environmental', label: 'Environmental (Umwelt)' }, { key: 'social', label: 'Social (Soziales)' }, { key: 'governance', label: 'Governance (Unternehmensführung)' }] },
  { key: 'kpi_beschreibung', label: 'KPI-Beschreibung', type: 'string/textarea' },
];
const ESGDATENMELDUNGEN_FIELDS = [
  { key: 'meldung_titel', label: 'Titel der Meldung', type: 'string/text' },
  { key: 'zulieferer_ref', label: 'Zulieferer', type: 'applookup/select', targetEntity: 'zulieferer', targetAppId: 'ZULIEFERER', displayField: 'unternehmen_name' },
  { key: 'kategorie_ref', label: 'ESG-Kategorie', type: 'applookup/select', targetEntity: 'esg_kategorien', targetAppId: 'ESG_KATEGORIEN', displayField: 'masseinheit' },
  { key: 'regularien_ref', label: 'Anwendbare Regularien', type: 'multipleapplookup/select', targetEntity: 'esg_regularien', targetAppId: 'ESG_REGULARIEN', displayField: 'regulierung_name' },
  { key: 'berichtszeitraum_von', label: 'Berichtszeitraum von', type: 'date/date' },
  { key: 'berichtszeitraum_bis', label: 'Berichtszeitraum bis', type: 'date/date' },
  { key: 'meldedatum', label: 'Meldedatum', type: 'date/date' },
  { key: 'messwert', label: 'Messwert', type: 'number' },
  { key: 'masseinheit_meldung', label: 'Maßeinheit', type: 'string/text' },
  { key: 'datenqualitaet', label: 'Datenqualität', type: 'lookup/select', options: [{ key: 'gemessen', label: 'Gemessen (hohe Qualität)' }, { key: 'berechnet', label: 'Berechnet (mittlere Qualität)' }, { key: 'geschaetzt', label: 'Geschätzt (niedrige Qualität)' }, { key: 'zertifiziert', label: 'Zertifiziert (höchste Qualität)' }] },
  { key: 'methodik', label: 'Erhebungsmethodik', type: 'string/textarea' },
  { key: 'kommentar', label: 'Kommentar / Erläuterung', type: 'string/textarea' },
  { key: 'meldung_status', label: 'Meldungsstatus', type: 'lookup/select', options: [{ key: 'entwurf', label: 'Entwurf' }, { key: 'eingereicht', label: 'Eingereicht' }, { key: 'in_pruefung', label: 'In Prüfung' }, { key: 'freigegeben', label: 'Freigegeben' }, { key: 'abgelehnt', label: 'Abgelehnt' }] },
  { key: 'verantwortlicher_vorname', label: 'Vorname Verantwortlicher', type: 'string/text' },
  { key: 'verantwortlicher_nachname', label: 'Nachname Verantwortlicher', type: 'string/text' },
  { key: 'verantwortlicher_email', label: 'E-Mail Verantwortlicher', type: 'string/email' },
];
const ZERTIFIKATENACHWEISE_FIELDS = [
  { key: 'meldung_ref', label: 'Zugehörige ESG-Meldung', type: 'applookup/select', targetEntity: 'esg_datenmeldungen', targetAppId: 'ESG_DATENMELDUNGEN', displayField: 'meldung_titel' },
  { key: 'dokument_typ', label: 'Dokumenttyp', type: 'lookup/select', options: [{ key: 'iso_zertifikat', label: 'ISO-Zertifikat' }, { key: 'umweltzertifikat', label: 'Umweltzertifikat' }, { key: 'sozialaudit', label: 'Sozialaudit-Bericht' }, { key: 'energieausweis', label: 'Energieausweis' }, { key: 'emissionsnachweis', label: 'Emissionsnachweis' }, { key: 'lksg_nachweis', label: 'Lieferketten-Sorgfaltspflicht-Nachweis' }, { key: 'selbstauskunft', label: 'Selbstauskunft / Erklärung' }, { key: 'pruefbericht', label: 'Prüfbericht Dritter' }, { key: 'sonstiger', label: 'Sonstiger Nachweis' }] },
  { key: 'dokument_titel', label: 'Dokumenttitel', type: 'string/text' },
  { key: 'aussteller', label: 'Aussteller / Zertifizierungsstelle', type: 'string/text' },
  { key: 'ausstellungsdatum', label: 'Ausstellungsdatum', type: 'date/date' },
  { key: 'gueltig_bis_zertifikat', label: 'Gültig bis', type: 'date/date' },
  { key: 'zertifikat_nummer', label: 'Zertifikatsnummer', type: 'string/text' },
  { key: 'dokument_datei', label: 'Dokument (PDF oder Bild)', type: 'file' },
  { key: 'zusatz_datei', label: 'Zusätzlicher Anhang (optional)', type: 'file' },
  { key: 'bemerkung_zertifikat', label: 'Bemerkung', type: 'string/textarea' },
];
const AUDITPROTOKOLL_FIELDS = [
  { key: 'geprueft_meldung_ref', label: 'Geprüfte ESG-Meldung', type: 'applookup/select', targetEntity: 'esg_datenmeldungen', targetAppId: 'ESG_DATENMELDUNGEN', displayField: 'meldung_titel' },
  { key: 'pruef_datum', label: 'Prüfdatum', type: 'date/date' },
  { key: 'pruefer_vorname', label: 'Vorname Prüfer/in', type: 'string/text' },
  { key: 'pruefer_nachname', label: 'Nachname Prüfer/in', type: 'string/text' },
  { key: 'pruefer_organisation', label: 'Organisation / Prüfgesellschaft', type: 'string/text' },
  { key: 'pruef_typ', label: 'Prüfungstyp', type: 'lookup/select', options: [{ key: 'intern', label: 'Interne Prüfung' }, { key: 'extern_wp', label: 'Externe Wirtschaftsprüfung' }, { key: 'zertifizierung', label: 'Zertifizierungsaudit' }, { key: 'behoerdlich', label: 'Behördliche Prüfung' }, { key: 'stichprobe', label: 'Stichprobenprüfung' }] },
  { key: 'pruef_ergebnis', label: 'Prüfergebnis', type: 'lookup/radio', options: [{ key: 'bestanden', label: 'Bestanden – keine Beanstandungen' }, { key: 'bestanden_hinweise', label: 'Bestanden – mit Hinweisen' }, { key: 'nicht_bestanden', label: 'Nicht bestanden – Nachbesserung erforderlich' }, { key: 'ausstehend', label: 'Ausstehend' }] },
  { key: 'wesentliche_feststellungen', label: 'Wesentliche Feststellungen', type: 'string/textarea' },
  { key: 'empfehlungen', label: 'Empfehlungen / Maßnahmen', type: 'string/textarea' },
  { key: 'nachfrist', label: 'Nachfrist für Korrekturen', type: 'date/date' },
  { key: 'pruefbericht_datei', label: 'Prüfbericht (Datei)', type: 'file' },
  { key: 'vertraulich', label: 'Vertraulich (nur für interne Nutzung)', type: 'bool' },
];

const ENTITY_TABS = [
  { key: 'zulieferer', label: 'Zulieferer', pascal: 'Zulieferer' },
  { key: 'esg_regularien', label: 'ESG-Regularien', pascal: 'EsgRegularien' },
  { key: 'esg_kategorien', label: 'ESG-Kategorien', pascal: 'EsgKategorien' },
  { key: 'esg_datenmeldungen', label: 'ESG-Datenmeldungen', pascal: 'EsgDatenmeldungen' },
  { key: 'zertifikate_&_nachweise', label: 'Zertifikate & Nachweise', pascal: 'ZertifikateNachweise' },
  { key: 'audit_protokoll', label: 'Audit-Protokoll', pascal: 'AuditProtokoll' },
] as const;

type EntityKey = typeof ENTITY_TABS[number]['key'];

export default function AdminPage() {
  const data = useDashboardData();
  const { loading, error, fetchAll } = data;

  const [activeTab, setActiveTab] = useState<EntityKey>('zulieferer');
  const [selectedIds, setSelectedIds] = useState<Record<EntityKey, Set<string>>>(() => ({
    'zulieferer': new Set(),
    'esg_regularien': new Set(),
    'esg_kategorien': new Set(),
    'esg_datenmeldungen': new Set(),
    'zertifikate_&_nachweise': new Set(),
    'audit_protokoll': new Set(),
  }));
  const [filters, setFilters] = useState<Record<EntityKey, Record<string, string>>>(() => ({
    'zulieferer': {},
    'esg_regularien': {},
    'esg_kategorien': {},
    'esg_datenmeldungen': {},
    'zertifikate_&_nachweise': {},
    'audit_protokoll': {},
  }));
  const [showFilters, setShowFilters] = useState(false);
  const [dialogState, setDialogState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [createEntity, setCreateEntity] = useState<EntityKey | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<{ entity: EntityKey; ids: string[] } | null>(null);
  const [bulkEditOpen, setBulkEditOpen] = useState<EntityKey | null>(null);
  const [viewState, setViewState] = useState<{ entity: EntityKey; record: any } | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [sortKey, setSortKey] = useState('');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [search, setSearch] = useState('');

  const getRecords = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'zulieferer': return (data as any).zulieferer as Zulieferer[] ?? [];
      case 'esg_regularien': return (data as any).esgRegularien as EsgRegularien[] ?? [];
      case 'esg_kategorien': return (data as any).esgKategorien as EsgKategorien[] ?? [];
      case 'esg_datenmeldungen': return (data as any).esgDatenmeldungen as EsgDatenmeldungen[] ?? [];
      case 'zertifikate_&_nachweise': return (data as any).zertifikateNachweise as ZertifikateNachweise[] ?? [];
      case 'audit_protokoll': return (data as any).auditProtokoll as AuditProtokoll[] ?? [];
      default: return [];
    }
  }, [data]);

  const getLookupLists = useCallback((entity: EntityKey) => {
    const lists: Record<string, any[]> = {};
    switch (entity) {
      case 'esg_datenmeldungen':
        lists.zuliefererList = (data as any).zulieferer ?? [];
        lists.esg_kategorienList = (data as any).esgKategorien ?? [];
        lists.esg_regularienList = (data as any).esgRegularien ?? [];
        break;
      case 'zertifikate_&_nachweise':
        lists.esg_datenmeldungenList = (data as any).esgDatenmeldungen ?? [];
        break;
      case 'audit_protokoll':
        lists.esg_datenmeldungenList = (data as any).esgDatenmeldungen ?? [];
        break;
    }
    return lists;
  }, [data]);

  const getApplookupDisplay = useCallback((entity: EntityKey, fieldKey: string, url?: unknown) => {
    if (!url) return '—';
    const id = extractRecordId(url);
    if (!id) return '—';
    const lists = getLookupLists(entity);
    void fieldKey; // ensure used for noUnusedParameters
    if (entity === 'esg_datenmeldungen' && fieldKey === 'zulieferer_ref') {
      const match = (lists.zuliefererList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.unternehmen_name ?? '—';
    }
    if (entity === 'esg_datenmeldungen' && fieldKey === 'kategorie_ref') {
      const match = (lists.esg_kategorienList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.masseinheit ?? '—';
    }
    if (entity === 'esg_datenmeldungen' && fieldKey === 'regularien_ref') {
      const match = (lists.esg_regularienList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.regulierung_name ?? '—';
    }
    if (entity === 'zertifikate_&_nachweise' && fieldKey === 'meldung_ref') {
      const match = (lists.esg_datenmeldungenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.meldung_titel ?? '—';
    }
    if (entity === 'audit_protokoll' && fieldKey === 'geprueft_meldung_ref') {
      const match = (lists.esg_datenmeldungenList ?? []).find((r: any) => r.record_id === id);
      return match?.fields.meldung_titel ?? '—';
    }
    return String(url);
  }, [getLookupLists]);

  const getFieldMeta = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'zulieferer': return ZULIEFERER_FIELDS;
      case 'esg_regularien': return ESGREGULARIEN_FIELDS;
      case 'esg_kategorien': return ESGKATEGORIEN_FIELDS;
      case 'esg_datenmeldungen': return ESGDATENMELDUNGEN_FIELDS;
      case 'zertifikate_&_nachweise': return ZERTIFIKATENACHWEISE_FIELDS;
      case 'audit_protokoll': return AUDITPROTOKOLL_FIELDS;
      default: return [];
    }
  }, []);

  const getFilteredRecords = useCallback((entity: EntityKey) => {
    const records = getRecords(entity);
    const s = search.toLowerCase();
    const searched = !s ? records : records.filter((r: any) => {
      return Object.values(r.fields).some((v: any) => {
        if (v == null) return false;
        if (Array.isArray(v)) return v.some((item: any) => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
        if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
        return String(v).toLowerCase().includes(s);
      });
    });
    const entityFilters = filters[entity] ?? {};
    const fieldMeta = getFieldMeta(entity);
    return searched.filter((r: any) => {
      return fieldMeta.every((fm: any) => {
        const fv = entityFilters[fm.key];
        if (!fv || fv === '') return true;
        const val = r.fields?.[fm.key];
        if (fm.type === 'bool') {
          if (fv === 'true') return val === true;
          if (fv === 'false') return val !== true;
          return true;
        }
        if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
          const label = val && typeof val === 'object' && 'label' in val ? val.label : '';
          return String(label).toLowerCase().includes(fv.toLowerCase());
        }
        if (fm.type.includes('multiplelookup')) {
          if (!Array.isArray(val)) return false;
          return val.some((item: any) => String(item?.label ?? '').toLowerCase().includes(fv.toLowerCase()));
        }
        if (fm.type.includes('applookup')) {
          const display = getApplookupDisplay(entity, fm.key, val);
          return String(display).toLowerCase().includes(fv.toLowerCase());
        }
        return String(val ?? '').toLowerCase().includes(fv.toLowerCase());
      });
    });
  }, [getRecords, filters, getFieldMeta, getApplookupDisplay, search]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      if (sortDir === 'asc') setSortDir('desc');
      else { setSortKey(''); setSortDir('asc'); }
    } else { setSortKey(key); setSortDir('asc'); }
  }

  function sortRecords<T extends { fields: Record<string, any> }>(recs: T[]): T[] {
    if (!sortKey) return recs;
    return [...recs].sort((a, b) => {
      let va: any = a.fields[sortKey], vb: any = b.fields[sortKey];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'object' && 'label' in va) va = va.label;
      if (typeof vb === 'object' && 'label' in vb) vb = vb.label;
      if (typeof va === 'number' && typeof vb === 'number') return sortDir === 'asc' ? va - vb : vb - va;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }

  const toggleSelect = useCallback((entity: EntityKey, id: string) => {
    setSelectedIds(prev => {
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (next[entity].has(id)) next[entity].delete(id);
      else next[entity].add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((entity: EntityKey) => {
    const filtered = getFilteredRecords(entity);
    setSelectedIds(prev => {
      const allSelected = filtered.every((r: any) => prev[entity].has(r.record_id));
      const next = { ...prev, [entity]: new Set(prev[entity]) };
      if (allSelected) {
        filtered.forEach((r: any) => next[entity].delete(r.record_id));
      } else {
        filtered.forEach((r: any) => next[entity].add(r.record_id));
      }
      return next;
    });
  }, [getFilteredRecords]);

  const clearSelection = useCallback((entity: EntityKey) => {
    setSelectedIds(prev => ({ ...prev, [entity]: new Set() }));
  }, []);

  const getServiceMethods = useCallback((entity: EntityKey) => {
    switch (entity) {
      case 'zulieferer': return {
        create: (fields: any) => LivingAppsService.createZuliefererEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateZuliefererEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteZuliefererEntry(id),
      };
      case 'esg_regularien': return {
        create: (fields: any) => LivingAppsService.createEsgRegularienEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgRegularienEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgRegularienEntry(id),
      };
      case 'esg_kategorien': return {
        create: (fields: any) => LivingAppsService.createEsgKategorienEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgKategorienEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgKategorienEntry(id),
      };
      case 'esg_datenmeldungen': return {
        create: (fields: any) => LivingAppsService.createEsgDatenmeldungenEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateEsgDatenmeldungenEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteEsgDatenmeldungenEntry(id),
      };
      case 'zertifikate_&_nachweise': return {
        create: (fields: any) => LivingAppsService.createZertifikateNachweiseEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateZertifikateNachweiseEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteZertifikateNachweiseEntry(id),
      };
      case 'audit_protokoll': return {
        create: (fields: any) => LivingAppsService.createAuditProtokollEntry(fields),
        update: (id: string, fields: any) => LivingAppsService.updateAuditProtokollEntry(id, fields),
        remove: (id: string) => LivingAppsService.deleteAuditProtokollEntry(id),
      };
      default: return null;
    }
  }, []);

  async function handleCreate(entity: EntityKey, fields: any) {
    const svc = getServiceMethods(entity);
    if (!svc) return;
    await svc.create(fields);
    fetchAll();
    setCreateEntity(null);
  }

  async function handleUpdate(fields: any) {
    if (!dialogState) return;
    const svc = getServiceMethods(dialogState.entity);
    if (!svc) return;
    await svc.update(dialogState.record.record_id, fields);
    fetchAll();
    setDialogState(null);
  }

  async function handleBulkDelete() {
    if (!deleteTargets) return;
    const svc = getServiceMethods(deleteTargets.entity);
    if (!svc) return;
    setBulkLoading(true);
    try {
      for (const id of deleteTargets.ids) {
        await svc.remove(id);
      }
      clearSelection(deleteTargets.entity);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setDeleteTargets(null);
    }
  }

  async function handleBulkClone() {
    const svc = getServiceMethods(activeTab);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const records = getRecords(activeTab);
      const ids = Array.from(selectedIds[activeTab]);
      for (const id of ids) {
        const rec = records.find((r: any) => r.record_id === id);
        if (!rec) continue;
        const clean = cleanFieldsForApi(rec.fields, activeTab);
        await svc.create(clean as any);
      }
      clearSelection(activeTab);
      fetchAll();
    } finally {
      setBulkLoading(false);
    }
  }

  async function handleBulkEdit(fieldKey: string, value: any) {
    if (!bulkEditOpen) return;
    const svc = getServiceMethods(bulkEditOpen);
    if (!svc) return;
    setBulkLoading(true);
    try {
      const ids = Array.from(selectedIds[bulkEditOpen]);
      for (const id of ids) {
        await svc.update(id, { [fieldKey]: value });
      }
      clearSelection(bulkEditOpen);
      fetchAll();
    } finally {
      setBulkLoading(false);
      setBulkEditOpen(null);
    }
  }

  function updateFilter(entity: EntityKey, fieldKey: string, value: string) {
    setFilters(prev => ({
      ...prev,
      [entity]: { ...prev[entity], [fieldKey]: value },
    }));
  }

  function clearEntityFilters(entity: EntityKey) {
    setFilters(prev => ({ ...prev, [entity]: {} }));
  }

  const activeFilterCount = useMemo(() => {
    const f = filters[activeTab] ?? {};
    return Object.values(f).filter(v => v && v !== '').length;
  }, [filters, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <p className="text-destructive">{error.message}</p>
        <Button onClick={fetchAll}>Erneut versuchen</Button>
      </div>
    );
  }

  const filtered = getFilteredRecords(activeTab);
  const sel = selectedIds[activeTab];
  const allFiltered = filtered.every((r: any) => sel.has(r.record_id)) && filtered.length > 0;
  const fieldMeta = getFieldMeta(activeTab);

  return (
    <PageShell
      title="Verwaltung"
      subtitle="Alle Daten verwalten"
      action={
        <Button onClick={() => setCreateEntity(activeTab)} className="shrink-0">
          <IconPlus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="flex gap-2 flex-wrap">
        {ENTITY_TABS.map(tab => {
          const count = getRecords(tab.key).length;
          return (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setSearch(''); setSortKey(''); setSortDir('asc'); fetchAll(); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {tab.label}
              <Badge variant="secondary" className="ml-1 text-xs">{count}</Badge>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="relative w-full max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Suchen..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)} className="gap-2">
            <IconFilter className="h-4 w-4" />
            Filtern
            {activeFilterCount > 0 && (
              <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
            )}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => clearEntityFilters(activeTab)}>
              Filter zurücksetzen
            </Button>
          )}
        </div>
        {sel.size > 0 && (
          <div className="flex items-center gap-2 flex-wrap bg-muted/60 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium">{sel.size} ausgewählt</span>
            <Button variant="outline" size="sm" onClick={() => setBulkEditOpen(activeTab)}>
              <IconPencil className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Feld bearbeiten</span>
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleBulkClone()}>
              <IconCopy className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Kopieren</span>
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteTargets({ entity: activeTab, ids: Array.from(sel) })}>
              <IconTrash className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Ausgewählte löschen</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => clearSelection(activeTab)}>
              <IconX className="h-3.5 w-3.5 sm:mr-1" /> <span className="hidden sm:inline">Auswahl aufheben</span>
            </Button>
          </div>
        )}
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 p-4 rounded-lg border bg-muted/30">
          {fieldMeta.map((fm: any) => (
            <div key={fm.key} className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">{fm.label}</label>
              {fm.type === 'bool' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    <SelectItem value="true">Ja</SelectItem>
                    <SelectItem value="false">Nein</SelectItem>
                  </SelectContent>
                </Select>
              ) : fm.type === 'lookup/select' || fm.type === 'lookup/radio' ? (
                <Select value={filters[activeTab]?.[fm.key] ?? ''} onValueChange={v => updateFilter(activeTab, fm.key, v === 'all' ? '' : v)}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Alle" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Alle</SelectItem>
                    {fm.options?.map((o: any) => (
                      <SelectItem key={o.key} value={o.label}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  className="h-8 text-xs"
                  placeholder="Filtern..."
                  value={filters[activeTab]?.[fm.key] ?? ''}
                  onChange={e => updateFilter(activeTab, fm.key, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[27px] bg-card shadow-lg overflow-x-auto">
        <Table className="[&_tbody_td]:px-6 [&_tbody_td]:py-2 [&_tbody_td]:text-base [&_tbody_td]:font-medium [&_tbody_tr:first-child_td]:pt-6 [&_tbody_tr:last-child_td]:pb-10">
          <TableHeader className="bg-secondary">
            <TableRow className="border-b border-input">
              <TableHead className="w-10 px-6">
                <Checkbox
                  checked={allFiltered}
                  onCheckedChange={() => toggleSelectAll(activeTab)}
                />
              </TableHead>
              {fieldMeta.map((fm: any) => (
                <TableHead key={fm.key} className="uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6 cursor-pointer select-none hover:text-foreground transition-colors" onClick={() => toggleSort(fm.key)}>
                  <span className="inline-flex items-center gap-1">
                    {fm.label}
                    {sortKey === fm.key ? (sortDir === 'asc' ? <IconArrowUp size={14} /> : <IconArrowDown size={14} />) : <IconArrowsUpDown size={14} className="opacity-30" />}
                  </span>
                </TableHead>
              ))}
              <TableHead className="w-24 uppercase text-xs font-semibold text-secondary-foreground tracking-wider px-6">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortRecords(filtered).map((record: any) => (
              <TableRow key={record.record_id} className={`transition-colors cursor-pointer ${sel.has(record.record_id) ? "bg-primary/5" : "hover:bg-muted/50"}`} onClick={(e) => { if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) return; setViewState({ entity: activeTab, record }); }}>
                <TableCell>
                  <Checkbox
                    checked={sel.has(record.record_id)}
                    onCheckedChange={() => toggleSelect(activeTab, record.record_id)}
                  />
                </TableCell>
                {fieldMeta.map((fm: any) => {
                  const val = record.fields?.[fm.key];
                  if (fm.type === 'bool') {
                    return (
                      <TableCell key={fm.key}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                          val ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                        }`}>
                          {val ? 'Ja' : 'Nein'}
                        </span>
                      </TableCell>
                    );
                  }
                  if (fm.type === 'lookup/select' || fm.type === 'lookup/radio') {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{val?.label ?? '—'}</span></TableCell>;
                  }
                  if (fm.type.includes('multiplelookup')) {
                    return <TableCell key={fm.key}>{Array.isArray(val) ? val.map((v: any) => v?.label ?? v).join(', ') : '—'}</TableCell>;
                  }
                  if (fm.type.includes('applookup')) {
                    return <TableCell key={fm.key}><span className="inline-flex items-center bg-secondary border border-[#bfdbfe] text-[#2563eb] rounded-[10px] px-2 py-1 text-sm font-medium">{getApplookupDisplay(activeTab, fm.key, val)}</span></TableCell>;
                  }
                  if (fm.type.includes('date')) {
                    return <TableCell key={fm.key} className="text-muted-foreground">{fmtDate(val)}</TableCell>;
                  }
                  if (fm.type.startsWith('file')) {
                    return (
                      <TableCell key={fm.key}>
                        {val ? (
                          <div className="relative h-8 w-8 rounded bg-muted overflow-hidden">
                            <img src={val} alt="" className="h-full w-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                          </div>
                        ) : '—'}
                      </TableCell>
                    );
                  }
                  if (fm.type === 'string/textarea') {
                    return <TableCell key={fm.key} className="max-w-xs"><span className="truncate block">{val ?? '—'}</span></TableCell>;
                  }
                  if (fm.type === 'geo') {
                    return (
                      <TableCell key={fm.key} className="max-w-[200px]">
                        <span className="truncate block" title={val ? `${val.lat}, ${val.long}` : undefined}>
                          {val?.info ?? (val ? `${val.lat?.toFixed(4)}, ${val.long?.toFixed(4)}` : '—')}
                        </span>
                      </TableCell>
                    );
                  }
                  return <TableCell key={fm.key}>{val ?? '—'}</TableCell>;
                })}
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setDialogState({ entity: activeTab, record })}>
                      <IconPencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTargets({ entity: activeTab, ids: [record.record_id] })}>
                      <IconTrash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={fieldMeta.length + 2} className="text-center py-16 text-muted-foreground">
                  Keine Ergebnisse gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {(createEntity === 'zulieferer' || dialogState?.entity === 'zulieferer') && (
        <ZuliefererDialog
          open={createEntity === 'zulieferer' || dialogState?.entity === 'zulieferer'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'zulieferer' ? handleUpdate : (fields: any) => handleCreate('zulieferer', fields)}
          defaultValues={dialogState?.entity === 'zulieferer' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['Zulieferer']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Zulieferer']}
        />
      )}
      {(createEntity === 'esg_regularien' || dialogState?.entity === 'esg_regularien') && (
        <EsgRegularienDialog
          open={createEntity === 'esg_regularien' || dialogState?.entity === 'esg_regularien'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_regularien' ? handleUpdate : (fields: any) => handleCreate('esg_regularien', fields)}
          defaultValues={dialogState?.entity === 'esg_regularien' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['EsgRegularien']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgRegularien']}
        />
      )}
      {(createEntity === 'esg_kategorien' || dialogState?.entity === 'esg_kategorien') && (
        <EsgKategorienDialog
          open={createEntity === 'esg_kategorien' || dialogState?.entity === 'esg_kategorien'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_kategorien' ? handleUpdate : (fields: any) => handleCreate('esg_kategorien', fields)}
          defaultValues={dialogState?.entity === 'esg_kategorien' ? dialogState.record?.fields : undefined}
          enablePhotoScan={AI_PHOTO_SCAN['EsgKategorien']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgKategorien']}
        />
      )}
      {(createEntity === 'esg_datenmeldungen' || dialogState?.entity === 'esg_datenmeldungen') && (
        <EsgDatenmeldungenDialog
          open={createEntity === 'esg_datenmeldungen' || dialogState?.entity === 'esg_datenmeldungen'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'esg_datenmeldungen' ? handleUpdate : (fields: any) => handleCreate('esg_datenmeldungen', fields)}
          defaultValues={dialogState?.entity === 'esg_datenmeldungen' ? dialogState.record?.fields : undefined}
          zuliefererList={(data as any).zulieferer ?? []}
          esg_kategorienList={(data as any).esgKategorien ?? []}
          esg_regularienList={(data as any).esgRegularien ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['EsgDatenmeldungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['EsgDatenmeldungen']}
        />
      )}
      {(createEntity === 'zertifikate_&_nachweise' || dialogState?.entity === 'zertifikate_&_nachweise') && (
        <ZertifikateNachweiseDialog
          open={createEntity === 'zertifikate_&_nachweise' || dialogState?.entity === 'zertifikate_&_nachweise'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'zertifikate_&_nachweise' ? handleUpdate : (fields: any) => handleCreate('zertifikate_&_nachweise', fields)}
          defaultValues={dialogState?.entity === 'zertifikate_&_nachweise' ? dialogState.record?.fields : undefined}
          esg_datenmeldungenList={(data as any).esgDatenmeldungen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['ZertifikateNachweise']}
          enablePhotoLocation={AI_PHOTO_LOCATION['ZertifikateNachweise']}
        />
      )}
      {(createEntity === 'audit_protokoll' || dialogState?.entity === 'audit_protokoll') && (
        <AuditProtokollDialog
          open={createEntity === 'audit_protokoll' || dialogState?.entity === 'audit_protokoll'}
          onClose={() => { setCreateEntity(null); setDialogState(null); }}
          onSubmit={dialogState?.entity === 'audit_protokoll' ? handleUpdate : (fields: any) => handleCreate('audit_protokoll', fields)}
          defaultValues={dialogState?.entity === 'audit_protokoll' ? dialogState.record?.fields : undefined}
          esg_datenmeldungenList={(data as any).esgDatenmeldungen ?? []}
          enablePhotoScan={AI_PHOTO_SCAN['AuditProtokoll']}
          enablePhotoLocation={AI_PHOTO_LOCATION['AuditProtokoll']}
        />
      )}
      {viewState?.entity === 'zulieferer' && (
        <ZuliefererViewDialog
          open={viewState?.entity === 'zulieferer'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'zulieferer', record: r }); }}
        />
      )}
      {viewState?.entity === 'esg_regularien' && (
        <EsgRegularienViewDialog
          open={viewState?.entity === 'esg_regularien'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_regularien', record: r }); }}
        />
      )}
      {viewState?.entity === 'esg_kategorien' && (
        <EsgKategorienViewDialog
          open={viewState?.entity === 'esg_kategorien'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_kategorien', record: r }); }}
        />
      )}
      {viewState?.entity === 'esg_datenmeldungen' && (
        <EsgDatenmeldungenViewDialog
          open={viewState?.entity === 'esg_datenmeldungen'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'esg_datenmeldungen', record: r }); }}
          zuliefererList={(data as any).zulieferer ?? []}
          esg_kategorienList={(data as any).esgKategorien ?? []}
          esg_regularienList={(data as any).esgRegularien ?? []}
        />
      )}
      {viewState?.entity === 'zertifikate_&_nachweise' && (
        <ZertifikateNachweiseViewDialog
          open={viewState?.entity === 'zertifikate_&_nachweise'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'zertifikate_&_nachweise', record: r }); }}
          esg_datenmeldungenList={(data as any).esgDatenmeldungen ?? []}
        />
      )}
      {viewState?.entity === 'audit_protokoll' && (
        <AuditProtokollViewDialog
          open={viewState?.entity === 'audit_protokoll'}
          onClose={() => setViewState(null)}
          record={viewState?.record}
          onEdit={(r: any) => { setViewState(null); setDialogState({ entity: 'audit_protokoll', record: r }); }}
          esg_datenmeldungenList={(data as any).esgDatenmeldungen ?? []}
        />
      )}

      <BulkEditDialog
        open={!!bulkEditOpen}
        onClose={() => setBulkEditOpen(null)}
        onApply={handleBulkEdit}
        fields={bulkEditOpen ? getFieldMeta(bulkEditOpen) : []}
        selectedCount={bulkEditOpen ? selectedIds[bulkEditOpen].size : 0}
        loading={bulkLoading}
        lookupLists={bulkEditOpen ? getLookupLists(bulkEditOpen) : {}}
      />

      <ConfirmDialog
        open={!!deleteTargets}
        onClose={() => setDeleteTargets(null)}
        onConfirm={handleBulkDelete}
        title="Ausgewählte löschen"
        description={`Sollen ${deleteTargets?.ids.length ?? 0} Einträge wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden.`}
      />
    </PageShell>
  );
}