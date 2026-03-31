// AUTOMATICALLY GENERATED SERVICE
import { APP_IDS, LOOKUP_OPTIONS, FIELD_TYPES } from '@/types/app';
import type { Zulieferer, EsgRegularien, EsgKategorien, EsgDatenmeldungen, ZertifikateNachweise, AuditProtokoll, CreateZulieferer, CreateEsgRegularien, CreateEsgKategorien, CreateEsgDatenmeldungen, CreateZertifikateNachweise, CreateAuditProtokoll } from '@/types/app';

// Base Configuration
const API_BASE_URL = 'https://my.living-apps.de/rest';

// --- HELPER FUNCTIONS ---
export function extractRecordId(url: unknown): string | null {
  if (!url) return null;
  if (typeof url !== 'string') return null;
  const match = url.match(/([a-f0-9]{24})$/i);
  return match ? match[1] : null;
}

export function createRecordUrl(appId: string, recordId: string): string {
  return `https://my.living-apps.de/rest/apps/${appId}/records/${recordId}`;
}

async function callApi(method: string, endpoint: string, data?: any) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // Nutze Session Cookies für Auth
    body: data ? JSON.stringify(data) : undefined
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) window.dispatchEvent(new Event('auth-error'));
    throw new Error(await response.text());
  }
  // DELETE returns often empty body or simple status
  if (method === 'DELETE') return true;
  return response.json();
}

/** Upload a file to LivingApps. Returns the file URL for use in record fields. */
export async function uploadFile(file: File | Blob, filename?: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file, filename ?? (file instanceof File ? file.name : 'upload'));
  const res = await fetch(`${API_BASE_URL}/files`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) window.dispatchEvent(new Event('auth-error'));
    throw new Error(`File upload failed: ${res.status}`);
  }
  const data = await res.json();
  return data.url;
}

function enrichLookupFields<T extends { fields: Record<string, unknown> }>(
  records: T[], entityKey: string
): T[] {
  const opts = LOOKUP_OPTIONS[entityKey];
  if (!opts) return records;
  return records.map(r => {
    const fields = { ...r.fields };
    for (const [fieldKey, options] of Object.entries(opts)) {
      const val = fields[fieldKey];
      if (typeof val === 'string') {
        const m = options.find(o => o.key === val);
        fields[fieldKey] = m ?? { key: val, label: val };
      } else if (Array.isArray(val)) {
        fields[fieldKey] = val.map(v => {
          if (typeof v === 'string') {
            const m = options.find(o => o.key === v);
            return m ?? { key: v, label: v };
          }
          return v;
        });
      }
    }
    return { ...r, fields } as T;
  });
}

/** Normalize fields for API writes: strip lookup objects to keys, fix date formats. */
export function cleanFieldsForApi(
  fields: Record<string, unknown>,
  entityKey: string
): Record<string, unknown> {
  const clean: Record<string, unknown> = { ...fields };
  for (const [k, v] of Object.entries(clean)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && 'key' in v) clean[k] = (v as any).key;
    if (Array.isArray(v)) clean[k] = v.map((item: any) => item && typeof item === 'object' && 'key' in item ? item.key : item);
  }
  const types = FIELD_TYPES[entityKey];
  if (types) {
    for (const [k, ft] of Object.entries(types)) {
      if (!(k in clean)) continue;
      const val = clean[k];
      // applookup fields: undefined → null (clear single reference)
      if ((ft === 'applookup/select' || ft === 'applookup/choice') && val === undefined) { clean[k] = null; continue; }
      // multipleapplookup fields: undefined/null → [] (clear multi reference)
      if ((ft === 'multipleapplookup/select' || ft === 'multipleapplookup/choice') && (val === undefined || val === null)) { clean[k] = []; continue; }
      // lookup fields: undefined → null (clear single lookup)
      if ((ft.startsWith('lookup/')) && val === undefined) { clean[k] = null; continue; }
      // multiplelookup fields: undefined/null → [] (clear multi lookup)
      if ((ft.startsWith('multiplelookup/')) && (val === undefined || val === null)) { clean[k] = []; continue; }
      if (typeof val !== 'string' || !val) continue;
      if (ft === 'date/datetimeminute') clean[k] = val.slice(0, 16);
      else if (ft === 'date/date') clean[k] = val.slice(0, 10);
    }
  }
  return clean;
}

let _cachedUserProfile: Record<string, unknown> | null = null;

export async function getUserProfile(): Promise<Record<string, unknown>> {
  if (_cachedUserProfile) return _cachedUserProfile;
  const raw = await callApi('GET', '/user');
  const skip = new Set(['id', 'image', 'lang', 'gender', 'title', 'fax', 'menus', 'initials']);
  const data: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (v != null && !skip.has(k)) data[k] = v;
  }
  _cachedUserProfile = data;
  return data;
}

