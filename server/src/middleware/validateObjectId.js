import { ApiError } from '../utils/ApiError.js';

// Stricter than mongoose.isValidObjectId, which also accepts any 12-character string.
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

export function validateObjectId(_req, _res, next, id) {
  if (!OBJECT_ID_RE.test(id)) {
    return next(ApiError.badRequest(`"${id}" is not a valid expense id`));
  }
  next();
}
