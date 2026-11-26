type EntradaIdempotencia<T = unknown> = {
  promise?: Promise<T>;
  result?: T;
  expiresAt: number;
};

const globalForIdempotency = globalThis as unknown as {
  __smartfastIdempotencyStore?: Map<string, EntradaIdempotencia>;
};

const store =
  globalForIdempotency.__smartfastIdempotencyStore ??
  new Map<string, EntradaIdempotencia>();

if (!globalForIdempotency.__smartfastIdempotencyStore) {
  globalForIdempotency.__smartfastIdempotencyStore = store;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000;

function limpiarExpirados() {
  const ahora = Date.now();
  if (store.size < 200) return;
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= ahora && !entry.promise) {
      store.delete(key);
    }
  }
}

/**
 * Ejecuta una operación crítica garantizando idempotencia por clave.
 * - Si la misma clave sigue en vuelo (doble clic / reintento simultáneo), espera la misma promesa.
 * - Si la misma clave ya concluyó con éxito dentro del TTL, devuelve el mismo resultado sin duplicar registros.
 * - Si la operación falla con error, libera la clave para permitir un reintento válido.
 */
export async function ejecutarConIdempotencia<T>(
  scope: string,
  rawKey: string | undefined | null,
  fn: () => Promise<T>,
  ttlMs = DEFAULT_TTL_MS
): Promise<{ data: T; deduplicated: boolean }> {
  const cleanKey = typeof rawKey === "string" ? rawKey.trim() : "";
  if (!cleanKey || cleanKey.length > 160) {
    const data = await fn();
    return { data, deduplicated: false };
  }

  limpiarExpirados();

  const compositeKey = `${scope}:${cleanKey}`;
  const ahora = Date.now();
  const existente = store.get(compositeKey) as EntradaIdempotencia<T> | undefined;

  if (existente) {
    if (existente.promise) {
      const data = await existente.promise;
      return { data, deduplicated: true };
    }
    if (existente.expiresAt > ahora && existente.result !== undefined) {
      return { data: existente.result, deduplicated: true };
    }
    store.delete(compositeKey);
  }

  const promise = fn();
  store.set(compositeKey, {
    promise,
    expiresAt: ahora + ttlMs,
  });

  try {
    const result = await promise;
    store.set(compositeKey, {
      result,
      expiresAt: Date.now() + ttlMs,
    });
    return { data: result, deduplicated: false };
  } catch (error) {
    store.delete(compositeKey);
    throw error;
  }
}
