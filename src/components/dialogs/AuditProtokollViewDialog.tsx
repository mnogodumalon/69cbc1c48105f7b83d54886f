import type { AuditProtokoll, EsgDatenmeldungen } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { IconPencil, IconFileText } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

interface AuditProtokollViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: AuditProtokoll | null;
  onEdit: (record: AuditProtokoll) => void;
  esg_datenmeldungenList: EsgDatenmeldungen[];
}

export function AuditProtokollViewDialog({ open, onClose, record, onEdit, esg_datenmeldungenList }: AuditProtokollViewDialogProps) {
  function getEsgDatenmeldungenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return esg_datenmeldungenList.find(r => r.record_id === id)?.fields.meldung_titel ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Audit-Protokoll anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Geprüfte ESG-Meldung</Label>
            <p className="text-sm">{getEsgDatenmeldungenDisplayName(record.fields.geprueft_meldung_ref)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Prüfdatum</Label>
            <p className="text-sm">{formatDate(record.fields.pruef_datum)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vorname Prüfer/in</Label>
            <p className="text-sm">{record.fields.pruefer_vorname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachname Prüfer/in</Label>
            <p className="text-sm">{record.fields.pruefer_nachname ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Organisation / Prüfgesellschaft</Label>
            <p className="text-sm">{record.fields.pruefer_organisation ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Prüfungstyp</Label>
            <Badge variant="secondary">{record.fields.pruef_typ?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Prüfergebnis</Label>
            <Badge variant="secondary">{record.fields.pruef_ergebnis?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Wesentliche Feststellungen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.wesentliche_feststellungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Empfehlungen / Maßnahmen</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.empfehlungen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Nachfrist für Korrekturen</Label>
            <p className="text-sm">{formatDate(record.fields.nachfrist)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Prüfbericht (Datei)</Label>
            {record.fields.pruefbericht_datei ? (
              <div className="relative w-full rounded-lg bg-muted overflow-hidden border">
                <img src={record.fields.pruefbericht_datei} alt="" className="w-full h-auto object-contain" />
              </div>
            ) : <p className="text-sm text-muted-foreground">—</p>}
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vertraulich (nur für interne Nutzung)</Label>
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              record.fields.vertraulich ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}>
              {record.fields.vertraulich ? 'Ja' : 'Nein'}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}