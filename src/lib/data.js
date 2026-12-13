// Pemuat data statis dan mesin prediksi. Model dijalankan di browser, jadi aplikasi ini bisa disajikan dari hosting statis.
import { createModel } from '../../shared/model-core.js';
import { validatePrediction, buildResult } from '../../shared/predict-core.js';

const memo = {};
const url = (name) => new URL(`${import.meta.env.BASE_URL}data/${name}.json`, document.baseURI).href;
function load(name) {
  memo[name] ??= fetch(url(name)).then((r) => {
    if (!r.ok) throw new Error('Data gagal dimuat.');
    return r.json();
  }).catch((e) => { delete memo[name]; throw e; });
  return memo[name];
}
export const loadRegions = () => load('regions');
export const loadPeta = () => load('peta');
export const loadDashboard = () => load('dashboard');
export const engine = async () => (memo.engine ??= load('model').then(createModel));

/** Prediksi di browser. Bentuk hasil dan galatnya sama dengan fungsi server /api/predict. */
export async function predict(payload) {
  const model = await engine();
  const { value, errors } = validatePrediction(payload, model.knownLocation);
  if (errors) {
    const err = new Error('Data belum valid.');
    err.fields = errors;
    throw err;
  }
  return buildResult(model, value);
}
