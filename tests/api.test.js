import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { probability, levelOf } from '../api/_lib/model.js';
import { validatePrediction } from '../api/_lib/validate.js';
import predict from '../api/predict.js';

const old = JSON.parse(readFileSync(new URL('./fixtures/predictions-original.json', import.meta.url), 'utf8'));
const mkRes = () => { const r = { headers: {}, setHeader(k, v) { r.headers[k] = v; }, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
const good = { province: 'ACEH', city: 'ACEH BARAT', month: 3, curah_hujan_mm: 10, hujan_akumulasi_7d_mm: 60, suhu_rata2_c: 24, suhu_max_c: 27, suhu_min_c: 21, kelembaban_persen: 88, hari_kering_berturut: 2, freq_bencana: 99 };

test('cocok dengan prediksi versi asli', () => {
  for (const p of old.filter((x) => x.result.source === 'model')) assert.ok(Math.abs(probability(p.input) - p.result.riskProbability) < 2e-4);
});
test('level mengikuti ambang', () => {
  assert.equal(levelOf(0.05), 'normal'); assert.equal(levelOf(0.3), 'waspada'); assert.equal(levelOf(0.7), 'siaga');
});
test('validasi menolak angka di luar batas dan suhu terbalik', () => {
  const { errors } = validatePrediction({ ...good, kelembaban_persen: 140, suhu_min_c: 30 });
  assert.ok(errors.kelembaban_persen); assert.ok(errors.suhu_min_c);
});
test('validasi menolak kosong dan teks', () => {
  const { errors } = validatePrediction({ ...good, city: '', curah_hujan_mm: 'abc' });
  assert.ok(errors.city); assert.ok(errors.curah_hujan_mm);
});
test('koma desimal diterima', () => {
  assert.ok(validatePrediction({ ...good, curah_hujan_mm: '10,5' }).value);
});
test('handler: GET ditolak, POST valid berhasil', () => {
  let r = mkRes(); predict({ method: 'GET' }, r); assert.equal(r.code, 405);
  r = mkRes(); predict({ method: 'POST', body: good }, r);
  assert.equal(r.code, 200); assert.ok(r.body.probability >= 0 && r.body.probability <= 1); assert.equal(r.body.factors.length, 7);
});
test('handler: 400 untuk data buruk dan tanpa body', () => {
  let r = mkRes(); predict({ method: 'POST', body: { ...good, month: 13 } }, r); assert.equal(r.code, 400);
  r = mkRes(); predict({ method: 'POST' }, r); assert.equal(r.code, 400);
});
test('lokasi tak dikenal tidak error', () => {
  const r = mkRes(); predict({ method: 'POST', body: { ...good, city: 'KOTA FIKTIF' } }, r);
  assert.equal(r.code, 200); assert.equal(r.body.knownLocation, false);
});

import { createModel } from '../shared/model-core.js';
import { buildResult } from '../shared/predict-core.js';
test('mesin browser (shared) memberi hasil sama dengan fungsi server', () => {
  const m = createModel(JSON.parse(readFileSync(new URL('../public/data/model.json', import.meta.url), 'utf8')));
  const { value } = validatePrediction(good);
  const r = mkRes(); predict({ method: 'POST', body: good }, r);
  assert.deepEqual(buildResult(m, value), r.body);
});
test('dashboard.json konsisten dengan model', () => {
  const D = JSON.parse(readFileSync(new URL('../public/data/dashboard.json', import.meta.url), 'utf8'));
  assert.equal(D.cities.length, 390);
  for (const [, , months] of D.cities) { assert.equal(months.length, 12); assert.ok(months.every((x) => x >= 0 && x <= 1000)); }
});
