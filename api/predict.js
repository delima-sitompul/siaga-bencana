import { model } from './_lib/model.js';
import { validatePrediction } from './_lib/validate.js';
import { buildResult } from '../shared/predict-core.js';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Gunakan metode POST.' });
  }
  const { value, errors } = validatePrediction(req.body);
  if (errors) return res.status(400).json({ ok: false, message: 'Data belum valid.', errors });
  res.status(200).json(buildResult(model, value));
}
