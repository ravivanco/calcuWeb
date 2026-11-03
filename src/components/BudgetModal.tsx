import { useState } from 'react';
import { Download, Printer, Trash2, FolderOpen } from 'lucide-react';
import type { BudgetItem, QuoteLine } from '../types/calculator';
import { exportQuoteCsv, formatNumber, unitLabel } from '../utils/calculator';
import { Dialog } from './Dialog';
import { MaterialThumbnail } from './MaterialThumbnail';
import { QuoteTable, QuoteTotals } from './QuoteTable';

interface Props {
  open: boolean;
  onClose: () => void;
  items: BudgetItem[];
  lines: QuoteLine[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onPrint: () => void;
  onLoad: (item: BudgetItem) => void;
}

export function BudgetModal({ open, onClose, items, lines, onRemove, onClear, onPrint, onLoad }: Props) {
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <Dialog title="Presupuesto guardado" open={open} onClose={onClose} wide>
      {!items.length ? (
        <div className="empty-state">
          <FolderOpen size={34} aria-hidden="true" />
          <h3>Aún no hay cálculos guardados</h3>
          <p>Añade materiales desde la cotización.</p>
          <button className="button-primary" onClick={onClose}>Volver al cálculo</button>
        </div>
      ) : (
        <>
          <p className="dialog-intro">
            {items.length} {items.length === 1 ? 'cálculo guardado' : 'cálculos guardados'} · Los adicionales compartidos se suman antes de redondear.
          </p>
          <div className="saved-calculations">
            {items.map(item => (
              <article key={item.id}>
                <MaterialThumbnail family={item.product.family} />
                <div>
                  <h3>{item.product.name}</h3>
                  <p>{item.product.measureLabel} · {formatNumber(item.result.netAreaM2)} m² · {item.result.unitsToBuy} {unitLabel(item.product.saleUnit, item.result.unitsToBuy)}</p>
                </div>
                <button className="text-button" onClick={() => { onLoad(item); onClose(); }}>Reutilizar</button>
                <button className="icon-button" aria-label={`Eliminar cálculo de ${item.product.name}`} onClick={() => onRemove(item.id)}><Trash2 size={17} /></button>
              </article>
            ))}
          </div>
          <h3 className="table-title">Lista de compra consolidada</h3>
          <QuoteTable lines={lines} />
          <QuoteTotals lines={lines} />
          <div className="dialog-actions">
            <button className="button-secondary" onClick={() => exportQuoteCsv(lines)}><Download size={16} aria-hidden="true" /> Descargar CSV</button>
            <button className="button-primary" onClick={onPrint}><Printer size={16} aria-hidden="true" /> Imprimir o guardar PDF</button>
          </div>
          {confirmClear ? (
            <div className="clear-confirm">
              <p>¿Eliminar los cálculos guardados?</p>
              <button className="text-button danger" onClick={() => { onClear(); setConfirmClear(false); }}>Sí, vaciar presupuesto</button>
              <button className="text-button" onClick={() => setConfirmClear(false)}>Cancelar</button>
            </div>
          ) : (
            <button className="text-button danger" onClick={() => setConfirmClear(true)}><Trash2 size={14} aria-hidden="true" /> Vaciar presupuesto</button>
          )}
        </>
      )}
    </Dialog>
  );
}
