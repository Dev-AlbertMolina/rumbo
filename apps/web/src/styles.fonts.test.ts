import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * La tipografia de los titulares.
 *
 * Fraunces es la serif que sale por defecto en casi todo lo generado con IA:
 * correcta, y de nadie. Newsreader tiene mas contraste, aguanta a 20 px en
 * los titulos de seccion y trae el rango de pesos en un archivo variable.
 *
 * Atkinson Hyperlegible se queda para el texto y las cifras: esta disenada
 * para leerse, y aqui se leen cantidades de dinero.
 */
function read(file: string): string {
  for (const base of ["src", "apps/web/src"]) {
    try {
      return readFileSync(`${base}/${file}`, "utf8");
    } catch {
      continue;
    }
  }
  throw new Error(`no encuentro ${file}`);
}

describe("la tipografia", () => {
  const css = read("styles.css");

  it("los titulares ya no son Fraunces", () => {
    expect(css).not.toMatch(/Fraunces/);
    expect(read("main.tsx")).not.toMatch(/fraunces/i);
  });

  it("sale de un token y no de cada regla", () => {
    expect(css).toMatch(/--font-display:/);
    const sueltas = css.match(/font-family:\s*"(?!var)/g) ?? [];
    // Solo la declaracion del token y la del texto base nombran una fuente.
    expect(sueltas.length, "reglas que nombran una fuente a mano").toBeLessThanOrEqual(2);
  });

  it("tiene una pila de respaldo de verdad", () => {
    const token = css.match(/--font-display:([^;]+);/)?.[1] ?? "";
    expect(token).toMatch(/Newsreader/);
    expect(token).toMatch(/Georgia|serif/);
  });
});

/**
 * El salto al llegar la fuente.
 *
 * Newsreader declara interlineado normal de 1.000 em y Georgia 1.136: un
 * titular sin `line-height` propio se encoge cuando la fuente llega y empuja
 * hacia arriba lo que tiene debajo. Con la cifra del mes justo debajo, eso es
 * el contenido moviendose delante de los ojos.
 */
describe("los titulares no saltan al llegar la fuente", () => {
  const css = read("styles.css");

  /** Reglas que usan la fuente de titulares, con su cuerpo. */
  const conDisplay = (css.match(/[^}]*\{[^}]*font-family:\s*var\(--font-display\)[^}]*\}/g) ?? []).map(
    (block) => block.trim()
  );

  it("hay titulares que mirar", () => {
    expect(conDisplay.length).toBeGreaterThan(3);
  });

  it("cada uno fija su interlineado", () => {
    const sinAltura = conDisplay
      .filter((block) => !/line-height:/.test(block))
      .map((block) => block.split("{")[0]!.trim());

    expect(sinAltura, "titulares sin line-height propio").toEqual([]);
  });

  it("y su peso, para que no cambie de Georgia a Newsreader", () => {
    // Georgia Bold es 700 por defecto en un h1; Newsreader solo trae el 600
    // cargado, y con font-synthesis: none el ancho cambia de golpe.
    const sinPeso = conDisplay
      .filter((block) => !/font-weight:/.test(block))
      .map((block) => block.split("{")[0]!.trim());

    expect(sinPeso, "titulares sin font-weight propio").toEqual([]);
  });
});
