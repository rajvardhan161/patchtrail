import { ApiError } from '../errors.js';

/**
 * Checks parts of the request (params, query, body) against Zod schemas.
 * Parsed values go on req.valid, because req.query is read-only in Express 5.
 */
export function validate(schemas) {
  return (req, res, next) => {
    const valid = {};
    const details = {};

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        valid[part] = result.data;
        continue;
      }
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || part;
        details[field] ??= issue.message;
      }
    }

    if (Object.keys(details).length > 0) {
      throw new ApiError(400, 'Please check the highlighted fields', details);
    }
    req.valid = valid;
    next();
  };
}
