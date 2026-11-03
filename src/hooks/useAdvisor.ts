import { useState } from 'react';
import { advisorById, advisorForTime, type Advisor } from '../data/advisors';

export const ADVISOR_KEY = 'decokasa_asesor_v1';
/** Tras 30 días sin volver, el cliente entra de nuevo en la rotación. */
export const ADVISOR_TTL_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Asesor recomendado para este navegador. La rotación ponderada asigna asesores sucesivos
 * según el momento de la primera visita; después se conserva para que el cliente
 * hable siempre con la misma persona.
 */
export function resolveAdvisor(saved: unknown, now: number): { advisor: Advisor; assignedAt: string; fresh: boolean } {
  if (saved && typeof saved === 'object') {
    const { id, assignedAt } = saved as Record<string, unknown>;
    const advisor = advisorById(typeof id === 'string' ? id : null);
    const time = typeof assignedAt === 'string' ? Date.parse(assignedAt) : NaN;
    if (advisor && Number.isFinite(time) && now - time < ADVISOR_TTL_MS && time <= now) return { advisor, assignedAt: assignedAt as string, fresh: false };
  }
  return { advisor: advisorForTime(now), assignedAt: new Date(now).toISOString(), fresh: true };
}

function readAdvisor(): Advisor {
  const now = Date.now();
  let saved: unknown = null;
  try { saved = JSON.parse(localStorage.getItem(ADVISOR_KEY) ?? 'null'); } catch { saved = null; }
  const resolved = resolveAdvisor(saved, now);
  if (resolved.fresh) {
    try { localStorage.setItem(ADVISOR_KEY, JSON.stringify({ id: resolved.advisor.id, assignedAt: resolved.assignedAt })); } catch { /* sin almacenamiento: se usa el turno actual */ }
  }
  return resolved.advisor;
}

export function useAdvisor(): Advisor {
  const [advisor] = useState(readAdvisor);
  return advisor;
}
