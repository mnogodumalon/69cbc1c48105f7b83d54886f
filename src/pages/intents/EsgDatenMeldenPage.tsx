import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Zulieferer, EsgKategorien, EsgRegularien, EsgDatenmeldungen, ZertifikateNachweise } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { StatusBadge } from '@/components/StatusBadge';
import { ZuliefererDialog } from '@/components/dialogs/ZuliefererDialog';
import { EsgKategorienDialog } from '@/components/dialogs/EsgKategorienDialog';
import { EsgRegularienDialog } from '@/components/dialogs/EsgRegularienDialog';
import { EsgDatenmeldungenDialog } from '@/components/dialogs/EsgDatenmeldungenDialog';
import { ZertifikateNachweiseDialog } from '@/components/dialogs/ZertifikateNachweiseDialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  IconBuilding,
  IconLeaf,
  IconPlus,
  IconCheck,
  IconUpload,
  IconSend,
  IconFileText,
  IconChevronLeft,
  IconChevronRight,
  IconRefresh,
} from '@tabler/icons-react';

const WIZARD_STEPS = [
  { label: 'Zulieferer' },
  { label: 'Kategorie' },
  { label: 'Messdaten' },
  { label: 'Nachweise' },
  { label: 'Einreichen' },
];

export default function EsgDatenMeldenPage() {
  const [searchParams] = useSearchParams();

  // Step (1-indexed to match IntentWizardShell)
  const initialStep = (() => {
    const s = parseInt(searchParams.get('step') ?? '', 10);
    if (s >= 1 && s <= 5) return s;
    return 1;
  })();
  const [currentStep, setCurrentStep] = useState(initialStep);

  // Data
  const [zulieferer, setZulieferer] = useState<Zulieferer[]>([]);
  const [esgKategorien, setEsgKategorien] = useState<EsgKategorien[]>([]);
  const [esgRegularien, setEsgRegularien] = useState<EsgRegularien[]>([]);
  const [esgDatenmeldungen, setEsgDatenmeldungen] = useState<EsgDatenmeldungen[]>([]);
  const [zertifikate, setZertifikate] = useState<ZertifikateNachweise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Wizard state
  const [selectedZulieferer, setSelectedZulieferer] = useState<Zulieferer | null>(null);
  const [selectedKategorie, setSelectedKategorie] = useState<EsgKategorien | null>(null);
  const [selectedRegularienIds, setSelectedRegularienIds] = useState<string[]>([]);
  const [createdMeldungId, setCreatedMeldungId] = useState<string | null>(null);

  // Dialog open states
  const [zuliefererDialogOpen, setZuliefererDialogOpen] = useState(false);
  const [kategorieDialogOpen, setKategorieDialogOpen] = useState(false);
  const [regularienDialogOpen, setRegularienDialogOpen] = useState(false);
  const [meldungDialogOpen, setMeldungDialogOpen] = useState(false);
  const [zertDialogOpen, setZertDialogOpen] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [z, k, r, d, zn] = await Promise.all([
        LivingAppsService.getZulieferer(),
        LivingAppsService.getEsgKategorien(),
        LivingAppsService.getEsgRegularien(),
        LivingAppsService.getEsgDatenmeldungen(),
        LivingAppsService.getZertifikateNachweise(),
      ]);
      setZulieferer(z);
      setEsgKategorien(k);
      setEsgRegularien(r);
      setEsgDatenmeldungen(d);
      setZertifikate(zn);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Auto-select zulieferer from URL param
  useEffect(() => {
    const zuliefererId = searchParams.get('zuliefererId');
    if (zuliefererId && zulieferer.length > 0 && !selectedZulieferer) {
      const found = zulieferer.find(z => z.record_id === zuliefererId);
      if (found) {
        setSelectedZulieferer(found);
        setCurrentStep(2);
      }
    }
  }, [zulieferer, searchParams, selectedZulieferer]);

  const handleZuliefererSelect = (id: string) => {
    const found = zulieferer.find(z => z.record_id === id);
    if (found) {
      setSelectedZulieferer(found);
      setCurrentStep(2);
    }
  };

  const handleKategorieSelect = (id: string) => {
    const found = esgKategorien.find(k => k.record_id === id);
    if (found) {
      setSelectedKategorie(found);
    }
  };

  const toggleRegulierung = (id: string) => {
    setSelectedRegularienIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleMeldungSubmit = async (fields: EsgDatenmeldungen['fields']) => {
    const response = await LivingAppsService.createEsgDatenmeldungenEntry(fields);
    const newId = Object.keys(response)[0];
    setCreatedMeldungId(newId);
    await fetchAll();
    setCurrentStep(4);
  };

  const handleZertSubmit = async (fields: ZertifikateNachweise['fields']) => {
    await LivingAppsService.createZertifikateNachweiseEntry(fields);
    await fetchAll();
  };

  const handleEinreichen = async () => {
    if (!createdMeldungId) return;
    try {
      setSubmitting(true);
      await LivingAppsService.updateEsgDatenmeldungenEntry(createdMeldungId, {
        meldung_status: 'eingereicht',
      });
      await fetchAll();
      setSubmitted(true);
    } catch (e) {
      alert(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const resetWizard = () => {
    setSelectedZulieferer(null);
    setSelectedKategorie(null);
    setSelectedRegularienIds([]);
    setCreatedMeldungId(null);
    setSubmitted(false);
    setCurrentStep(1);
  };

  // Derived data
  const linkedZertifikate = createdMeldungId
    ? zertifikate.filter(z => extractRecordId(z.fields.meldung_ref) === createdMeldungId)
    : [];

  const createdMeldung = createdMeldungId
    ? esgDatenmeldungen.find(d => d.record_id === createdMeldungId) ?? null
    : null;

  const isAlreadySubmitted =
    createdMeldung?.fields.meldung_status?.key === 'eingereicht';

  return (
    <div className="p-4 sm:p-6">
      <IntentWizardShell
        title="ESG-Daten melden"
        subtitle="Reiche ESG-Messdaten deines Zulieferers ein"
        steps={WIZARD_STEPS}
        currentStep={currentStep}
        onStepChange={setCurrentStep}
        loading={loading}
        error={error}
        onRetry={fetchAll}
      >
        {/* STEP 1: Zulieferer auswählen */}
        {currentStep === 1 && (
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold mb-1">Zulieferer auswählen</h2>
              <p className="text-sm text-muted-foreground">
                Wähle den Zulieferer aus, für den du ESG-Daten melden möchtest.
              </p>
            </div>
            <EntitySelectStep
              items={zulieferer.map(z => ({
                id: z.record_id,
                title: z.fields.unternehmen_name ?? '—',
                subtitle:
                  (z.fields.branche?.label ?? '') +
                  (z.fields.branche?.label && z.fields.lieferanten_klassifikation?.label ? ' · ' : '') +
                  (z.fields.lieferanten_klassifikation?.label ?? ''),
                status: z.fields.land
                  ? { key: 'aktiv', label: z.fields.land }
                  : undefined,
                icon: <IconBuilding size={18} className="text-primary" />,
              }))}
              onSelect={handleZuliefererSelect}
              searchPlaceholder="Zulieferer suchen..."
              emptyIcon={<IconBuilding size={32} />}
              emptyText="Noch kein Zulieferer vorhanden."
              createLabel="Neu anlegen"
              onCreateNew={() => setZuliefererDialogOpen(true)}
              createDialog={
                <ZuliefererDialog
                  open={zuliefererDialogOpen}
                  onClose={() => setZuliefererDialogOpen(false)}
                  onSubmit={async (fields) => {
                    const response = await LivingAppsService.createZuliefererEntry(fields);
                    const newId = Object.keys(response)[0];
                    await fetchAll();
                    const fresh = (await LivingAppsService.getZulieferer()).find(z => z.record_id === newId);
                    if (fresh) {
                      setSelectedZulieferer(fresh);
                      setZuliefererDialogOpen(false);
                      setCurrentStep(2);
                    }
                  }}
                  defaultValues={undefined}
                  enablePhotoScan={false}
                  enablePhotoLocation={false}
                />
              }
            />
          </div>
        )}

        {/* STEP 2: ESG-Kategorie wählen */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">ESG-Kategorie wählen</h2>
              <p className="text-sm text-muted-foreground">
                Wähle die ESG-Kategorie für die Meldung von{' '}
                <span className="font-medium text-foreground">
                  {selectedZulieferer?.fields.unternehmen_name ?? '—'}
                </span>
                .
              </p>
            </div>

            <EntitySelectStep
              items={esgKategorien.map(k => ({
                id: k.record_id,
                title: k.fields.kategorie_name ?? '—',
                subtitle:
                  (k.fields.esg_dimension?.label ?? '') +
                  (k.fields.esg_dimension?.label && k.fields.masseinheit ? ' · ' : '') +
                  (k.fields.masseinheit ?? ''),
                status: k.fields.kategorie_aktiv
                  ? { key: 'aktiv', label: 'Aktiv' }
                  : { key: 'inaktiv', label: 'Inaktiv' },
                icon: <IconLeaf size={18} className="text-primary" />,
              }))}
              onSelect={handleKategorieSelect}
              searchPlaceholder="Kategorie suchen..."
              emptyIcon={<IconLeaf size={32} />}
              emptyText="Noch keine Kategorie vorhanden."
              createLabel="Neue Kategorie"
              onCreateNew={() => setKategorieDialogOpen(true)}
              createDialog={
                <EsgKategorienDialog
                  open={kategorieDialogOpen}
                  onClose={() => setKategorieDialogOpen(false)}
                  onSubmit={async (fields) => {
                    const response = await LivingAppsService.createEsgKategorienEntry(fields);
                    const newId = Object.keys(response)[0];
                    await fetchAll();
                    const fresh = (await LivingAppsService.getEsgKategorien()).find(k => k.record_id === newId);
                    if (fresh) {
                      setSelectedKategorie(fresh);
                      setKategorieDialogOpen(false);
                    }
                  }}
                  defaultValues={undefined}
                  enablePhotoScan={false}
                  enablePhotoLocation={false}
                />
              }
            />

            {/* Geltende Regularien */}
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Geltende Regularien</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Wähle alle Regularien aus, die für diese Meldung gelten.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRegularienDialogOpen(true)}
                  className="gap-1.5 shrink-0"
                >
                  <IconPlus size={14} />
                  Neue Regulierung
                </Button>
              </div>

              <div className="space-y-2 rounded-xl border bg-card p-3 overflow-hidden">
                {esgRegularien.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Noch keine Regularien vorhanden.
                  </p>
                ) : (
                  esgRegularien.map(r => (
                    <label
                      key={r.record_id}
                      className="flex items-start gap-3 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                    >
                      <Checkbox
                        id={`reg-${r.record_id}`}
                        checked={selectedRegularienIds.includes(r.record_id)}
                        onCheckedChange={() => toggleRegulierung(r.record_id)}
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium block truncate">
                          {r.fields.regulierung_name ?? '—'}
                        </span>
                        {r.fields.regulierung_kuerzel && (
                          <span className="text-xs text-muted-foreground">
                            {r.fields.regulierung_kuerzel}
                          </span>
                        )}
                      </div>
                    </label>
                  ))
                )}
              </div>

              <EsgRegularienDialog
                open={regularienDialogOpen}
                onClose={() => setRegularienDialogOpen(false)}
                onSubmit={async (fields) => {
                  const response = await LivingAppsService.createEsgRegularienEntry(fields);
                  const newId = Object.keys(response)[0];
                  await fetchAll();
                  setSelectedRegularienIds(prev => [...prev, newId]);
                  setRegularienDialogOpen(false);
                }}
                defaultValues={undefined}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />
            </div>

            {/* Navigation */}
            <div className="flex gap-3 justify-between pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(1)} className="gap-1.5">
                <IconChevronLeft size={16} />
                Zurück
              </Button>
              <Button
                onClick={() => setCurrentStep(3)}
                disabled={!selectedKategorie}
                className="gap-1.5"
              >
                Weiter
                <IconChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}

        {/* STEP 3: Messdaten erfassen */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Messdaten erfassen</h2>
              <p className="text-sm text-muted-foreground">
                Trage die Messwerte für die ausgewählte Kategorie ein.
              </p>
            </div>

            {/* Summary card */}
            <div className="rounded-xl border bg-card p-4 space-y-3 overflow-hidden">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Zusammenfassung
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <IconBuilding size={16} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Zulieferer</p>
                    <p className="text-sm font-medium truncate">
                      {selectedZulieferer?.fields.unternehmen_name ?? '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <IconLeaf size={16} className="text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Kategorie</p>
                    <p className="text-sm font-medium truncate">
                      {selectedKategorie?.fields.kategorie_name ?? '—'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {selectedKategorie?.fields.esg_dimension?.label ?? ''}
                    </p>
                  </div>
                </div>
              </div>
              {selectedKategorie?.fields.zielwert != null && (
                <div className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Zielwert: </span>
                  <span className="font-semibold">
                    {selectedKategorie.fields.zielwert}{' '}
                    {selectedKategorie.fields.masseinheit ?? ''}
                  </span>
                </div>
              )}
            </div>

            {createdMeldungId && createdMeldung ? (
              /* Already created — show details */
              <div className="rounded-xl border bg-card p-4 space-y-3 overflow-hidden">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <IconCheck size={16} className="text-green-700" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Messdaten bereits erfasst</p>
                    <p className="text-xs text-muted-foreground">
                      {createdMeldung.fields.meldung_titel ?? `Meldung ${createdMeldungId.slice(-6)}`}
                    </p>
                  </div>
                </div>
                {createdMeldung.fields.messwert != null && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Messwert: </span>
                    <span className="font-semibold">
                      {createdMeldung.fields.messwert}{' '}
                      {createdMeldung.fields.masseinheit_meldung ?? selectedKategorie?.fields.masseinheit ?? ''}
                    </span>
                  </div>
                )}
                <div className="flex gap-3 pt-1">
                  <Button variant="outline" size="sm" onClick={() => setCreatedMeldungId(null)} className="gap-1.5">
                    <IconRefresh size={14} />
                    Neue Meldung
                  </Button>
                  <Button size="sm" onClick={() => setCurrentStep(4)} className="gap-1.5">
                    Weiter
                    <IconChevronRight size={14} />
                  </Button>
                </div>
              </div>
            ) : (
              /* Not yet created */
              <div className="flex flex-col items-center gap-4 py-6 rounded-xl border border-dashed bg-muted/30">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <IconFileText size={22} className="text-primary" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium">Noch keine Messdaten erfasst</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Klicke auf den Button, um die Messdaten einzutragen.
                  </p>
                </div>
                <Button onClick={() => setMeldungDialogOpen(true)} className="gap-1.5">
                  <IconFileText size={16} />
                  Messdaten erfassen
                </Button>
              </div>
            )}

            <EsgDatenmeldungenDialog
              open={meldungDialogOpen}
              onClose={() => setMeldungDialogOpen(false)}
              onSubmit={handleMeldungSubmit}
              defaultValues={
                selectedZulieferer && selectedKategorie
                  ? {
                      zulieferer_ref: createRecordUrl(APP_IDS.ZULIEFERER, selectedZulieferer.record_id),
                      kategorie_ref: createRecordUrl(APP_IDS.ESG_KATEGORIEN, selectedKategorie.record_id),
                      regularien_ref: selectedRegularienIds.map(id =>
                        createRecordUrl(APP_IDS.ESG_REGULARIEN, id)
                      ).join(','),
                    }
                  : undefined
              }
              zuliefererList={zulieferer}
              esg_kategorienList={esgKategorien}
              esg_regularienList={esgRegularien}
              enablePhotoScan={false}
              enablePhotoLocation={false}
            />

            {/* Navigation */}
            <div className="flex gap-3 justify-between pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(2)} className="gap-1.5">
                <IconChevronLeft size={16} />
                Zurück
              </Button>
              {createdMeldungId && (
                <Button onClick={() => setCurrentStep(4)} className="gap-1.5">
                  Weiter
                  <IconChevronRight size={16} />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Nachweise hinzufügen */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold mb-1">Nachweise hinzufügen</h2>
              <p className="text-sm text-muted-foreground">
                Lade Zertifikate und Nachweise hoch, die deine Messdaten belegen.
              </p>
            </div>

            {/* Existing certificates */}
            <div className="space-y-2">
              {linkedZertifikate.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-8 rounded-xl border border-dashed bg-muted/30 text-center">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <IconUpload size={18} className="text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Noch keine Nachweise hochgeladen.
                  </p>
                </div>
              ) : (
                linkedZertifikate.map(z => (
                  <div
                    key={z.record_id}
                    className="flex items-center gap-3 p-4 rounded-xl border bg-card overflow-hidden"
                  >
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <IconFileText size={16} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {z.fields.dokument_titel ?? '—'}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {z.fields.dokument_typ?.label ?? ''}
                        {z.fields.dokument_typ?.label && z.fields.ausstellungsdatum ? ' · ' : ''}
                        {z.fields.ausstellungsdatum ?? ''}
                      </p>
                    </div>
                    <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                      <IconCheck size={12} className="text-green-700" />
                    </div>
                  </div>
                ))
              )}
            </div>

            <Button
              variant="outline"
              onClick={() => setZertDialogOpen(true)}
              className="w-full gap-2"
            >
              <IconPlus size={16} />
              Nachweis hinzufügen
            </Button>

            {createdMeldungId && (
              <ZertifikateNachweiseDialog
                open={zertDialogOpen}
                onClose={() => setZertDialogOpen(false)}
                onSubmit={handleZertSubmit}
                defaultValues={{
                  meldung_ref: createRecordUrl(APP_IDS.ESG_DATENMELDUNGEN, createdMeldungId),
                }}
                esg_datenmeldungenList={esgDatenmeldungen}
                enablePhotoScan={false}
                enablePhotoLocation={false}
              />
            )}

            {/* Navigation */}
            <div className="flex gap-3 justify-between pt-2">
              <Button variant="outline" onClick={() => setCurrentStep(3)} className="gap-1.5">
                <IconChevronLeft size={16} />
                Zurück
              </Button>
              <div className="flex gap-2">
                {linkedZertifikate.length === 0 && (
                  <Button
                    variant="ghost"
                    onClick={() => setCurrentStep(5)}
                    className="text-muted-foreground text-sm"
                  >
                    Weiter (ohne Nachweise)
                  </Button>
                )}
                <Button onClick={() => setCurrentStep(5)} className="gap-1.5">
                  Weiter
                  <IconChevronRight size={16} />
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Meldung einreichen */}
        {currentStep === 5 && (
          <div className="space-y-6">
            {submitted || isAlreadySubmitted ? (
              /* Success state */
              <div className="flex flex-col items-center gap-5 py-10 text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                  <IconCheck size={32} className="text-green-600" />
                </div>
                <div>
                  <h2 className="text-xl font-bold mb-1">Meldung erfolgreich eingereicht!</h2>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Die ESG-Datenmeldung für{' '}
                    <span className="font-medium text-foreground">
                      {selectedZulieferer?.fields.unternehmen_name ?? '—'}
                    </span>{' '}
                    wurde eingereicht und wird nun geprüft.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <a href="#/esg-datenmeldungen">
                    <Button variant="outline" className="gap-1.5 w-full sm:w-auto">
                      <IconFileText size={16} />
                      Übersicht öffnen
                    </Button>
                  </a>
                  <Button onClick={resetWizard} className="gap-1.5 w-full sm:w-auto">
                    <IconPlus size={16} />
                    Neue Meldung starten
                  </Button>
                </div>
              </div>
            ) : (
              /* Review + submit state */
              <>
                <div>
                  <h2 className="text-lg font-semibold mb-1">Meldung einreichen</h2>
                  <p className="text-sm text-muted-foreground">
                    Überprüfe alle Angaben und reiche die Meldung zur Prüfung ein.
                  </p>
                </div>

                {/* Full summary card */}
                <div className="rounded-xl border bg-card p-5 space-y-4 overflow-hidden">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Zusammenfassung
                  </h3>

                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <IconBuilding size={15} className="text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Zulieferer</p>
                        <p className="text-sm font-medium">
                          {selectedZulieferer?.fields.unternehmen_name ?? '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <IconLeaf size={15} className="text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Kategorie</p>
                        <p className="text-sm font-medium">
                          {selectedKategorie?.fields.kategorie_name ?? '—'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {selectedKategorie?.fields.esg_dimension?.label ?? ''}
                        </p>
                      </div>
                    </div>

                    {createdMeldung && (
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                          <IconFileText size={15} className="text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs text-muted-foreground">Messwert</p>
                          <p className="text-sm font-medium">
                            {createdMeldung.fields.messwert != null
                              ? `${createdMeldung.fields.messwert} ${createdMeldung.fields.masseinheit_meldung ?? selectedKategorie?.fields.masseinheit ?? ''}`
                              : '—'}
                          </p>
                          {createdMeldung.fields.meldung_status && (
                            <StatusBadge
                              statusKey={createdMeldung.fields.meldung_status.key}
                              label={createdMeldung.fields.meldung_status.label}
                              className="mt-1"
                            />
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <IconUpload size={15} className="text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Nachweise</p>
                        <p className="text-sm font-medium">
                          {linkedZertifikate.length === 0
                            ? 'Keine Nachweise hochgeladen'
                            : `${linkedZertifikate.length} Nachweis${linkedZertifikate.length !== 1 ? 'e' : ''} hochgeladen`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit button */}
                <Button
                  size="lg"
                  className="w-full gap-2"
                  onClick={handleEinreichen}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>Wird eingereicht...</>
                  ) : (
                    <>
                      <IconSend size={18} />
                      Jetzt einreichen
                    </>
                  )}
                </Button>

                {/* Back navigation */}
                <div className="flex justify-start">
                  <Button variant="outline" onClick={() => setCurrentStep(4)} className="gap-1.5">
                    <IconChevronLeft size={16} />
                    Zurück
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </IntentWizardShell>
    </div>
  );
}
