import { model } from './model.js';
import { validatePrediction as validate, LIMITS } from '../../shared/predict-core.js';

export { LIMITS };
export const validatePrediction = (body) => validate(body, model.knownLocation);
