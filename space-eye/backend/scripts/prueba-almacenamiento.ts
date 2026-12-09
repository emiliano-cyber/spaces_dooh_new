// npm run prueba:almacenamiento — reglas del aviso de espacio, sin red ni base.
import assert from 'node:assert';
import { nivelDeEspacio, mesEnCurso } from '../src/controllers/almacenamiento.controller';

assert.strictEqual(nivelDeEspacio(40, null), 'ok');
assert.strictEqual(nivelDeEspacio(80, null), 'aviso');
assert.strictEqual(nivelDeEspacio(90, 900), 'critico');
// Manda lo peor de las dos medidas: poco usado pero se llena en dias.
assert.strictEqual(nivelDeEspacio(30, 20), 'aviso');
assert.strictEqual(nivelDeEspacio(30, 3), 'critico');
// El mes cambia a medianoche de la Ciudad de Mexico, no a la de UTC.
assert.strictEqual(mesEnCurso(new Date('2027-01-01T03:00:00Z')), '2026-12');
assert.strictEqual(mesEnCurso(new Date('2027-01-01T06:30:00Z')), '2027-01');
console.log('almacenamiento: 7 de 7');
process.exit(0);
