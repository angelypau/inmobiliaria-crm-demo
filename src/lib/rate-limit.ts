// Rate limiting en memoria — proporcional para una demo de un solo admin.
// Limitación honesta: en serverless cada instancia tiene su propio Map, así
// que el límite es "por instancia". Suficiente para frenar fuerza bruta
// casual en un endpoint público; el siguiente paso serio sería un limitador
// externo compartido (p. ej. Upstash Redis).

const buckets = new Map<string, { count: number; resetAt: number }>();

// Techo de memoria: si alguien inunda de IPs distintas, purgamos expirados
// en vez de crecer sin límite.
const MAX_BUCKETS = 10_000;

function purgeExpired(now: number) {
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}

/** ¿La clave ha superado ya `max` fallos dentro de la ventana actual? */
export function isRateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) return false;
  return bucket.count >= max;
}

/** Registra un intento fallido de la clave. Arranca una ventana nueva si la anterior expiró. */
export function recordFailure(key: string, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    if (buckets.size >= MAX_BUCKETS) purgeExpired(now);
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  bucket.count += 1;
}
