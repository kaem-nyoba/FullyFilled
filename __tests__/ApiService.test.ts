/**
 * Unit test ApiService dengan fetch tiruan: tidak memanggil server sungguhan.
 * Menguji kontrak penting: header, pesan error, 401 → keluar, retry otomatis, dan timeout.
 */
type Api = typeof import('@/services/ApiService');
let api: Api;

const jsonResponse = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const errorBody = (code: string, message: string) => ({ error: { code, message } });

const fetchMock = jest.fn();

beforeAll(() => {
  process.env.EXPO_PUBLIC_FULLYFILLED_API_KEY = 'kunci-uji';
  api = require('@/services/ApiService') as Api;
});

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  api.setAuthToken(null);
  api.setUnauthorizedHandler(null);
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

/** Menjalankan promise sambil memajukan timer (jeda retry / timeout). */
async function settle<T>(promise: Promise<T>, ms = api.RETRY_DELAY_MS + 50) {
  const result = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await jest.advanceTimersByTimeAsync(ms);
  return result;
}

describe('ApiService: request berhasil', () => {
  it('mengirim X-API-Key dan Authorization Bearer saat sudah masuk', async () => {
    api.setAuthToken('token-jwt');
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { status: 'ok', database: 'ok' }));

    const result = await settle(api.ApiService.health());

    expect(result).toEqual({ ok: true, value: { status: 'ok', database: 'ok' } });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/health$/);
    expect(init.headers['X-API-Key']).toBe('kunci-uji');
    expect(init.headers.Authorization).toBe('Bearer token-jwt');
  });

  it('tanpa token tidak mengirim header Authorization', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, {}));
    await settle(api.ApiService.health());
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('nutrition meng-encode kata kunci di URL', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { source: 'usda', items: [] }));
    await settle(api.ApiService.nutrition('rice white cooked'));
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/nutrition\?q=rice%20white%20cooked$/);
  });
});

describe('ApiService: kegagalan', () => {
  it('400 diteruskan dengan kode dan pesan server, tanpa retry', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, errorBody('VALIDATION_ERROR', 'Data tidak valid.')));

    const result = await settle(api.ApiService.health());

    expect(result.ok).toBe(false);
    const error = (result as { error: InstanceType<Api['ApiError']> }).error;
    expect(error.status).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Data tidak valid.');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('internet putus → NETWORK_ERROR setelah dicoba ulang satu kali', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    const result = await settle(api.ApiService.health());

    expect((result as { error: { code: string } }).error.code).toBe('NETWORK_ERROR');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('gangguan sementara lalu pulih → retry otomatis berhasil', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(jsonResponse(200, { status: 'ok', database: 'ok' }));

    const result = await settle(api.ApiService.health());

    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('429 dicoba ulang sekali; kalau tetap 429, pesan server diteruskan', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(429, errorBody('TOO_MANY_REQUESTS', 'Terlalu banyak permintaan, coba lagi sebentar.')),
    );

    const result = await settle(api.ApiService.health());

    const error = (result as { error: InstanceType<Api['ApiError']> }).error;
    expect(error.status).toBe(429);
    expect(error.message).toMatch(/Terlalu banyak permintaan/);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('jawaban bukan dari API kita (mis. Cloudflare 530) → SERVER_UNAVAILABLE', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 530, json: async () => { throw new Error('html'); } } as unknown as Response);

    const result = await settle(api.ApiService.health());

    expect((result as { error: { code: string } }).error.code).toBe('SERVER_UNAVAILABLE');
  });

  it('request POST yang mengubah data (login) tidak dicoba ulang', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    await settle(api.ApiService.login('a@b.co', 'Demo1234'));

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('timeout 10 detik → TIMEOUT dengan pesan ramah, tidak diulang', async () => {
    fetchMock.mockImplementation(
      (_url: string, init: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          init.signal.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );

    const result = await settle(api.ApiService.health(), 10_100);

    const error = (result as { error: InstanceType<Api['ApiError']> }).error;
    expect(error.code).toBe('TIMEOUT');
    expect(error.message).toMatch(/terlalu lama/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('ApiService: sesi login', () => {
  it('401 saat sudah masuk → handler "tidak berwenang" dipanggil (kembali ke login)', async () => {
    const onUnauthorized = jest.fn();
    api.setAuthToken('token-kedaluwarsa');
    api.setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(jsonResponse(401, errorBody('UNAUTHORIZED', 'Silakan masuk terlebih dahulu.')));

    await settle(api.ApiService.me());

    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('401 saat belum masuk (login salah) tidak memicu keluar otomatis', async () => {
    const onUnauthorized = jest.fn();
    api.setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(jsonResponse(401, errorBody('UNAUTHORIZED', 'Email atau kata sandi salah.')));

    const result = await settle(api.ApiService.login('a@b.co', 'salahsalah'));

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect((result as { error: { message: string } }).error.message).toBe('Email atau kata sandi salah.');
  });
});