export interface HeaderProfile {
  firstname: string;
  surname: string;
  email: string;
  image: string | null;
  company: string | null;
}

let _cachedHeaderProfile: HeaderProfile | null = null;

export async function getHeaderProfile(): Promise<HeaderProfile> {
  if (_cachedHeaderProfile) return _cachedHeaderProfile;
  const raw = await callApi('GET', '/user');
  _cachedHeaderProfile = {
    firstname: raw.firstname ?? '',
    surname: raw.surname ?? '',
    email: raw.email ?? '',
    image: raw.image ?? null,
    company: raw.company ?? null,
  };
  return _cachedHeaderProfile;
}

export interface AppGroupInfo {
  id: string;
  name: string;
  image: string | null;
  createdat: string;
  /** Resolved link: /objects/{id}/ if the dashboard exists, otherwise /gateway/apps/{firstAppId}?template=list_page */
  href: string;
}

let _cachedAppGroups: AppGroupInfo[] | null = null;

export async function getAppGroups(): Promise<AppGroupInfo[]> {
  if (_cachedAppGroups) return _cachedAppGroups;
  const raw = await callApi('GET', '/appgroups?with=apps');
  const groups: AppGroupInfo[] = Object.values(raw)
    .map((g: any) => {
      const firstAppId = Object.keys(g.apps ?? {})[0] ?? g.id;
      return {
        id: g.id,
        name: g.name,
        image: g.image ?? null,
        createdat: g.createdat ?? '',
        href: `/gateway/apps/${firstAppId}?template=list_page`,
        _firstAppId: firstAppId,
      };
    })
    .sort((a, b) => b.createdat.localeCompare(a.createdat));

  // Check which appgroups have a deployed dashboard via app params
  const paramChecks = await Promise.allSettled(
    groups.map(g => callApi('GET', `/apps/${(g as any)._firstAppId}/params/la_page_header_additional_url`))
  );
  paramChecks.forEach((result, i) => {
    if (result.status !== 'fulfilled' || !result.value) return;
    const url = result.value.value;
    if (typeof url === 'string' && url.length > 0) {
      try { groups[i].href = new URL(url).pathname; } catch { groups[i].href = url; }
    }
  });

  // Clean up internal helper property
  groups.forEach(g => delete (g as any)._firstAppId);

  _cachedAppGroups = groups;
  return _cachedAppGroups;
}

