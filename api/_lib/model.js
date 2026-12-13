// Memuat bobot model dari public/data/model.json untuk fungsi server dan tes.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createModel } from '../../shared/model-core.js';

const here = dirname(fileURLToPath(import.meta.url));
export const model = createModel(JSON.parse(readFileSync(join(here, '../../public/data/model.json'), 'utf8')));
export const { FEATURES, THRESHOLDS, knownLocation, probability, levelOf, factors } = model;
