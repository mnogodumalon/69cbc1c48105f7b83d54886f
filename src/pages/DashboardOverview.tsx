import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichEsgDatenmeldungen, enrichAuditProtokoll } from '@/lib/enrich';
import type { EnrichedEsgDatenmeldungen } from '@/types/enriched';
import type { EsgKategorien } from '@/types/app';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { EsgDatenmeldungenDialog } from '@/components/dialogs/EsgDatenmeldungenDialog';
import {
  IconAlertCircle, IconPlus, IconPencil, IconTrash,
  IconBuilding, IconBook, IconClipboardList, IconTag,
  IconLeaf, IconUsers, IconScale,
  IconRocket, IconChevronRight, IconClipboardData, IconShieldCheck,
} from '@tabler/icons-react';

const PIPELINE = [
  { key: 'entwurf', label: 'Entwurf', borderColor: 'border-t-gray-400', countClass: 'bg-gray-100 text-gray-700' },
  { key: 'eingereicht', label: 'Eingereicht', borderColor: 'border-t-blue-500', countClass: 'bg-blue-100 text-blue-700' },
  { key: 'in_pruefung', label: 'In Prüfung', borderColor: 'border-t-amber-500', countClass: 'bg-amber-100 text-amber-700' },
  { key: 'freigegeben', label: 'Freigegeben', borderColor: 'border-t-emerald-500', countClass: 'bg-emerald-100 text-emerald-700' },
  { key: 'abgelehnt', label: 'Abgelehnt', borderColor: 'border-t-red-500', countClass: 'bg-red-100 text-red-700' },
] as const;

const ESG_DIMS = [
  {
    key: 'environmental', label: 'Environmental', shortLabel: 'E',
    Icon: IconLeaf, bg: 'bg-emerald-50', text: 'text-emerald-700',
    border: 'border-emerald-200', bar: 'bg-emerald-500',
  },
  {
    key: 'social', label: 'Social', shortLabel: 'S',
    Icon: IconUsers, bg: 'bg-amber-50', text: 'text-amber-700',
    border: 'border-amber-200', bar: 'bg-amber-500',
  },
  {
    key: 'governance', label: 'Governance', shortLabel: 'G',
    Icon: IconScale, bg: 'bg-indigo-50', text: 'text-indigo-700',
    border: 'border-indigo-200', bar: 'bg-indigo-500',
  },
];

const AUDIT_RESULT_COLORS: Record<string, string> = {
  bestanden: 'bg-emerald-100 text-emerald-700',
  bestanden_hinweise: 'bg-amber-100 text-amber-700',
  nicht_bestanden: 'bg-red-100 text-red-700',
  ausstehend: 'bg-gray-100 text-gray-600',
};

