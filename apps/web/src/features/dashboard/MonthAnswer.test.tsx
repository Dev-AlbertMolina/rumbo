import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Movement } from "@ahorra/domain";
import { MonthAnswer } from "./MonthAnswer";

const MONTH = "2026-11";

function movement(day: number, type: "INCOME" | "EXPENSE", amountCents: number): Movement {
  return {
    id: `${type}-${day}`,
    spaceId: "personal",
    type,
    status: day <= 24 ? "REGISTERED" : "SCHEDULED",
    amountCents,
    effectiveDate: `${MONTH}-${String(day).padStart(2, "0")}`,
    description: type === "INCOME" ? "Quincena" : "Gasto",
    category: "Alimentacion",
    createdAt: `${MONTH}-01T12:00:00.000Z`
  };
}

function renderAnswer(movements: Movement[], availableCents: number, balanceCents = 0) {
  return render(
    <MonthAnswer
      month={MONTH}
      today="2026-11-24"
      movements={movements}
      availableCents={availableCents}
      balanceCents={balanceCents}
    />
  );
}

/**
 * Inicio contesta una pregunta, no enseña un tablero.
 *
 * La cifra sola no dice nada: RD$28,500 es mucho el dia 2 y poco el dia 28.
 * Lo que la persona quiere saber al abrir la app es si llega, y con cuanto.
 */
describe("la respuesta del mes", () => {
  afterEach(() => cleanup());

  it("pregunta primero y contesta con una cifra", () => {
    const { container, getByRole } = renderAnswer(
      [movement(1, "INCOME", 64_000_00), movement(5, "EXPENSE", 35_500_00)],
      28_500_00
    );

    // La pregunta es el titulo de la pantalla y la cifra es la respuesta: es
    // lo que oye quien navega por cabeceras, y el orden en que se lee.
    const titulares = container.querySelectorAll("h1");
    expect(titulares).toHaveLength(1);
    expect(getByRole("heading", { level: 1 }).textContent).toMatch(/llego a fin de mes/i);
    expect(container.querySelector(".month-answer-amount")?.textContent).toMatch(/28,500/);
    expect(titulares[0]?.id, "el hero necesita el id para su nombre").toBe("available-title");
  });

  it("dice con cuanto llegas cuando el mes cierra bien", () => {
    const { container } = renderAnswer(
      [movement(1, "INCOME", 64_000_00), movement(5, "EXPENSE", 35_500_00)],
      28_500_00
    );

    expect(container.textContent).toMatch(/llegas con/i);
    expect(container.textContent).toMatch(/28,500/);
    expect(container.textContent).toMatch(/6 días/);
  });

  it("avisa del dia en que te quedas corto aunque el mes cierre bien", () => {
    const { container } = renderAnswer(
      [
        movement(1, "INCOME", 10_000_00),
        movement(26, "EXPENSE", 12_000_00),
        movement(28, "INCOME", 30_000_00)
      ],
      -2_000_00
    );

    // El aviso mira hacia delante: un bajon ya sobrevivido no es un aviso.
    expect(container.textContent).toMatch(/día 26/i);
  });

  it("dice cuanto falta cuando no llegas", () => {
    // Con RD$20,000 en el bolsillo y un pago de RD$35,000 programado para el
    // 27, faltan quince mil. Que el mes ya haya tenido movimientos no cambia
    // la cuenta: lo que decide es con cuanto se llega al pago.
    const { container } = renderAnswer(
      [movement(1, "INCOME", 20_000_00), movement(27, "EXPENSE", 35_000_00)],
      20_000_00,
      20_000_00
    );

    expect(container.textContent).toMatch(/te faltan/i);
    expect(container.textContent).toMatch(/15,000/);
  });

  it("no asusta cuando el gasto que viene cabe en el saldo que hay", () => {
    // El alquiler programado hunde el flujo del mes pero no el bolsillo de
    // quien tiene cien mil pesos. Lo que decide es el saldo, no el flujo.
    const movimientos = [movement(27, "EXPENSE", 20_000_00), movement(28, "INCOME", 64_000_00)];

    const { container } = renderAnswer(movimientos, 44_000_00, 100_000_00);

    expect(container.textContent).not.toMatch(/no te alcanza/i);
    expect(container.textContent).toMatch(/llegas con/i);
  });

  it("el ultimo dia del mes no dice que el mes ya cerro", () => {
    const { container } = render(
      <MonthAnswer
        month={MONTH}
        today="2026-11-30"
        movements={[movement(1, "INCOME", 20_000_00)]}
        availableCents={20_000_00}
        balanceCents={20_000_00}
      />
    );

    expect(container.textContent).not.toMatch(/ya cerró/i);
    expect(container.textContent).toMatch(/último día/i);
  });

  it("no afirma nada cuando todavia no hay nada que medir", () => {
    // Lo primero que ve alguien recien registrado, y tambien quien abre sin
    // conexion y sin nada en cache. "Llegas con RD$0 de sobra" es una
    // afirmacion sobre un mes del que no sabemos nada.
    const { container } = renderAnswer([], 0, 0);

    expect(container.textContent).not.toMatch(/llegas con/i);
    expect(container.textContent).toMatch(/anota/i);
  });

  it("un mes que aun no empieza se cuenta como lo que es", () => {
    const { container } = render(
      <MonthAnswer
        month="2026-12"
        today="2026-11-24"
        movements={[movement(1, "EXPENSE", 20_000_00)]}
        availableCents={0}
        balanceCents={50_000_00}
      />
    );

    expect(container.textContent).toMatch(/aún no empieza/i);
    expect(container.textContent).not.toMatch(/te queda para los/i);
  });
});
