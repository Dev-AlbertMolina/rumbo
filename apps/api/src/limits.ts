/**
 * La clave del tope de peticiones, y por que no es el token.
 *
 * Esto corre antes de verificar la sesion, asi que el token todavia no
 * significa nada: cualquiera puede inventarse uno distinto en cada peticion y
 * estrenar cubo cada vez. Ademas ocupaba cerca de mil bytes por entrada, con
 * lo que el limitador se convertia en el ataque.
 *
 * La direccion no se inventa igual de barato, y con trustProxy sale de
 * x-forwarded-for y no del proxy de la plataforma. Dos personas tras la misma
 * salida comparten cubo: con doscientas por minuto —muchas mas de las que
 * hace nadie usando la app— es un precio barato.
 *
 * El resumen del token queda de reserva para cuando no haya direccion, que no
 * deberia pasar, pero un cubo compartido por todo el mundo seria peor.
 */
export function rateLimitKey(authorization: string | undefined, ip: string | undefined): string {
  if (ip) return `ip:${ip}`;
  if (authorization) return `t:${digest(authorization)}`;
  return "sin-direccion";
}

/** FNV-1a de 64 bits en dos mitades. No es criptografia: solo reparte. */
function digest(value: string): string {
  let high = 0x811c9dc5;
  let low = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    high = Math.imul(high ^ code, 0x01000193) >>> 0;
    low = Math.imul(low ^ ((code << 3) | i & 7), 0x01000193) >>> 0;
  }
  return high.toString(16).padStart(8, "0") + low.toString(16).padStart(8, "0");
}

/**
 * Los cubos, con tope de verdad.
 *
 * El barrido anterior solo corria al insertar y solo borraba lo ya vencido:
 * con cinco mil entradas vivas no borraba nada y el mapa seguia creciendo,
 * recorriendose entero en cada peticion. Este desaloja lo mas viejo cuando se
 * pasa, que es O(1) amortizado porque Map conserva el orden de insercion.
 */
export class RateBuckets {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly capacity = 5_000
  ) {}

  /** Cuenta una peticion. Devuelve los segundos que faltan si hay que frenar. */
  hit(key: string, now: number): number | null {
    const bucket = this.buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      this.buckets.delete(key);
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      this.evict(now);
      return null;
    }

    bucket.count += 1;
    if (bucket.count > this.max) return Math.ceil((bucket.resetAt - now) / 1000);
    return null;
  }

  get size(): number {
    return this.buckets.size;
  }

  private evict(now: number): void {
    if (this.buckets.size <= this.capacity) return;
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
      if (this.buckets.size <= this.capacity) return;
    }
    // Si todos siguen vivos, se va el mas viejo: Map conserva el orden.
    const oldest = this.buckets.keys().next();
    if (!oldest.done) this.buckets.delete(oldest.value);
  }
}
