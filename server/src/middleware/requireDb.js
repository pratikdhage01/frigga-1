import { isDBConnected } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';

/** Fails fast with 503 instead of letting queries hang while MongoDB is down. */
export function requireDb(_req, _res, next) {
  if (!isDBConnected()) {
    return next(ApiError.serviceUnavailable('Database is unavailable. Please try again shortly.'));
  }
  next();
}
