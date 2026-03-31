// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface Zulieferer {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    unternehmen_name?: string;
    branche?: LookupValue;
    lieferanten_klassifikation?: LookupValue;
    kontakt_vorname?: string;
    kontakt_nachname?: string;
    kontakt_email?: string;
    kontakt_telefon?: string;
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    land?: string;
    website?: string;
    bemerkungen?: string;
  };
}

export interface EsgRegularien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    regulierung_name?: string;
    regulierung_kuerzel?: string;
    regulierung_typ?: LookupValue;
    esg_bereich?: LookupValue[];
    geltungsbereich?: string;
    beschreibung?: string;
    gueltig_ab?: string; // Format: YYYY-MM-DD oder ISO String
    gueltig_bis?: string; // Format: YYYY-MM-DD oder ISO String
    status?: LookupValue;
    berichtspflicht?: boolean;
    sanktionen?: string;
    quelle_url?: string;
    letzte_aenderung?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export interface EsgKategorien {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    masseinheit?: string;
    messmethode?: LookupValue;
    berichtsrahmen?: LookupValue[];
    zielwert?: number;
    kategorie_aktiv?: boolean;
    kategorie_name?: string;
    esg_dimension?: LookupValue;
    kpi_beschreibung?: string;
  };
}

export interface EsgDatenmeldungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    meldung_titel?: string;
    zulieferer_ref?: string; // applookup -> URL zu 'Zulieferer' Record
    kategorie_ref?: string; // applookup -> URL zu 'EsgKategorien' Record
    regularien_ref?: string;
    berichtszeitraum_von?: string; // Format: YYYY-MM-DD oder ISO String
    berichtszeitraum_bis?: string; // Format: YYYY-MM-DD oder ISO String
    meldedatum?: string; // Format: YYYY-MM-DD oder ISO String
    messwert?: number;
    masseinheit_meldung?: string;
    datenqualitaet?: LookupValue;
    methodik?: string;
    kommentar?: string;
    meldung_status?: LookupValue;
    verantwortlicher_vorname?: string;
    verantwortlicher_nachname?: string;
    verantwortlicher_email?: string;
  };
}

export interface ZertifikateNachweise {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    meldung_ref?: string; // applookup -> URL zu 'EsgDatenmeldungen' Record
    dokument_typ?: LookupValue;
    dokument_titel?: string;
    aussteller?: string;
    ausstellungsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    gueltig_bis_zertifikat?: string; // Format: YYYY-MM-DD oder ISO String
    zertifikat_nummer?: string;
    dokument_datei?: string;
    zusatz_datei?: string;
    bemerkung_zertifikat?: string;
  };
}

export interface AuditProtokoll {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    geprueft_meldung_ref?: string; // applookup -> URL zu 'EsgDatenmeldungen' Record
    pruef_datum?: string; // Format: YYYY-MM-DD oder ISO String
    pruefer_vorname?: string;
    pruefer_nachname?: string;
    pruefer_organisation?: string;
    pruef_typ?: LookupValue;
    pruef_ergebnis?: LookupValue;
    wesentliche_feststellungen?: string;
    empfehlungen?: string;
    nachfrist?: string; // Format: YYYY-MM-DD oder ISO String
    pruefbericht_datei?: string;
    vertraulich?: boolean;
  };
}

