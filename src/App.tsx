import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { X } from 'lucide-react';
import { useProjectStorage } from './hooks/useProjectStorage';
import { useAdvisor } from './hooks/useAdvisor';
import { getProduct } from './data/catalog';
import { buildQuote, calculateProject, exportQuoteCsv } from './utils/calculator';
import type { BudgetItem } from './types/calculator';
import { Header } from './components/Header';
import { ProductSelector } from './components/ProductSelector';
import { ProjectForm } from './components/ProjectForm';
import { InstallationGuide } from './components/InstallationGuide';
import { ExtrasSection } from './components/ExtrasSection';
import { ResultsSummary } from './components/ResultsSummary';
import { BudgetModal } from './components/BudgetModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { PrintQuotationView } from './components/PrintQuotationView';
import { DiscountOffer } from './components/DiscountOffer';

export default function App() {
  const state = useProjectStorage();
  const advisor = useAdvisor();
  const { projectInput: input, setProjectInput, budgetItems } = state;
  const product = getProduct(input.productId);
  const result = useMemo(() => calculateProject(product, input), [product, input]);
  const current = useMemo<BudgetItem[]>(
    () => (result.isValid ? [{ id: 'actual', createdAt: new Date().toISOString(), input, product, result }] : []),
    [input, product, result],
  );
  const currentLines = useMemo(() => buildQuote(current), [current]);
  const budgetLines = useMemo(() => buildQuote(budgetItems), [budgetItems]);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [printScope, setPrintScope] = useState<'current' | 'budget'>('current');
  const [announcement, setAnnouncement] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!added) return;
    const timeout = setTimeout(() => setAdded(false), 2400);
    return () => clearTimeout(timeout);
  }, [added]);

  const print = (scope: 'current' | 'budget') => {
    flushSync(() => { setPrintScope(scope); setBudgetOpen(false); });
    window.print();
  };
  const add = () => {
    const ok = state.addToBudget();
    setAdded(ok);
    setAnnouncement(ok ? `Cálculo añadido. ${budgetItems.length + 1} guardados en el presupuesto.` : 'Revisa las medidas o el límite de 100 cálculos.');
  };

  return (
    <>
      <a className="skip-link" href="#calculadora">Ir a la calculadora</a>
      <PrintQuotationView
        items={printScope === 'current' ? current : budgetItems}
        lines={printScope === 'current' ? currentLines : budgetLines}
        scope={printScope}
        advisor={advisor}
      />
      <div className="screen-app">
        <Header onReset={() => setResetOpen(true)} />
        <main id="calculadora" className="calculator-wrapper">
          <div className="workspace-title">
            <h1>Cotiza tu espacio</h1>
            <nav aria-label="Pasos de la cotización">
              <a href="#materiales">Material</a><span>›</span>
              <a href="#medidas">Medidas</a><span>›</span>
              <a href="#instalacion">Instalación</a><span>›</span>
              <a href="#adicionales">Adicionales</a><span>›</span>
              <a href="#cotizacion">Cotización</a>
            </nav>
          </div>
          {state.storageNotice && (
            <div className="storage-notice" role="status">
              <p>{state.storageNotice}</p>
              <button className="icon-button" aria-label="Cerrar aviso" onClick={state.dismissNotice}><X size={16} /></button>
            </div>
          )}
          <div className="calculator-layout">
            <div className="workspace-main">
              <ProductSelector selectedProductId={product.id} onSelectProduct={state.selectProduct} />
              <ProjectForm product={product} input={input} onChangeInput={setProjectInput} result={result} />
              <InstallationGuide product={product} result={result} />
              <ExtrasSection product={product} input={input} result={result} onChangeInput={setProjectInput} />
            </div>
            <ResultsSummary
              product={product}
              result={result}
              lines={currentLines}
              advisor={advisor}
              budgetCount={budgetItems.length}
              added={added}
              onAdd={add}
              onPrint={() => print('current')}
              onExport={() => exportQuoteCsv(currentLines)}
              onBudget={() => setBudgetOpen(true)}
            />
          </div>
        </main>
        <footer className="site-footer">
          <span>DECOKASA · Decoración de interiores</span>
          <span>Guardado en este navegador</span>
        </footer>
        <div className="sr-only" role="status" aria-live="polite">{announcement}</div>
        <BudgetModal
          open={budgetOpen}
          onClose={() => setBudgetOpen(false)}
          items={budgetItems}
          lines={budgetLines}
          onRemove={state.removeBudgetItem}
          onClear={state.clearBudget}
          onPrint={() => print('budget')}
          onLoad={item => { setProjectInput(structuredClone(item.input)); setAnnouncement('Cálculo recuperado.'); }}
        />
        <ResetConfirmModal open={resetOpen} onClose={() => setResetOpen(false)} onConfirm={state.resetProject} />
        <DiscountOffer advisor={advisor} advisorLines={budgetItems.length ? budgetLines : currentLines} currentLines={currentLines} />
      </div>
    </>
  );
}
