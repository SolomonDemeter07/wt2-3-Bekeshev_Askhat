const DOMAIN_CODE_TO_STATUS = {
  VALIDATION_ERROR: 400,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

const STATUS_ERROR_NAMES = {
  400: 'BadRequest',
  404: 'NotFound',
  409: 'Conflict',
  500: 'InternalServerError',
};

function resolveStatus(err) {
  const explicit = Number(err?.status ?? err?.statusCode);
  if (Number.isInteger(explicit) && explicit >= 400 && explicit <= 599) {
    return explicit;
  }
  if (err?.code && DOMAIN_CODE_TO_STATUS[err.code]) {
    return DOMAIN_CODE_TO_STATUS[err.code];
  }
  return 500;
}

function resolveErrorName(err, status) {
  if (status >= 500) {
    return 'InternalServerError';
  }
  if (err?.error) {
    return err.error;
  }
  if (status === 400 && err?.details) {
    return 'ValidationError';
  }
  return STATUS_ERROR_NAMES[status] || 'Error';
}

function isApiRequest(req) {
  const url = req.originalUrl || req.url || '';
  return /^\/api(\/|\?|$)/.test(url);
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const status = resolveStatus(err);
  const errorName = resolveErrorName(err, status);

  if (status >= 500) {
    console.error(err?.stack || err);
  }

  const message =
    status >= 500
      ? 'Internal server error. Please try again later.'
      : err?.message || 'Request failed.';

  const details = status < 500 && err?.details ? err.details : undefined;

  if (isApiRequest(req)) {
    const payload = {
      error: errorName,
      message,
    };
    if (details) {
      payload.details = details;
    }
    return res.status(status).json(payload);
  }

  if ((status === 400 || status === 409) && res.locals.formContext) {
    const ctx = res.locals.formContext;
    return res.status(status).render(ctx.view, {
      ...ctx,
      values: req.body || {},
      errors: details || {},
      formError: message,
      status,
    });
  }

  return res.status(status).render('error', {
    title: `${status} ${errorName}`,
    status,
    errorCode: errorName,
    message,
    details: details || null,
  });
}