export class LivingAppsService {
  // --- ZULIEFERER ---
  static async getZulieferer(): Promise<Zulieferer[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZULIEFERER}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as Zulieferer[];
    return enrichLookupFields(records, 'zulieferer');
  }
  static async getZuliefererEntry(id: string): Promise<Zulieferer | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZULIEFERER}/records/${id}`);
    const record = { record_id: data.id, ...data } as Zulieferer;
    return enrichLookupFields([record], 'zulieferer')[0];
  }
  static async createZuliefererEntry(fields: CreateZulieferer) {
    return callApi('POST', `/apps/${APP_IDS.ZULIEFERER}/records`, { fields: cleanFieldsForApi(fields as any, 'zulieferer') });
  }
  static async updateZuliefererEntry(id: string, fields: Partial<CreateZulieferer>) {
    return callApi('PATCH', `/apps/${APP_IDS.ZULIEFERER}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'zulieferer') });
  }
  static async deleteZuliefererEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ZULIEFERER}/records/${id}`);
  }

  // --- ESG_REGULARIEN ---
  static async getEsgRegularien(): Promise<EsgRegularien[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_REGULARIEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as EsgRegularien[];
    return enrichLookupFields(records, 'esg_regularien');
  }
  static async getEsgRegularienEntry(id: string): Promise<EsgRegularien | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_REGULARIEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as EsgRegularien;
    return enrichLookupFields([record], 'esg_regularien')[0];
  }
  static async createEsgRegularienEntry(fields: CreateEsgRegularien) {
    return callApi('POST', `/apps/${APP_IDS.ESG_REGULARIEN}/records`, { fields: cleanFieldsForApi(fields as any, 'esg_regularien') });
  }
  static async updateEsgRegularienEntry(id: string, fields: Partial<CreateEsgRegularien>) {
    return callApi('PATCH', `/apps/${APP_IDS.ESG_REGULARIEN}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'esg_regularien') });
  }
  static async deleteEsgRegularienEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ESG_REGULARIEN}/records/${id}`);
  }

  // --- ESG_KATEGORIEN ---
  static async getEsgKategorien(): Promise<EsgKategorien[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_KATEGORIEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as EsgKategorien[];
    return enrichLookupFields(records, 'esg_kategorien');
  }
  static async getEsgKategorienEntry(id: string): Promise<EsgKategorien | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_KATEGORIEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as EsgKategorien;
    return enrichLookupFields([record], 'esg_kategorien')[0];
  }
  static async createEsgKategorienEntry(fields: CreateEsgKategorien) {
    return callApi('POST', `/apps/${APP_IDS.ESG_KATEGORIEN}/records`, { fields: cleanFieldsForApi(fields as any, 'esg_kategorien') });
  }
  static async updateEsgKategorienEntry(id: string, fields: Partial<CreateEsgKategorien>) {
    return callApi('PATCH', `/apps/${APP_IDS.ESG_KATEGORIEN}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'esg_kategorien') });
  }
  static async deleteEsgKategorienEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ESG_KATEGORIEN}/records/${id}`);
  }

  // --- ESG_DATENMELDUNGEN ---
  static async getEsgDatenmeldungen(): Promise<EsgDatenmeldungen[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_DATENMELDUNGEN}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as EsgDatenmeldungen[];
    return enrichLookupFields(records, 'esg_datenmeldungen');
  }
  static async getEsgDatenmeldungenEntry(id: string): Promise<EsgDatenmeldungen | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ESG_DATENMELDUNGEN}/records/${id}`);
    const record = { record_id: data.id, ...data } as EsgDatenmeldungen;
    return enrichLookupFields([record], 'esg_datenmeldungen')[0];
  }
  static async createEsgDatenmeldungenEntry(fields: CreateEsgDatenmeldungen) {
    return callApi('POST', `/apps/${APP_IDS.ESG_DATENMELDUNGEN}/records`, { fields: cleanFieldsForApi(fields as any, 'esg_datenmeldungen') });
  }
  static async updateEsgDatenmeldungenEntry(id: string, fields: Partial<CreateEsgDatenmeldungen>) {
    return callApi('PATCH', `/apps/${APP_IDS.ESG_DATENMELDUNGEN}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'esg_datenmeldungen') });
  }
  static async deleteEsgDatenmeldungenEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ESG_DATENMELDUNGEN}/records/${id}`);
  }

  // --- ZERTIFIKATE_&_NACHWEISE ---
  static async getZertifikateNachweise(): Promise<ZertifikateNachweise[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZERTIFIKATE_NACHWEISE}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as ZertifikateNachweise[];
    return enrichLookupFields(records, 'zertifikate_&_nachweise');
  }
  static async getZertifikateNachweiseEntry(id: string): Promise<ZertifikateNachweise | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.ZERTIFIKATE_NACHWEISE}/records/${id}`);
    const record = { record_id: data.id, ...data } as ZertifikateNachweise;
    return enrichLookupFields([record], 'zertifikate_&_nachweise')[0];
  }
  static async createZertifikateNachweiseEntry(fields: CreateZertifikateNachweise) {
    return callApi('POST', `/apps/${APP_IDS.ZERTIFIKATE_NACHWEISE}/records`, { fields: cleanFieldsForApi(fields as any, 'zertifikate_&_nachweise') });
  }
  static async updateZertifikateNachweiseEntry(id: string, fields: Partial<CreateZertifikateNachweise>) {
    return callApi('PATCH', `/apps/${APP_IDS.ZERTIFIKATE_NACHWEISE}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'zertifikate_&_nachweise') });
  }
  static async deleteZertifikateNachweiseEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.ZERTIFIKATE_NACHWEISE}/records/${id}`);
  }

  // --- AUDIT_PROTOKOLL ---
  static async getAuditProtokoll(): Promise<AuditProtokoll[]> {
    const data = await callApi('GET', `/apps/${APP_IDS.AUDIT_PROTOKOLL}/records`);
    const records = Object.entries(data).map(([id, rec]: [string, any]) => ({
      record_id: id, ...rec
    })) as AuditProtokoll[];
    return enrichLookupFields(records, 'audit_protokoll');
  }
  static async getAuditProtokollEntry(id: string): Promise<AuditProtokoll | undefined> {
    const data = await callApi('GET', `/apps/${APP_IDS.AUDIT_PROTOKOLL}/records/${id}`);
    const record = { record_id: data.id, ...data } as AuditProtokoll;
    return enrichLookupFields([record], 'audit_protokoll')[0];
  }
  static async createAuditProtokollEntry(fields: CreateAuditProtokoll) {
    return callApi('POST', `/apps/${APP_IDS.AUDIT_PROTOKOLL}/records`, { fields: cleanFieldsForApi(fields as any, 'audit_protokoll') });
  }
  static async updateAuditProtokollEntry(id: string, fields: Partial<CreateAuditProtokoll>) {
    return callApi('PATCH', `/apps/${APP_IDS.AUDIT_PROTOKOLL}/records/${id}`, { fields: cleanFieldsForApi(fields as any, 'audit_protokoll') });
  }
  static async deleteAuditProtokollEntry(id: string) {
    return callApi('DELETE', `/apps/${APP_IDS.AUDIT_PROTOKOLL}/records/${id}`);
  }

}