import { useEffect, useState } from 'react';
import { getProduct } from '../data/catalog';
import { calculateProject } from '../utils/calculator';
import { decodeWorkspace, encodeWorkspace, getDefaultInput, newId, STORAGE_KEY } from '../utils/storage';
import type { BudgetItem } from '../types/calculator';

function readWorkspace() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return decodeWorkspace(saved ? JSON.parse(saved) : null);
  } catch {
    return { ...decodeWorkspace(null), notice: 'No se pudieron recuperar los datos locales. Puedes continuar con un cálculo nuevo.' };
  }
}

export function useProjectStorage() {
  const [loaded] = useState(readWorkspace);
  const [projectInput, setProjectInput] = useState(loaded.input);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>(loaded.items);
  const [storageNotice, setStorageNotice] = useState(loaded.notice);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, encodeWorkspace({ input: projectInput, items: budgetItems }));
    } catch {
      setStorageNotice('No se puede guardar en este navegador. Descarga tu cotización antes de cerrar.');
    }
  }, [projectInput, budgetItems]);

  const selectProduct = (id: string) => setProjectInput(prev => ({ ...prev, productId: id, mode: 'area', extraSelection: [] }));

  const addToBudget = () => {
    if (budgetItems.length >= 100) return false;
    const product = getProduct(projectInput.productId);
    const result = calculateProject(product, projectInput);
    if (!result.isValid) return false;
    const item = structuredClone({ id: newId(), createdAt: new Date().toISOString(), input: projectInput, product, result });
    setBudgetItems(prev => [...prev, item]);
    return true;
  };

  const resetProject = () => { setProjectInput(getDefaultInput()); setStorageNotice(''); };

  return {
    projectInput, setProjectInput, budgetItems, selectProduct, addToBudget, resetProject,
    removeBudgetItem: (id: string) => setBudgetItems(prev => prev.filter(item => item.id !== id)),
    clearBudget: () => setBudgetItems([]),
    storageNotice,
    dismissNotice: () => setStorageNotice(''),
  };
}
