/**
 * Asesores DECOKASA (fuente: «ASESORES DOC COMPLETO»). Solo nombre, grupo y teléfono empresarial:
 * los números de cédula del documento no se publican.
 */
export type AdvisorGroup = 'crm' | 'freelance';

export interface Advisor {
  id: string;
  name: string;
  group: AdvisorGroup;
  /** Teléfono empresarial en formato nacional (09XXXXXXXX). */
  phone: string;
  /** Turnos dentro de cada ciclo de la rotación. */
  weight: number;
  initials: string;
}

/** Orden: primero CRM, después FREELANCE. El orden también decide los empates de la rotación. */
const RAW: [name: string, group: AdvisorGroup, phone: string][] = [
  ['Wendy Chicaiza', 'crm', '0939139253'],
  ['Nataly Franco', 'crm', '0988845594'],
  ['Thalía Benavides', 'crm', '0967080289'],
  ['Salomé Benavides', 'crm', '0986487309'],
  ['Cinthya García', 'crm', '0959545465'],
  ['Marlon Quishpe', 'crm', '0990033148'],
  ['Alejandro Revelo', 'crm', '0984472420'],
  ['Margoth Revelo', 'crm', '0988780050'],
  ['Keyssi Ruiz', 'crm', '0993261216'],
  ['Gabriela Auqui', 'freelance', '0994413462'],
  ['Melanie Baque', 'freelance', '0992242395'],
  ['Merly Calle', 'freelance', '0993157784'],
  ['Daniela Flores', 'freelance', '0959439808'],
  ['Yulay García', 'freelance', '0959840982'],
  ['Fanny Guevara', 'freelance', '0984455691'],
  ['Noemi Quinchiguano', 'freelance', '0982028216'],
  ['Boris Quinchiguano', 'freelance', '0983913773'],
  ['Raquel Quinchiguano', 'freelance', '0958968131'],
  ['Abigail Quinchiguano', 'freelance', '0984968491'],
  ['Yuleima Rodríguez', 'freelance', '0969094497'],
  ['Alisson Toscano', 'freelance', '0984468795'],
  ['Nayeli Yánez', 'freelance', '0994631856'],
];

/** Asesores recomendados con más frecuencia. */
const FEATURED = new Set(['wendy-chicaiza', 'nataly-franco']);
const WEIGHTS = { featured: 3, crm: 2, freelance: 1 } as const;

const slug = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replaceAll(' ', '-');

export const ADVISORS: Advisor[] = RAW.map(([name, group, phone]) => {
  const id = slug(name);
  return {
    id,
    name,
    group,
    phone,
    weight: FEATURED.has(id) ? WEIGHTS.featured : WEIGHTS[group],
    initials: name.split(' ').map(word => word[0]).join(''),
  };
});

/**
 * Ciclo de turnos por round-robin ponderado suave: cada asesor aparece `weight` veces por ciclo,
 * repartido a lo largo del ciclo en lugar de en bloque (Wendy, Nataly, CRM…, Freelance…).
 */
export function buildRotation(advisors: Advisor[]): string[] {
  const total = advisors.reduce((sum, advisor) => sum + advisor.weight, 0);
  const current = advisors.map(() => 0);
  const sequence: string[] = [];
  for (let turn = 0; turn < total; turn++) {
    let best = 0;
    advisors.forEach((advisor, index) => {
      current[index]! += advisor.weight;
      if (current[index]! > current[best]!) best = index;
    });
    current[best]! -= total;
    sequence.push(advisors[best]!.id);
  }
  return sequence;
}

export const ROTATION = buildRotation(ADVISORS);
/** Cada turno dura 5 minutos: los clientes que llegan en momentos distintos reciben asesores sucesivos. */
export const ROTATION_SLOT_MS = 5 * 60 * 1000;

export const advisorById = (id: string | null | undefined): Advisor | null => ADVISORS.find(advisor => advisor.id === id) ?? null;

export function advisorForTime(timestamp: number): Advisor {
  const slot = Math.floor(timestamp / ROTATION_SLOT_MS);
  const index = ((slot % ROTATION.length) + ROTATION.length) % ROTATION.length;
  return advisorById(ROTATION[index])!;
}

/** 0939139253 → 093 913 9253 */
export const formatPhone = (phone: string) => phone.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

/** Enlace de WhatsApp al número empresarial (Ecuador, +593) con el mensaje ya escrito. */
export const whatsappUrl = (advisor: Advisor, message: string) =>
  `https://wa.me/593${advisor.phone.replace(/^0/, '')}?text=${encodeURIComponent(message)}`;
