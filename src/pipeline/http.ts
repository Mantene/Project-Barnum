// fetch with retry on 429 / 5xx and exponential backoff.
export class ApiError extends Error {
  constructor(public status: number, public body: string, url: string) {
    super(`API ${status} from ${url}: ${body.slice(0, 300)}`);
    this.name = 'ApiError';
  }
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  opts: {retries?: number; baseDelayMs?: number; fetchImpl?: typeof fetch} = {},
): Promise<Response> {
  const retries = opts.retries ?? 3;
  const base = opts.baseDelayMs ?? 1000;
  const f = opts.fetchImpl ?? fetch;
  for (let attempt = 0; ; attempt++) {
    const res = await f(url, init);
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= retries) return res;
    await new Promise((r) => setTimeout(r, base * 2 ** attempt));
  }
}

/** Throws ApiError for non-2xx responses, otherwise returns the parsed JSON. */
export async function jsonOrThrow<T>(res: Response, url: string): Promise<T> {
  const text = await res.text();
  if (!res.ok) throw new ApiError(res.status, text, url);
  return JSON.parse(text) as T;
}
