import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSSARY } from './glossary.ts';

test('every topic has unique, filled-in terms', () => {
  for (const g of Object.values(GLOSSARY)) {
    const names = g.terms.map((t) => t.term);
    assert.equal(new Set(names).size, names.length);
    for (const t of g.terms) assert.ok(t.what.length > 10, t.term);
  }
});

test('the column headers on the Satellites screen are all explained', () => {
  const names = GLOSSARY.satellites.terms.map((t) => t.term);
  for (const h of ['System', 'ID', 'Band', 'C/N0', 'Elev', 'Az']) assert.ok(names.includes(h), h);
});
