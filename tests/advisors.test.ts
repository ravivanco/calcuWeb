import test from 'node:test';
import assert from 'node:assert/strict';
import { ADVISORS, ROTATION, ROTATION_SLOT_MS, advisorForTime, formatPhone, whatsappUrl } from '../src/data/advisors';
import { ADVISOR_TTL_MS, resolveAdvisor } from '../src/hooks/useAdvisor';

test('22 asesores con teléfono empresarial y sin datos de cédula', () => {
  assert.equal(ADVISORS.length, 22);
  assert.equal(new Set(ADVISORS.map(a => a.id)).size, 22);
  for (const advisor of ADVISORS) {
    assert.match(advisor.phone, /^09\d{8}$/, advisor.name);
    assert.deepEqual(Object.keys(advisor).sort(), ['group', 'id', 'initials', 'name', 'phone', 'weight']);
  }
  const groups = ADVISORS.map(a => a.group);
  assert.equal(groups.lastIndexOf('crm') < groups.indexOf('freelance'), true, 'CRM primero, después FREELANCE');
  assert.equal(groups.filter(g => g === 'crm').length, 9);
});

test('pesos 3-2-1: Wendy y Nataly más seguido, luego CRM y después Freelance', () => {
  const weight = (id: string) => ADVISORS.find(a => a.id === id)!.weight;
  assert.equal(weight('wendy-chicaiza'), 3);
  assert.equal(weight('nataly-franco'), 3);
  for (const a of ADVISORS.filter(a => a.group === 'crm' && !['wendy-chicaiza', 'nataly-franco'].includes(a.id))) assert.equal(a.weight, 2, a.name);
  for (const a of ADVISORS.filter(a => a.group === 'freelance')) assert.equal(a.weight, 1, a.name);
});

test('el ciclo de 33 turnos reparte según el peso y alterna asesores', () => {
  assert.equal(ROTATION.length, 33);
  for (const advisor of ADVISORS) assert.equal(ROTATION.filter(id => id === advisor.id).length, advisor.weight, advisor.name);
  assert.deepEqual(ROTATION.slice(0, 2), ['wendy-chicaiza', 'nataly-franco']);
  for (let i = 0; i < ROTATION.length; i++) assert.notEqual(ROTATION[i], ROTATION[(i + 1) % ROTATION.length], `turno ${i} repetido`);
  const crmTurns = ROTATION.filter(id => ADVISORS.find(a => a.id === id)!.group === 'crm').length;
  assert.equal(crmTurns, 20);
});

test('clientes que llegan en turnos sucesivos reciben asesores sucesivos', () => {
  const start = 1_800_000_000_000 - (1_800_000_000_000 % (ROTATION_SLOT_MS * ROTATION.length));
  const sequence = Array.from({ length: ROTATION.length + 2 }, (_, i) => advisorForTime(start + i * ROTATION_SLOT_MS).id);
  assert.deepEqual(sequence.slice(0, ROTATION.length), ROTATION);
  assert.deepEqual(sequence.slice(ROTATION.length), ROTATION.slice(0, 2));
  assert.equal(advisorForTime(start + ROTATION_SLOT_MS - 1).id, ROTATION[0]);
});

test('el asesor asignado se conserva en el navegador y caduca a los 30 días', () => {
  const now = Date.parse('2026-11-03T15:00:00.000Z');
  const kept = resolveAdvisor({ id: 'merly-calle', assignedAt: '2026-10-20T10:00:00.000Z' }, now);
  assert.equal(kept.advisor.id, 'merly-calle');
  assert.equal(kept.fresh, false);
  const expired = resolveAdvisor({ id: 'merly-calle', assignedAt: new Date(now - ADVISOR_TTL_MS - 1).toISOString() }, now);
  assert.equal(expired.fresh, true);
  assert.equal(expired.advisor.id, advisorForTime(now).id);
  for (const saved of [null, 'x', { id: 'jessica-guevara', assignedAt: '2026-11-01T00:00:00.000Z' }, { id: 'merly-calle', assignedAt: 'ayer' }, { id: 'merly-calle', assignedAt: '2030-01-01T00:00:00.000Z' }]) {
    assert.equal(resolveAdvisor(saved, now).fresh, true, JSON.stringify(saved));
  }
});

test('WhatsApp usa el número empresarial con prefijo de Ecuador y el mensaje codificado', () => {
  const wendy = ADVISORS.find(a => a.id === 'wendy-chicaiza')!;
  assert.equal(whatsappUrl(wendy, 'Hola Wendy & equipo'), 'https://wa.me/593939139253?text=Hola%20Wendy%20%26%20equipo');
  assert.equal(formatPhone(wendy.phone), '093 913 9253');
});
