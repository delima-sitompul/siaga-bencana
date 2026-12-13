import { FEATURES, THRESHOLDS } from './_lib/model.js';
export default function handler(req, res) {
  res.status(200).json({ ok: true, features: FEATURES.length, thresholds: THRESHOLDS });
}