export const APP_IDS = {
  ZULIEFERER: '69cbc18e4b4c1d46fda5f897',
  ESG_REGULARIEN: '69cbc196ae6a8c3a9cdd6b67',
  ESG_KATEGORIEN: '69cbc197955cd395d65ce85f',
  ESG_DATENMELDUNGEN: '69cbc198c3e6d72b547a9834',
  ZERTIFIKATE_NACHWEISE: '69cbc19961bfb4108f4c780f',
  AUDIT_PROTOKOLL: '69cbc19a661a6c6177e8781b',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'zulieferer': {
    branche: [{ key: "fertigung", label: "Fertigung & Produktion" }, { key: "logistik", label: "Logistik & Transport" }, { key: "rohstoffe", label: "Rohstoffe & Bergbau" }, { key: "energie", label: "Energie & Versorgung" }, { key: "it", label: "Informationstechnologie" }, { key: "lebensmittel", label: "Lebensmittel & Agrar" }, { key: "chemie", label: "Chemie & Pharma" }, { key: "textil", label: "Textil & Bekleidung" }, { key: "bauwesen", label: "Bauwesen" }, { key: "sonstige", label: "Sonstige" }],
    lieferanten_klassifikation: [{ key: "tier1", label: "Tier-1 (Direktlieferant)" }, { key: "tier2", label: "Tier-2 (Unterlieferant)" }, { key: "tier3", label: "Tier-3 (Rohstofflieferant)" }],
  },
  'esg_regularien': {
    regulierung_typ: [{ key: "eu_richtlinie", label: "EU-Richtlinie" }, { key: "eu_verordnung", label: "EU-Verordnung" }, { key: "nationales_gesetz", label: "Nationales Gesetz" }, { key: "standard", label: "Standard / Norm" }, { key: "branche_anforderung", label: "Branchenspezifische Anforderung" }],
    esg_bereich: [{ key: "environmental", label: "Environmental (Umwelt)" }, { key: "social", label: "Social (Soziales)" }, { key: "governance", label: "Governance (Unternehmensführung)" }],
    status: [{ key: "aktiv", label: "Aktiv" }, { key: "in_kraft_tretend", label: "In Kraft tretend" }, { key: "veraltet", label: "Veraltet / Abgelöst" }],
  },
  'esg_kategorien': {
    messmethode: [{ key: "direkte_messung", label: "Direkte Messung" }, { key: "berechnung", label: "Berechnung / Schätzung" }, { key: "zertifizierung", label: "Zertifizierung Dritter" }, { key: "selbstauskunft", label: "Selbstauskunft" }, { key: "audit_basiert", label: "Audit-basiert" }],
    berichtsrahmen: [{ key: "gri", label: "GRI (Global Reporting Initiative)" }, { key: "esrs", label: "ESRS (European Sustainability Reporting Standards)" }, { key: "tcfd", label: "TCFD" }, { key: "cdp", label: "CDP" }, { key: "sdg", label: "UN SDGs" }, { key: "iso14001", label: "ISO 14001" }, { key: "sa8000", label: "SA8000" }],
    esg_dimension: [{ key: "environmental", label: "Environmental (Umwelt)" }, { key: "social", label: "Social (Soziales)" }, { key: "governance", label: "Governance (Unternehmensführung)" }],
  },
  'esg_datenmeldungen': {
    datenqualitaet: [{ key: "gemessen", label: "Gemessen (hohe Qualität)" }, { key: "berechnet", label: "Berechnet (mittlere Qualität)" }, { key: "geschaetzt", label: "Geschätzt (niedrige Qualität)" }, { key: "zertifiziert", label: "Zertifiziert (höchste Qualität)" }],
    meldung_status: [{ key: "entwurf", label: "Entwurf" }, { key: "eingereicht", label: "Eingereicht" }, { key: "in_pruefung", label: "In Prüfung" }, { key: "freigegeben", label: "Freigegeben" }, { key: "abgelehnt", label: "Abgelehnt" }],
  },
  'zertifikate_&_nachweise': {
    dokument_typ: [{ key: "iso_zertifikat", label: "ISO-Zertifikat" }, { key: "umweltzertifikat", label: "Umweltzertifikat" }, { key: "sozialaudit", label: "Sozialaudit-Bericht" }, { key: "energieausweis", label: "Energieausweis" }, { key: "emissionsnachweis", label: "Emissionsnachweis" }, { key: "lksg_nachweis", label: "Lieferketten-Sorgfaltspflicht-Nachweis" }, { key: "selbstauskunft", label: "Selbstauskunft / Erklärung" }, { key: "pruefbericht", label: "Prüfbericht Dritter" }, { key: "sonstiger", label: "Sonstiger Nachweis" }],
  },
  'audit_protokoll': {
    pruef_typ: [{ key: "intern", label: "Interne Prüfung" }, { key: "extern_wp", label: "Externe Wirtschaftsprüfung" }, { key: "zertifizierung", label: "Zertifizierungsaudit" }, { key: "behoerdlich", label: "Behördliche Prüfung" }, { key: "stichprobe", label: "Stichprobenprüfung" }],
    pruef_ergebnis: [{ key: "bestanden", label: "Bestanden – keine Beanstandungen" }, { key: "bestanden_hinweise", label: "Bestanden – mit Hinweisen" }, { key: "nicht_bestanden", label: "Nicht bestanden – Nachbesserung erforderlich" }, { key: "ausstehend", label: "Ausstehend" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'zulieferer': {
    'unternehmen_name': 'string/text',
    'branche': 'lookup/select',
    'lieferanten_klassifikation': 'lookup/radio',
    'kontakt_vorname': 'string/text',
    'kontakt_nachname': 'string/text',
    'kontakt_email': 'string/email',
    'kontakt_telefon': 'string/tel',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'land': 'string/text',
    'website': 'string/url',
    'bemerkungen': 'string/textarea',
  },
  'esg_regularien': {
    'regulierung_name': 'string/text',
    'regulierung_kuerzel': 'string/text',
    'regulierung_typ': 'lookup/select',
    'esg_bereich': 'multiplelookup/checkbox',
    'geltungsbereich': 'string/textarea',
    'beschreibung': 'string/textarea',
    'gueltig_ab': 'date/date',
    'gueltig_bis': 'date/date',
    'status': 'lookup/radio',
    'berichtspflicht': 'bool',
    'sanktionen': 'string/textarea',
    'quelle_url': 'string/url',
    'letzte_aenderung': 'date/date',
  },
  'esg_kategorien': {
    'masseinheit': 'string/text',
    'messmethode': 'lookup/select',
    'berichtsrahmen': 'multiplelookup/checkbox',
    'zielwert': 'number',
    'kategorie_aktiv': 'bool',
    'kategorie_name': 'string/text',
    'esg_dimension': 'lookup/radio',
    'kpi_beschreibung': 'string/textarea',
  },
  'esg_datenmeldungen': {
    'meldung_titel': 'string/text',
    'zulieferer_ref': 'applookup/select',
    'kategorie_ref': 'applookup/select',
    'regularien_ref': 'multipleapplookup/select',
    'berichtszeitraum_von': 'date/date',
    'berichtszeitraum_bis': 'date/date',
    'meldedatum': 'date/date',
    'messwert': 'number',
    'masseinheit_meldung': 'string/text',
    'datenqualitaet': 'lookup/select',
    'methodik': 'string/textarea',
    'kommentar': 'string/textarea',
    'meldung_status': 'lookup/select',
    'verantwortlicher_vorname': 'string/text',
    'verantwortlicher_nachname': 'string/text',
    'verantwortlicher_email': 'string/email',
  },
  'zertifikate_&_nachweise': {
    'meldung_ref': 'applookup/select',
    'dokument_typ': 'lookup/select',
    'dokument_titel': 'string/text',
    'aussteller': 'string/text',
    'ausstellungsdatum': 'date/date',
    'gueltig_bis_zertifikat': 'date/date',
    'zertifikat_nummer': 'string/text',
    'dokument_datei': 'file',
    'zusatz_datei': 'file',
    'bemerkung_zertifikat': 'string/textarea',
  },
  'audit_protokoll': {
    'geprueft_meldung_ref': 'applookup/select',
    'pruef_datum': 'date/date',
    'pruefer_vorname': 'string/text',
    'pruefer_nachname': 'string/text',
    'pruefer_organisation': 'string/text',
    'pruef_typ': 'lookup/select',
    'pruef_ergebnis': 'lookup/radio',
    'wesentliche_feststellungen': 'string/textarea',
    'empfehlungen': 'string/textarea',
    'nachfrist': 'date/date',
    'pruefbericht_datei': 'file',
    'vertraulich': 'bool',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateZulieferer = StripLookup<Zulieferer['fields']>;
export type CreateEsgRegularien = StripLookup<EsgRegularien['fields']>;
export type CreateEsgKategorien = StripLookup<EsgKategorien['fields']>;
export type CreateEsgDatenmeldungen = StripLookup<EsgDatenmeldungen['fields']>;
export type CreateZertifikateNachweise = StripLookup<ZertifikateNachweise['fields']>;
export type CreateAuditProtokoll = StripLookup<AuditProtokoll['fields']>;