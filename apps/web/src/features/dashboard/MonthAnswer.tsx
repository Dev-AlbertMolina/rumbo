import { calculateMonthBalance, formatDop, monthVerdict, type Movement } from "@ahorra/domain";

/**
 * Lo primero que se ve al abrir la app: la pregunta y su respuesta.
 *
 * Antes Inicio abria con la cifra disponible y tres cifras mas al lado, y la
 * persona tenia que hacer la cuenta en la cabeza. Una cifra sola no dice
 * nada: RD$28,500 es mucho el dia 2 y poco el dia 28. Lo que se quiere saber
 * al abrir una app de dinero es si se llega.
 *
 * La respuesta sale de como cierra el mes contando lo programado, no de una
 * regla de tres sobre lo gastado: los sanes, la tarjeta y el sueldo tienen
 * fecha, y el dia en que caen es justo lo que decide si alcanza.
 */
export function MonthAnswer({
  month,
  today,
  movements,
  availableCents,
  balanceCents
}: {
  month: string;
  today: string;
  movements: Movement[];
  availableCents: number;
  /** El dinero que hay ahora mismo, sin contar lo apartado para metas. */
  balanceCents: number;
}) {
  // Lo que decide si alcanza es el bolsillo, no el flujo del mes. El mes se
  // recorre dos veces: la primera para saber cuanto de ese bolsillo es de
  // este mes, la segunda arrancando con lo que habia al empezarlo.
  const flow = calculateMonthBalance(movements, month, today);
  const registeredSoFar =
    flow.lastRegisteredDay > 0 ? (flow.points[flow.lastRegisteredDay - 1]?.cents ?? 0) : 0;
  const balance = calculateMonthBalance(movements, month, today, balanceCents - registeredSoFar);
  const verdict = monthVerdict(balance, month);

  const thisMonth = today.slice(0, 7);
  const future = month > thisMonth;
  const past = month < thisMonth;
  const lastDay = !future && !past && verdict.daysLeft === 0;

  return (
    <div className="month-answer">
      {/* La pregunta es el titulo de la region: es lo que nombra la pantalla,
          y lo que oye quien navega por cabeceras. La cifra es la respuesta. */}
      <h1 className="month-answer-question" id="available-title">
        ¿Llego a fin de mes?
      </h1>
      <p className="month-answer-amount">{formatDop(availableCents)}</p>
      <p className="month-answer-verdict">{answer()}</p>
    </div>
  );

  function answer() {
    if (movements.length === 0) {
      // Sin nada que medir no hay nada que afirmar. Es lo primero que ve
      // alguien recien registrado, y tambien quien abre sin conexion.
      return "Todavía no hay nada que medir en este mes. Anota un ingreso o un gasto y te digo si llegas.";
    }

    if (future) {
      return (
        <>
          Este mes aún no empieza. Por ahora llevas programado{" "}
          <b>{formatDop(Math.abs(balance.endCents - (balanceCents - registeredSoFar)))}</b> de
          movimiento.
        </>
      );
    }

    const cuando = past
      ? "El mes ya cerró."
      : lastDay
        ? "Hoy es el último día del mes."
        : verdict.daysLeft === 1
          ? "Es lo que te queda para el día que falta."
          : `Es lo que te queda para los ${verdict.daysLeft} días que faltan.`;

    return (
      <>
        {cuando}{" "}
        {verdict.kind === "ok" && (
          <>
            A este ritmo{" "}
            <b className="is-ok">llegas con {formatDop(verdict.amountCents)} de sobra</b>.
          </>
        )}
        {verdict.kind === "tight" && (
          <>
            El mes cierra bien, pero{" "}
            <b className="is-tight">el día {verdict.firstShortDay} no te alcanza</b>: lo que entra
            después llega tarde.
          </>
        )}
        {verdict.kind === "short" && (
          <>
            A este ritmo <b className="is-short">te faltan {formatDop(verdict.amountCents)}</b> para
            cerrar el mes.
          </>
        )}
      </>
    );
  }
}
