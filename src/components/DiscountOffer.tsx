import { useEffect, useId, useRef, useState } from 'react';
import { BadgePercent, MessageCircle, X } from 'lucide-react';
import type { QuoteLine } from '../types/calculator';
import { formatPhone, whatsappUrl, type Advisor } from '../data/advisors';
import { formatCurrency, quoteMessage, quoteTotals } from '../utils/calculator';

interface DiscountOfferProps {
  advisor: Advisor;
  advisorLines: QuoteLine[];
  currentLines: QuoteLine[];
}

/** Oferta de descuento con el asesor asignado y un resumen para WhatsApp. */
export function DiscountOffer({ advisor, advisorLines, currentLines }: DiscountOfferProps) {
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const firstName = advisor.name.split(' ')[0]!;
  const total = quoteTotals(currentLines);
  const currentTotal = total.hasPrices && Number.isFinite(total.amount) ? formatCurrency(total.amount) : '—';

  useEffect(() => {
    const timer = setTimeout(() => setShown(true), 900);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus(); }
    };
    const onOutsideClick = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
      const active = document.activeElement;
      if (active === document.body || panelRef.current?.contains(active)) {
        triggerRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onOutsideClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onOutsideClick);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`discount-offer ${shown ? 'is-shown' : ''} ${open ? 'is-open' : ''}`}>
      {open && (
        <div ref={panelRef} id={panelId} className="discount-panel" role="dialog" aria-labelledby={titleId} tabIndex={-1}>
          <button className="icon-button discount-close" aria-label="Cerrar oferta" onClick={() => { setOpen(false); triggerRef.current?.focus(); }}>
            <X size={18} />
          </button>
          <span className="discount-badge" aria-hidden="true"><BadgePercent size={22} /></span>
          <h2 id={titleId}>Obtén un descuento adicional</h2>
          <p>Comunícate con tu asesor DECOKASA y accede a precios especiales para tu proyecto.</p>
          <div className="discount-advisor">
            <span className="advisor-avatar" aria-hidden="true">{advisor.initials}</span>
            <div>
              <strong>{advisor.name}</strong>
              <span>Asesor DECOKASA · {formatPhone(advisor.phone)}</span>
            </div>
          </div>
          <a
            className="button-primary full-width discount-cta"
            href={whatsappUrl(advisor, quoteMessage(advisorLines, firstName))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={17} aria-hidden="true" /> Escribir a {firstName} por WhatsApp
          </a>
          <small>{advisorLines.length ? 'Se enviará el resumen de tu cotización.' : 'Cuéntale qué espacio quieres renovar.'}</small>
        </div>
      )}
      <a className="discount-total" href="#cotizacion">
        <span>Total de la cotización</span>
        <strong>{currentTotal}</strong>
      </a>
      <button
        ref={triggerRef}
        className="discount-trigger"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(value => !value)}
      >
        <span className="discount-trigger-icon" aria-hidden="true"><BadgePercent size={20} /></span>
        <span className="discount-trigger-text">
          <strong>Obtén un descuento</strong>
          <small>Comunícate con un asesor</small>
        </span>
      </button>
    </div>
  );
}