export default function DashboardOverview() {
  const {
    zulieferer, esgRegularien, esgKategorien, esgDatenmeldungen, auditProtokoll,
    zuliefererMap, esgKategorienMap, esgRegularienMap, esgDatenmeldungenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  // All hooks before early returns
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<EnrichedEsgDatenmeldungen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const enrichedDatenmeldungen = useMemo(
    () => enrichEsgDatenmeldungen(esgDatenmeldungen, { zuliefererMap, esgKategorienMap, esgRegularienMap }),
    [esgDatenmeldungen, zuliefererMap, esgKategorienMap, esgRegularienMap]
  );

  const enrichedAudits = useMemo(
    () => enrichAuditProtokoll(auditProtokoll, { esgDatenmeldungenMap }),
    [auditProtokoll, esgDatenmeldungenMap]
  );

  const kanbanGroups = useMemo(() => {
    const groups: Record<string, EnrichedEsgDatenmeldungen[]> = {};
    PIPELINE.forEach(col => { groups[col.key] = []; });
    enrichedDatenmeldungen.forEach(m => {
      const key = m.fields.meldung_status?.key ?? 'entwurf';
      if (groups[key]) {
        groups[key].push(m);
      } else {
        groups['entwurf'].push(m);
      }
    });
    return groups;
  }, [enrichedDatenmeldungen]);

  const stats = useMemo(() => ({
    zuliefererCount: zulieferer.length,
    aktivRegularien: esgRegularien.filter(r => r.fields.status?.key === 'aktiv').length,
    offeneMeldungen: esgDatenmeldungen.filter(m =>
      m.fields.meldung_status?.key !== 'freigegeben' && m.fields.meldung_status?.key !== 'abgelehnt'
    ).length,
    aktivKategorien: esgKategorien.filter(k => k.fields.kategorie_aktiv).length,
  }), [zulieferer, esgRegularien, esgDatenmeldungen, esgKategorien]);

  const dimGroups = useMemo(() => {
    const groups: Record<string, EsgKategorien[]> = { environmental: [], social: [], governance: [] };
    esgKategorien.forEach(k => {
      const key = k.fields.esg_dimension?.key;
      if (key && groups[key]) groups[key].push(k);
    });
    return groups;
  }, [esgKategorien]);

  // Early returns after all hooks
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const recentAudits = [...enrichedAudits].reverse().slice(0, 5);

  const openCreate = () => { setEditRecord(null); setDialogOpen(true); };
  const openEdit = (m: EnrichedEsgDatenmeldungen) => { setEditRecord(m); setDialogOpen(true); };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteEsgDatenmeldungenEntry(deleteTarget);
    setDeleteTarget(null);
    fetchAll();
  };

  return (
    <div className="space-y-6">
      {/* Workflows */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <IconRocket size={18} className="text-primary" />
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wide">Workflows</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="#/intents/esg-daten-melden"
            className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border-l-4 border-l-primary flex items-center gap-4 group"
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <IconClipboardData size={20} className="text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">ESG-Daten melden</p>
              <p className="text-xs text-muted-foreground mt-0.5">Zulieferer auswählen, Messwerte erfassen und Nachweise einreichen</p>
            </div>
            <IconChevronRight size={16} className="text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
          </a>
          <a
            href="#/intents/audit-durchfuehren"
            className="bg-card border border-border rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow border-l-4 border-l-primary flex items-center gap-4 group"
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <IconShieldCheck size={20} className="text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">Compliance-Audit durchführen</p>
              <p className="text-xs text-muted-foreground mt-0.5">Eingereichte Meldungen prüfen, Befund erfassen und freigeben</p>
            </div>
            <IconChevronRight size={16} className="text-muted-foreground shrink-0 group-hover:text-primary transition-colors" />
          </a>
        </div>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Compliance-Übersicht</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            ESG-Datenmeldungen und Compliance-Status im Überblick
          </p>
        </div>
        <Button onClick={openCreate} size="sm">
          <IconPlus size={16} className="shrink-0 mr-1.5" />
          Neue Meldung
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Zulieferer"
          value={String(stats.zuliefererCount)}
          description="Registriert"
          icon={<IconBuilding size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Regularien"
          value={String(stats.aktivRegularien)}
          description="Aktiv"
          icon={<IconBook size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Meldungen"
          value={String(stats.offeneMeldungen)}
          description="In Bearbeitung"
          icon={<IconClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kategorien"
          value={String(stats.aktivKategorien)}
          description="Aktiv"
          icon={<IconTag size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Compliance Pipeline (Kanban) */}
      <div className="bg-card border border-border rounded-2xl p-5 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground">Compliance-Pipeline</h2>
          <span className="text-xs text-muted-foreground">
            {enrichedDatenmeldungen.length} Meldungen gesamt
          </span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {PIPELINE.map(col => (
            <div
              key={col.key}
              className={`flex-shrink-0 w-52 sm:w-60 bg-muted/40 rounded-xl p-3 border-t-2 ${col.borderColor}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {col.label}
                </span>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${col.countClass}`}>
                  {kanbanGroups[col.key]?.length ?? 0}
                </span>
              </div>

              <div className="space-y-2">
                {(kanbanGroups[col.key] ?? []).map(m => (
                  <div
                    key={m.record_id}
                    className="bg-card border border-border rounded-lg p-3 shadow-sm hover:shadow transition-shadow"
                  >
                    <div className="flex items-start gap-1 justify-between mb-1">
                      <p className="text-xs font-semibold text-foreground leading-snug truncate min-w-0">
                        {m.fields.meldung_titel || '—'}
                      </p>
                      <div className="flex gap-0.5 shrink-0">
                        <button
                          onClick={() => openEdit(m)}
                          className="p-1 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                          title="Bearbeiten"
                        >
                          <IconPencil size={12} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(m.record_id)}
                          className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                          title="Löschen"
                        >
                          <IconTrash size={12} />
                        </button>
                      </div>
                    </div>
                    {m.zulieferer_refName && (
                      <p className="text-xs text-muted-foreground truncate">{m.zulieferer_refName}</p>
                    )}
                    {m.fields.messwert != null && (
                      <p className="text-xs font-medium text-foreground mt-1.5">
                        {m.fields.messwert} {m.fields.masseinheit_meldung ?? ''}
                      </p>
                    )}
                    {m.fields.meldedatum && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(m.fields.meldedatum)}
                      </p>
                    )}
                  </div>
                ))}

                {(kanbanGroups[col.key]?.length ?? 0) === 0 && (
                  <p className="text-center text-xs text-muted-foreground py-3">Leer</p>
                )}

                <button
                  onClick={openCreate}
                  className="w-full flex items-center justify-center gap-1 py-2 rounded-lg border border-dashed border-border/60 text-muted-foreground hover:border-primary hover:text-primary transition-colors text-xs mt-1"
                >
                  <IconPlus size={11} />
                  Hinzufügen
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Row: ESG Dimensions + Recent Audits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ESG Dimensions */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <h2 className="text-base font-semibold text-foreground mb-4">ESG-Dimensionen</h2>
          <div className="space-y-3">
            {ESG_DIMS.map(dim => {
              const cats = dimGroups[dim.key] ?? [];
              const active = cats.filter(c => c.fields.kategorie_aktiv).length;
              const pct = cats.length > 0 ? Math.round((active / cats.length) * 100) : 0;
              return (
                <div
                  key={dim.key}
                  className={`flex items-center gap-3 p-3.5 rounded-xl ${dim.bg} border ${dim.border}`}
                >
                  <div className="w-9 h-9 rounded-lg bg-white/70 flex items-center justify-center shrink-0">
                    <dim.Icon size={18} className={dim.text} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${dim.text}`}>{dim.label}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="h-1.5 flex-1 bg-white/60 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${dim.bar} transition-all`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {active}/{cats.length} aktiv
                      </span>
                    </div>
                  </div>
                  <div className={`text-2xl font-black ${dim.text} opacity-30 shrink-0 select-none`}>
                    {dim.shortLabel}
                  </div>
                </div>
              );
            })}
            {esgKategorien.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">
                Keine Kategorien vorhanden
              </p>
            )}
          </div>
        </div>

        {/* Recent Audits */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <h2 className="text-base font-semibold text-foreground mb-4">Aktuelle Prüfungen</h2>
          {recentAudits.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2">
              <p className="text-sm text-muted-foreground">Keine Prüfungen vorhanden</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentAudits.map(a => (
                <div
                  key={a.record_id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 border border-border/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {a.geprueft_meldung_refName || 'Unbekannte Meldung'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {a.fields.pruef_datum ? formatDate(a.fields.pruef_datum) : '—'}
                      {a.fields.pruefer_organisation ? ` · ${a.fields.pruefer_organisation}` : ''}
                    </p>
                  </div>
                  {a.fields.pruef_ergebnis && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${
                        AUDIT_RESULT_COLORS[a.fields.pruef_ergebnis.key] ?? 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {a.fields.pruef_ergebnis.label}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <EsgDatenmeldungenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateEsgDatenmeldungenEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createEsgDatenmeldungenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        zuliefererList={zulieferer}
        esg_kategorienList={esgKategorien}
        esg_regularienList={esgRegularien}
        enablePhotoScan={AI_PHOTO_SCAN['EsgDatenmeldungen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Meldung löschen"
        description="Möchtest du diese ESG-Datenmeldung wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
