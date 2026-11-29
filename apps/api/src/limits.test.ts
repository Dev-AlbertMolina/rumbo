import { describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import type { FinancePersistence, UserFinanceRepository } from "./persistence.js";
import type { AuthVerifier } from "./auth/supabase-verifier.js";
import { RateBuckets, rateLimitKey } from "./limits.js";

/**
 * Un tope de peticiones por sesion.
 *
 * La API corre sin servidor: cada peticion se paga y cada una abre conexion
 * contra la base. Sin tope, un bucle mal escrito —o alguien con ganas— puede
 * costar dinero y tumbar la base para todo el mundo. No protege de nada
 * sofisticado; evita lo tonto, que es lo que pasa.
 */
function persistence(): FinancePersistence {
  return {
    forUser(): UserFinanceRepository {
      throw new Error("Estas pruebas no tocan datos.");
    },
    async close() {},
    async ping() {
      return true;
    }
  };
}

const authVerifier: AuthVerifier = {
  async verify() {
    throw new Error("Estas pruebas no verifican sesiones.");
  }
};

/** Pide `times` veces y devuelve el ultimo codigo distinto de 429, y si hubo 429. */
async function hammer(app: ReturnType<typeof buildApp>, times: number, url: string) {
  let limited = false;
  for (let i = 0; i < times; i++) {
    const response = await app.inject({ method: "GET", url });
    if (response.statusCode === 429) limited = true;
  }
  return limited;
}

describe("el tope de peticiones", () => {
  it("corta al que insiste demasiado rapido", async () => {
    const app = buildApp(persistence(), { authVerifier, rateLimit: { max: 5, timeWindow: 1000 } });

    expect(await hammer(app, 12, "/api/health")).toBe(true);
  });

  it("no estorba al uso normal", async () => {
    const app = buildApp(persistence(), { authVerifier, rateLimit: { max: 5, timeWindow: 1000 } });

    expect(await hammer(app, 4, "/api/health")).toBe(false);
  });

  it("el que se pasa recibe una explicacion en castellano", async () => {
    const app = buildApp(persistence(), { authVerifier, rateLimit: { max: 1, timeWindow: 1000 } });
    await app.inject({ method: "GET", url: "/api/health" });
    const response = await app.inject({ method: "GET", url: "/api/health" });

    expect(response.statusCode).toBe(429);
    expect(response.json().message).toMatch(/demasiadas peticiones/i);
  });
});

/**
 * Que origenes pueden hablar con la API.
 *
 * Los `localhost` de desarrollo estaban permitidos siempre, tambien en
 * produccion. El riesgo era bajo —el token va en cabecera, no en cookie, asi
 * que una pagina ajena no lo tiene— pero es una puerta abierta que no hace
 * falta. Los origenes de la app nativa si van siempre: no son configurables
 * por despliegue, son los que trae Capacitor.
 */
async function allowedFrom(app: ReturnType<typeof buildApp>, origin: string) {
  const response = await app.inject({
    method: "OPTIONS",
    url: "/api/spaces",
    headers: { origin, "access-control-request-method": "GET" }
  });
  return response.headers["access-control-allow-origin"] === origin;
}

describe("los origenes permitidos", () => {
  it("en produccion no deja entrar a los localhost de desarrollo", async () => {
    const app = buildApp(persistence(), { authVerifier, production: true });

    expect(await allowedFrom(app, "http://localhost:5173")).toBe(false);
  });

  it("fuera de produccion si, que es donde se desarrolla", async () => {
    const app = buildApp(persistence(), { authVerifier, production: false });

    expect(await allowedFrom(app, "http://localhost:5173")).toBe(true);
  });

  it("la app del telefono entra siempre", async () => {
    const app = buildApp(persistence(), { authVerifier, production: true });

    expect(await allowedFrom(app, "capacitor://localhost")).toBe(true);
  });
});

/**
 * Lo que el revisor desmonto del tope, y que es peor que no tener tope:
 *
 * - La clave era el token entero, asi que basta cambiarlo en cada peticion
 *   para tener un cubo nuevo cada vez, y cada token deja una cadena de mil
 *   bytes en el mapa. El limitador se convierte en el ataque.
 * - Sin token la clave es la IP, que en Vercel es la del proxy: la misma para
 *   todo el mundo. Un atacante dejaba sin preflight a la app del telefono.
 * - El 429 salia sin cabeceras CORS, asi que la app nativa no lo leia como un
 *   429 sino como "no hay servidor".
 */
describe("el tope por dentro", () => {
  it("no se esquiva cambiando el token en cada peticion", async () => {
    const app = buildApp(persistence(), { authVerifier, rateLimit: { max: 3, timeWindow: 1000 } });

    let limited = false;
    for (let i = 0; i < 10; i++) {
      const response = await app.inject({
        method: "GET",
        url: "/api/health",
        headers: { authorization: `Bearer token-distinto-${i}` }
      });
      if (response.statusCode === 429) limited = true;
    }

    expect(limited, "diez tokens distintos y ningun tope").toBe(true);
  });

  it("no guarda el token entero como clave", () => {
    const token = "Bearer " + "x".repeat(900);

    expect(rateLimitKey(token, "1.2.3.4")).toBe("ip:1.2.3.4");
    // Sin direccion, un resumen corto en vez del token entero.
    const sinIp = rateLimitKey(token, undefined);
    expect(sinIp).not.toContain("xxxxxxxxxx");
    expect(sinIp.length).toBeLessThan(24);
  });

  it("el mapa de cubos no crece sin fin", () => {
    // Antes el barrido solo borraba lo vencido: con todo vivo no borraba nada
    // y el mapa crecia mientras se recorria entero en cada peticion.
    const buckets = new RateBuckets(10, 60_000, 50);

    for (let i = 0; i < 500; i++) buckets.hit("clave-" + i, Date.now());

    expect(buckets.size).toBeLessThanOrEqual(51);
  });

  it("el 429 llega con sus cabeceras CORS, no como un servidor caido", async () => {
    const app = buildApp(persistence(), {
      authVerifier,
      production: false,
      rateLimit: { max: 1, timeWindow: 1000 }
    });
    const origin = "http://localhost:5173";
    await app.inject({ method: "GET", url: "/api/health", headers: { origin } });
    const response = await app.inject({ method: "GET", url: "/api/health", headers: { origin } });

    expect(response.statusCode).toBe(429);
    expect(response.headers["access-control-allow-origin"]).toBe(origin);
  });
});
