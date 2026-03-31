import type { EsgDatenmeldungen, Zulieferer, EsgKategorien, EsgRegularien } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface EsgDatenmeldungenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: EsgDatenmeldungen | null;
  onEdit: (record: EsgDatenmeldungen) => void;
  zuliefererList: Zulieferer[];
  esg_kategorienList: EsgKategorien[];
  esg_regularienList: EsgRegularien[];
}

export function EsgDatenmeldungenViewDialog({ open, onClose, record, onEdit, zuliefererList, esg_kategorienList, esg_regularienList }: EsgDatenmeldungenViewDialogProps) {
  function getZuliefererDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return zuliefererList.find(r => r.record_id === id)?.fields.unternehmen_name ?? '—';
  }

  function getEsgKategorienDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return esg_kategorienList.find(r => r.record_id === id)?.fields.masseinheit ?? '—';
  }

  function getEsgRegularienDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return esg_regularienList.find(r => r.record_id === id)?.fields.regulierung_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>ESG-Datenmeldungen anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Titel der Meldung</Label>
            <p className="text-sm">{record.fields.meldung_titel ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Zulieferer</Label>
            <p className="text-sm">{getZuliefererDisplayName(record.fields.zulieferer_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">ESG-Kategorie</Label>
            <p className="text-sm">{getEsgKategorienDisplayName(record.fields.kategorie_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Anwendbare Regularien</Label>
            <p className="text-sm">{getEsgRegularienDisplayName(record.fields.regularien_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Berichtszeitraum von</Label>
            <p className="text-sm">{formatDate(record.fields.berichtszeitraum_von)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Berichtszeitraum bis</Label>
            <p className="text-sm">{formatDate(record.fields.berichtszeitraum_bis)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Meldedatum</Label>
            <p className="text-sm">{formatDate(record.fields.meldedatum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Messwert</Label>
            <p className="text-sm">{record.fields.messwert ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Maßeinheit</Label>
            <p className="text-sm">{record.fields.masseinheit_meldung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Datenqualität</Label>
            <Badge variant="secondary">{record.fields.datenqualitaet?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Erhebungsmethodik</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.methodik ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kommentar / Erläuterung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.kommentar ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Meldungsstatus</Label>
            <Badge variant="secondary">{record.fields.meldung_status?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname Verantwortlicher</Label>
            <p className="text-sm">{record.fields.verantwortlicher_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname Verantwortlicher</Label>
            <p className="text-sm">{record.fields.verantwortlicher_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">E-Mail Verantwortlicher</Label>
            <p className="text-sm">{record.fields.verantwortlicher_email ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}