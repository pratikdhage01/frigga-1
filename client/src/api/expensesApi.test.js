import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, expensesApi } from './expensesApi.js';

const jsonResponse = (status, body) =>
  Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('expensesApi', () => {
  it('builds the list query string and skips empty filters', async () => {
    const fetchMock = vi.fn(() => jsonResponse(200, { data: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await expensesApi.list({ q: 'bus', category: '', from: '2026-01-01', page: 2 });

    expect(fetchMock.mock.calls[0][0]).toBe('/api/expenses?q=bus&from=2026-01-01&page=2');
  });

  it('sends JSON bodies', async () => {
    const fetchMock = vi.fn(() => jsonResponse(201, { data: { id: '1' } }));
    vi.stubGlobal('fetch', fetchMock);

    await expensesApi.create({ title: 'A' });

    const [, options] = fetchMock.mock.calls[0];
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(options.body).toBe('{"title":"A"}');
  });

  it('returns null for 204 No Content', async () => {
    vi.stubGlobal('fetch', vi.fn(() => jsonResponse(204)));
    await expect(expensesApi.remove('1')).resolves.toBeNull();
  });

  it('turns an error response into an ApiError with details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => jsonResponse(400, { error: { message: 'Validation failed', details: { amount: 'bad' } } })),
    );

    const err = await expensesApi.create({}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, message: 'Validation failed', details: { amount: 'bad' } });
  });

  it('reports a friendly message when the server is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(expensesApi.list({})).rejects.toMatchObject({
      status: 0,
      message: 'Cannot reach the server. Is the API running?',
    });
  });
});
