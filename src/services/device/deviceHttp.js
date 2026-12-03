export class DeviceHttpError extends Error {
  constructor(code, message, status = null) {
    super(message);
    this.name = 'DeviceHttpError';
    this.code = code;
    this.status = status;
  }
}

export function createAbortError() {
  const error = new Error('The operation was cancelled.');
  error.name = 'AbortError';
  return error;
}

export async function requestDeviceJson(
  url,
  { method = 'GET', body, signal, timeoutMs = 7000, fetchImpl = globalThis.fetch } = {}
) {
  if (typeof fetchImpl !== 'function') {
    throw new DeviceHttpError('unsupported', 'Network requests are unavailable on this platform.');
  }

  if (signal?.aborted) throw createAbortError();

  const controller = new AbortController();
  const abortRequest = () => controller.abort();
  const timeoutId = setTimeout(abortRequest, timeoutMs);
  signal?.addEventListener('abort', abortRequest, { once: true });

  try {
    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      if (signal?.aborted) throw createAbortError();
      if (controller.signal.aborted) {
        throw new DeviceHttpError('timeout', 'The device did not respond in time.');
      }
      throw new DeviceHttpError('network', 'The device could not be reached.');
    }

    if (!response.ok) {
      throw new DeviceHttpError(
        `http_${response.status}`,
        response.status === 401 || response.status === 403
          ? 'The device rejected this request.'
          : response.status >= 500
            ? 'The device reported an error.'
            : 'The device does not support this request.',
        response.status
      );
    }

    try {
      return await response.json();
    } catch {
      if (signal?.aborted) throw createAbortError();
      if (controller.signal.aborted) {
        throw new DeviceHttpError('timeout', 'The device did not respond in time.');
      }
      throw new DeviceHttpError('invalid_response', 'The device returned an invalid response.');
    }
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', abortRequest);
  }
}

export function isNetworkError(error) {
  return error?.code === 'network' || error?.code === 'timeout';
}
