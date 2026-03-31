import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { EsgDatenmeldungen, ZertifikateNachweise, AuditProtokoll } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { useDashboardData } from '@/hooks/useDashboardData';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { StatusBadge } from '@/components/StatusBadge';
import { AuditProtokollDialog } from '@/components/dialogs/AuditProtokollDialog';
import { ZertifikateNachweiseDialog } from '@/components/dialogs/ZertifikateNachweiseDialog';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/formatters';
import {
  IconClipboardCheck,
  IconCircleCheck,
  IconCircleX,
  IconShieldCheck,
  IconFileText,
  IconArrowRight,
  IconPlus,
  IconRefresh,
} from '@tabler/icons-react';

const WIZARD_STEPS = [
  { label: 'Meldung wählen' },
  { label: 'Prüfen' },
  { label: 'Befund' },
  { label: 'Entscheidung' },
  { label: 'Abschluss' },
];

export default function AuditDurchfuehrenPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    esgDatenmeldungen,
    zulieferer,
    esgKategorien,
    zertifikateNachweise,
    auditProtokoll,
    loading,
    error,
    fetchAll,
    zuliefererMap,
    esgKategorienMap,
  } = useDashboardData();

  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedMeldung, setSelectedMeldung] = useState<EsgDatenmeldungen | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [auditDialogOpen, setAuditDialogOpen] = useState(false);
  const [zertDialogOpen, setZertDialogOpen] = useState(false);
  const [createdAuditId, setCreatedAuditId] = useState<string | null>(null);
  const [createdAudit, setCreatedAudit] = useState<AuditProtokoll | null>(null);
  const [decision, setDecision] = useState<'freigegeben' | 'abgelehnt' | null>(null);
  const [deciding, setDeciding] = useState(false);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Deep-link: read meldungId from URL and pre-select on mount
  useEffect(() => {
    const meldungId = searchParams.get('meldungId');
    if (meldungId && esgDatenmeldungen.length > 0 && !selectedMeldung) {
      const found = esgDatenmeldungen.find(m => m.record_id === meldungId);
      if (found) {
        setSelectedMeldung(found);
        setCurrentStep(2);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [esgDatenmeldungen]);

  // Sync step to URL
  const handleStepChange = useCallback((step: number) => {
    setCurrentStep(step);
    const params = new URLSearchParams(searchParams);
    if (step > 1) {
      params.set('step', String(step));
    } else {
      params.delete('step');
    }
    setSearchParams(params, { replace: true });
  }, [searchParams, setSearchParams]);

  // Fetch created audit when we have its ID
  useEffect(() => {
    if (!createdAuditId) return;
    setLoadingAudit(true);
    LivingAppsService.getAuditProtokollEntry(createdAuditId)
      .then(audit => { if (audit) setCreatedAudit(audit); })
      .catch(() => {})
      .finally(() => setLoadingAudit(false));
  }, [createdAuditId]);

  // Filtered meldungen for step 1
  const filteredMeldungen = useMemo(() => {
    if (showAll) return esgDatenmeldungen;
    return esgDatenmeldungen.filter(m => {
      const key = m.fields.meldung_status?.key;
      return key === 'eingereicht' || key === 'in_pruefung';
    });
  }, [esgDatenmeldungen, showAll]);

  // Nachweise for selected meldung
  const meldungNachweise = useMemo<ZertifikateNachweise[]>(() => {
    if (!selectedMeldung) return [];
    return zertifikateNachweise.filter(
      z => extractRecordId(z.fields.meldung_ref) === selectedMeldung.record_id
    );
  }, [zertifikateNachweise, selectedMeldung]);

  // Existing audit for selected meldung
  const existingAudit = useMemo<AuditProtokoll | undefined>(() => {
    if (!selectedMeldung) return undefined;
    return auditProtokoll.find(
      a => extractRecordId(a.fields.geprueft_meldung_ref) === selectedMeldung.record_id
    );
  }, [auditProtokoll, selectedMeldung]);

  async function handleSelectMeldung(id: string) {
    const found = esgDatenmeldungen.find(m => m.record_id === id);
    if (!found) return;
    setSelectedMeldung(found);
    // Update status to in_pruefung if currently eingereicht
    if (found.fields.meldung_status?.key === 'eingereicht') {
      try {
        await LivingAppsService.updateEsgDatenmeldungenEntry(id, { meldung_status: 'in_pruefung' });
        await fetchAll();
      } catch {
        // ignore
      }
    }
    handleStepChange(2);
  }

  async function handleDecision(decisionValue: 'freigegeben' | 'abgelehnt') {
    if (!selectedMeldung || deciding) return;
    setDeciding(true);
    try {
      await LivingAppsService.updateEsgDatenmeldungenEntry(
        selectedMeldung.record_id,
        { meldung_status: decisionValue }
      );
      setDecision(decisionValue);
      await fetchAll();
      setTimeout(() => handleStepChange(5), 800);
    } catch {
      // ignore
    } finally {
      setDeciding(false);
    }
  }

  function handleReset() {
    setSelectedMeldung(null);
    setCreatedAuditId(null);
    setCreatedAudit(null);
    setDecision(null);
    setDeciding(false);
    setShowAll(false);
    setAuditDialogOpen(false);
    setZertDialogOpen(false);
    handleStepChange(1);
  }

  const zuliefererName = selectedMeldung
    ? (zuliefererMap.get(extractRecordId(selectedMeldung.fields.zulieferer_ref) ?? '')?.fields.unternehmen_name ?? '—')
    : '—';

  const kategorieName = selectedMeldung
    ? (esgKategorienMap.get(extractRecordId(selectedMeldung.fields.kategorie_ref) ?? '')?.fields.kategorie_name ?? '—')
    : '—';

  // Build list props for dialogs - need full lists
  const _ = { zulieferer, esgKategorien }; // suppress unused warning - these ARE used in maps
  void _;

  return (
    <IntentWizardShell
      title="Audit durchführen"
      subtitle="Compliance-Prüfung einer ESG-Datenmeldung"
      steps={WIZARD_STEPS}
      currentStep={currentStep}
      onStepChange={handleStepChange}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >

      {/* ─── STEP 1: Meldung auswählen ─── */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-lg font-semibold">Meldung auswählen</h2>
              <p className="text-sm text-muted-foreground mt-0.5">
                Wähle eine eingereichte ESG-Datenmeldung für die Prüfung aus.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAll(v => !v)}
              className="shrink-0"
            >
              {showAll ? 'Nur offene anzeigen' : 'Alle anzeigen'}
            </Button>
          </div>

          <EntitySelectStep
            items={filteredMeldungen.map(m => ({
              id: m.record_id,
              title: m.fields.meldung_titel ?? '—',
              subtitle: [
                zuliefererMap.get(extractRecordId(m.fields.zulieferer_ref) ?? '')?.fields.unternehmen_name,
                m.fields.meldedatum ? formatDate(m.fields.meldedatum) : undefined,
              ].filter(Boolean).join(' · '),
              status: m.fields.meldung_status
                ? { key: m.fields.meldung_status.key, label: m.fields.meldung_status.label }
                : undefined,
              icon: <IconClipboardCheck size={20} className="text-primary" />,
            }))}
            onSelect={handleSelectMeldung}
            searchPlaceholder="Meldung suchen..."
            emptyIcon={<IconFileText size={32} />}
            emptyText={showAll ? 'Keine Meldungen vorhanden.' : 'Keine eingereichten oder in Prüfung befindlichen Meldungen.'}
          />
        </div>
      )}

      {/* ─── STEP 2: Daten prüfen ─── */}
      {currentStep === 2 && selectedMeldung && (
        <div className="space-y-6">
          {/* Meldung Details Card */}
          <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="p-5 border-b bg-muted/30">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <h2 className="text-xl font-bold truncate">{selectedMeldung.fields.meldung_titel ?? '—'}</h2>
                  <p className="text-sm text-muted-foreground mt-1">{zuliefererName}</p>
                </div>
                <StatusBadge
                  statusKey={selectedMeldung.fields.meldung_status?.key}
                  label={selectedMeldung.fields.meldung_status?.label}
                />
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DetailRow label="Berichtszeitraum">
                  {formatDate(selectedMeldung.fields.berichtszeitraum_von)} – {formatDate(selectedMeldung.fields.berichtszeitraum_bis)}
                </DetailRow>
                <DetailRow label="Meldedatum">
                  {formatDate(selectedMeldung.fields.meldedatum)}
                </DetailRow>
                <DetailRow label="Messwert">
                  {selectedMeldung.fields.messwert != null
                    ? `${selectedMeldung.fields.messwert} ${selectedMeldung.fields.masseinheit_meldung ?? ''}`
                    : '—'}
                </DetailRow>
                <DetailRow label="Kategorie">
                  {kategorieName}
                </DetailRow>
                <DetailRow label="Datenqualität">
                  {selectedMeldung.fields.datenqualitaet?.label ?? '—'}
                </DetailRow>
                <DetailRow label="Verantwortlicher">
                  {[
                    selectedMeldung.fields.verantwortlicher_vorname,
                    selectedMeldung.fields.verantwortlicher_nachname,
                  ].filter(Boolean).join(' ') || '—'}
                  {selectedMeldung.fields.verantwortlicher_email && (
                    <span className="block text-xs text-muted-foreground truncate">
                      {selectedMeldung.fields.verantwortlicher_email}
                    </span>
                  )}
                </DetailRow>
              </div>
              {selectedMeldung.fields.methodik && (
                <DetailRow label="Methodik">
                  <span className="text-sm">{selectedMeldung.fields.methodik}</span>
                </DetailRow>
              )}
              {selectedMeldung.fields.kommentar && (
                <DetailRow label="Kommentar">
                  <span className="text-sm">{selectedMeldung.fields.kommentar}</span>
                </DetailRow>
              )}
            </div>
          </div>

          {/* Nachweise Section */}
          <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between gap-2">
              <h3 className="font-semibold">Nachweise ({meldungNachweise.length})</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setZertDialogOpen(true)}
                className="gap-1.5"
              >
                <IconPlus size={14} />
                Nachweis hinzufügen
              </Button>
            </div>
            {meldungNachweise.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <IconFileText size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Noch keine Nachweise vorhanden.</p>
              </div>
            ) : (
              <div className="divide-y">
                {meldungNachweise.map(z => (
                  <div key={z.record_id} className="p-4 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <IconShieldCheck size={16} className="text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">{z.fields.dokument_titel ?? '—'}</p>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                        {z.fields.dokument_typ?.label && (
                          <span className="text-xs text-muted-foreground">{z.fields.dokument_typ.label}</span>
                        )}
                        {z.fields.aussteller && (
                          <span className="text-xs text-muted-foreground">{z.fields.aussteller}</span>
                        )}
                        {z.fields.zertifikat_nummer && (
                          <span className="text-xs text-muted-foreground">Nr. {z.fields.zertifikat_nummer}</span>
                        )}
                        {z.fields.ausstellungsdatum && (
                          <span className="text-xs text-muted-foreground">Ausgestellt: {formatDate(z.fields.ausstellungsdatum)}</span>
                        )}
                        {z.fields.gueltig_bis_zertifikat && (
                          <span className="text-xs text-muted-foreground">Gültig bis: {formatDate(z.fields.gueltig_bis_zertifikat)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <ZertifikateNachweiseDialog
            open={zertDialogOpen}
            onClose={() => setZertDialogOpen(false)}
            onSubmit={async (fields) => {
              await LivingAppsService.createZertifikateNachweiseEntry(fields);
              await fetchAll();
            }}
            defaultValues={{ meldung_ref: createRecordUrl(APP_IDS.ESG_DATENMELDUNGEN, selectedMeldung.record_id) }}
            esg_datenmeldungenList={esgDatenmeldungen}
            enablePhotoScan={false}
          />

          <div className="flex gap-3 flex-wrap">
            <Button variant="outline" onClick={() => handleStepChange(1)}>
              Zurück
            </Button>
            <Button onClick={() => handleStepChange(3)} className="gap-2">
              Prüfung fortsetzen
              <IconArrowRight size={16} />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STEP 3: Prüfbefund erfassen ─── */}
      {currentStep === 3 && selectedMeldung && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold">Prüfbefund erfassen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Prüfung für: <span className="font-medium text-foreground">{selectedMeldung.fields.meldung_titel ?? '—'}</span>
            </p>
          </div>

          {existingAudit && !createdAudit && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <IconRefresh size={18} className="text-amber-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-amber-800">Bereits geprüft</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Für diese Meldung existiert bereits ein Prüfprotokoll vom {formatDate(existingAudit.fields.pruef_datum)}. Du kannst trotzdem einen neuen Befund erfassen.
                </p>
              </div>
            </div>
          )}

          {!createdAudit ? (
            <div className="rounded-2xl border bg-card p-8 flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                <IconClipboardCheck size={28} className="text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-base">Prüfbefund dokumentieren</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                  Erfasse das Prüfergebnis, Feststellungen und Empfehlungen für diese Meldung.
                </p>
              </div>
              <Button onClick={() => setAuditDialogOpen(true)} className="gap-2" size="lg">
                <IconClipboardCheck size={18} />
                Prüfbefund erfassen
              </Button>
            </div>
          ) : (
            <div className="rounded-2xl border bg-card overflow-hidden">
              <div className="p-4 border-b bg-emerald-50 flex items-center gap-2">
                <IconCircleCheck size={18} className="text-emerald-600" />
                <span className="font-medium text-emerald-800 text-sm">Prüfbefund erfasst</span>
              </div>
              <div className="p-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <DetailRow label="Prüftyp">
                    {createdAudit.fields.pruef_typ?.label ?? '—'}
                  </DetailRow>
                  <DetailRow label="Prüfer">
                    {[createdAudit.fields.pruefer_vorname, createdAudit.fields.pruefer_nachname].filter(Boolean).join(' ') || '—'}
                  </DetailRow>
                  <DetailRow label="Ergebnis">
                    <StatusBadge
                      statusKey={createdAudit.fields.pruef_ergebnis?.key}
                      label={createdAudit.fields.pruef_ergebnis?.label}
                    />
                  </DetailRow>
                  <DetailRow label="Prüfdatum">
                    {formatDate(createdAudit.fields.pruef_datum)}
                  </DetailRow>
                </div>
                {createdAudit.fields.wesentliche_feststellungen && (
                  <DetailRow label="Wesentliche Feststellungen">
                    <span className="text-sm line-clamp-3">{createdAudit.fields.wesentliche_feststellungen}</span>
                  </DetailRow>
                )}
              </div>
            </div>
          )}

          <AuditProtokollDialog
            open={auditDialogOpen}
            onClose={() => setAuditDialogOpen(false)}
            onSubmit={async (fields) => {
              const response = await LivingAppsService.createAuditProtokollEntry(fields);
              const newId = Object.keys(response)[0];
              setCreatedAuditId(newId);
              setAuditDialogOpen(false);
              await fetchAll();
              handleStepChange(4);
            }}
            defaultValues={{ geprueft_meldung_ref: createRecordUrl(APP_IDS.ESG_DATENMELDUNGEN, selectedMeldung.record_id) }}
            esg_datenmeldungenList={esgDatenmeldungen}
            enablePhotoScan={false}
          />

          <div className="flex gap-3 flex-wrap">
            <Button variant="outline" onClick={() => handleStepChange(2)}>
              Zurück
            </Button>
            {createdAudit && (
              <Button onClick={() => handleStepChange(4)} className="gap-2">
                Weiter zur Entscheidung
                <IconArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ─── STEP 4: Entscheidung treffen ─── */}
      {currentStep === 4 && selectedMeldung && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-semibold">Entscheidung treffen</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Gib die finale Entscheidung für die Meldung ab.
            </p>
          </div>

          {loadingAudit && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Audit-Protokoll wird geladen...
            </div>
          )}

          {createdAudit && !loadingAudit && (
            <>
              {/* Audit result card */}
              <div className={`rounded-2xl border p-5 ${
                createdAudit.fields.pruef_ergebnis?.key === 'bestanden'
                  ? 'bg-emerald-50 border-emerald-200'
                  : createdAudit.fields.pruef_ergebnis?.key === 'bestanden_hinweise'
                  ? 'bg-amber-50 border-amber-200'
                  : createdAudit.fields.pruef_ergebnis?.key === 'nicht_bestanden'
                  ? 'bg-red-50 border-red-200'
                  : 'bg-gray-50 border-gray-200'
              }`}>
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Prüfergebnis</p>
                    <p className={`text-lg font-bold ${
                      createdAudit.fields.pruef_ergebnis?.key === 'bestanden'
                        ? 'text-emerald-700'
                        : createdAudit.fields.pruef_ergebnis?.key === 'bestanden_hinweise'
                        ? 'text-amber-700'
                        : createdAudit.fields.pruef_ergebnis?.key === 'nicht_bestanden'
                        ? 'text-red-700'
                        : 'text-gray-600'
                    }`}>
                      {createdAudit.fields.pruef_ergebnis?.label ?? 'Ausstehend'}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Prüfer: {[createdAudit.fields.pruefer_vorname, createdAudit.fields.pruefer_nachname].filter(Boolean).join(' ') || '—'}
                      {createdAudit.fields.pruefer_organisation && ` · ${createdAudit.fields.pruefer_organisation}`}
                    </p>
                  </div>
                </div>
                {createdAudit.fields.wesentliche_feststellungen && (
                  <div className="mt-3 pt-3 border-t border-current/10">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Wesentliche Feststellungen</p>
                    <p className="text-sm line-clamp-4">{createdAudit.fields.wesentliche_feststellungen}</p>
                  </div>
                )}
              </div>

              {/* Decision buttons */}
              {decision ? (
                <div className={`rounded-xl border p-4 flex items-center gap-3 ${
                  decision === 'freigegeben'
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-red-50 border-red-200'
                }`}>
                  {decision === 'freigegeben'
                    ? <IconCircleCheck size={20} className="text-emerald-600 shrink-0" />
                    : <IconCircleX size={20} className="text-red-600 shrink-0" />
                  }
                  <p className={`font-medium text-sm ${decision === 'freigegeben' ? 'text-emerald-800' : 'text-red-800'}`}>
                    {decision === 'freigegeben' ? 'Meldung wurde freigegeben.' : 'Meldung wurde abgelehnt.'}
                    {' '}Weiterleitung...
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-medium">Deine Entscheidung:</p>
                  <div className="flex gap-3 flex-wrap">
                    {(createdAudit.fields.pruef_ergebnis?.key === 'bestanden' ||
                      createdAudit.fields.pruef_ergebnis?.key === 'bestanden_hinweise' ||
                      createdAudit.fields.pruef_ergebnis?.key === 'ausstehend') && (
                      <Button
                        onClick={() => handleDecision('freigegeben')}
                        disabled={deciding}
                        className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <IconCircleCheck size={16} />
                        Freigeben
                      </Button>
                    )}
                    {(createdAudit.fields.pruef_ergebnis?.key === 'nicht_bestanden' ||
                      createdAudit.fields.pruef_ergebnis?.key === 'ausstehend') && (
                      <Button
                        onClick={() => handleDecision('abgelehnt')}
                        disabled={deciding}
                        variant="destructive"
                        className="gap-2"
                      >
                        <IconCircleX size={16} />
                        Ablehnen
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {!createdAudit && !loadingAudit && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              Bitte erfasse zuerst einen Prüfbefund in Schritt 3, bevor du eine Entscheidung triffst.
            </div>
          )}

          <div className="flex gap-3 flex-wrap">
            <Button variant="outline" onClick={() => handleStepChange(3)}>
              Zurück
            </Button>
            {decision && (
              <Button onClick={() => handleStepChange(5)} className="gap-2">
                Weiter zum Abschluss
                <IconArrowRight size={16} />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ─── STEP 5: Abschluss ─── */}
      {currentStep === 5 && selectedMeldung && (
        <div className="space-y-6">
          {/* Result banner */}
          <div className={`rounded-2xl p-6 flex items-center gap-4 ${
            decision === 'freigegeben'
              ? 'bg-emerald-600 text-white'
              : decision === 'abgelehnt'
              ? 'bg-red-600 text-white'
              : 'bg-gray-600 text-white'
          }`}>
            {decision === 'freigegeben'
              ? <IconCircleCheck size={40} stroke={1.5} className="shrink-0" />
              : <IconCircleX size={40} stroke={1.5} className="shrink-0" />
            }
            <div>
              <h2 className="text-xl font-bold">
                {decision === 'freigegeben' ? 'Meldung freigegeben' : decision === 'abgelehnt' ? 'Meldung abgelehnt' : 'Audit abgeschlossen'}
              </h2>
              <p className="text-sm opacity-80 mt-0.5">
                {decision === 'freigegeben'
                  ? 'Die ESG-Datenmeldung wurde erfolgreich geprüft und freigegeben.'
                  : decision === 'abgelehnt'
                  ? 'Die ESG-Datenmeldung wurde abgelehnt. Der Zulieferer muss die Daten korrigieren.'
                  : 'Die Prüfung wurde abgeschlossen.'}
              </p>
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="font-semibold">Zusammenfassung</h3>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DetailRow label="Meldung">
                  <span className="font-medium">{selectedMeldung.fields.meldung_titel ?? '—'}</span>
                </DetailRow>
                <DetailRow label="Zulieferer">
                  {zuliefererName}
                </DetailRow>
                <DetailRow label="Status">
                  <StatusBadge
                    statusKey={decision ?? selectedMeldung.fields.meldung_status?.key}
                    label={
                      decision === 'freigegeben' ? 'Freigegeben'
                      : decision === 'abgelehnt' ? 'Abgelehnt'
                      : selectedMeldung.fields.meldung_status?.label
                    }
                  />
                </DetailRow>
                {createdAudit && (
                  <>
                    <DetailRow label="Prüfer">
                      {[createdAudit.fields.pruefer_vorname, createdAudit.fields.pruefer_nachname].filter(Boolean).join(' ') || '—'}
                    </DetailRow>
                    {createdAudit.fields.pruefer_organisation && (
                      <DetailRow label="Organisation">
                        {createdAudit.fields.pruefer_organisation}
                      </DetailRow>
                    )}
                    <DetailRow label="Prüfdatum">
                      {formatDate(createdAudit.fields.pruef_datum)}
                    </DetailRow>
                  </>
                )}
              </div>
              {createdAudit?.fields.wesentliche_feststellungen && (
                <DetailRow label="Wesentliche Feststellungen">
                  <span className="text-sm">{createdAudit.fields.wesentliche_feststellungen}</span>
                </DetailRow>
              )}
              {createdAudit?.fields.empfehlungen && (
                <DetailRow label="Empfehlungen">
                  <span className="text-sm">{createdAudit.fields.empfehlungen}</span>
                </DetailRow>
              )}
              {createdAudit?.fields.nachfrist && (
                <DetailRow label="Nachfrist">
                  {formatDate(createdAudit.fields.nachfrist)}
                </DetailRow>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <a href="#/esg-datenmeldungen">
              <Button variant="outline" className="gap-2">
                <IconFileText size={16} />
                Zur Meldungsübersicht
              </Button>
            </a>
            <a href="#/audit-protokoll">
              <Button variant="outline" className="gap-2">
                <IconClipboardCheck size={16} />
                Zum Audit-Protokoll
              </Button>
            </a>
            <Button onClick={handleReset} className="gap-2">
              <IconRefresh size={16} />
              Neues Audit starten
            </Button>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}

// ── Helper component for label/value rows ──
function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{label}</p>
      <div className="text-sm text-foreground min-w-0">{children}</div>
    </div>
  );
}
