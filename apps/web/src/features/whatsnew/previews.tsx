import {
  calculateDebtProgress,
  calculateSummary,
  type Balance,
  type BudgetLimit,
  type Debt,
  type Goal,
  type Movement,
  type RecurringMovement
} from "@ahorra/domain";
import { OfflineBanner } from "../../components/OfflineBanner";
import { ToastCard } from "../../components/Toaster";
import { describeAuthError } from "../auth/authErrors";
import { BudgetUsage } from "../budget/BudgetUsage";
import { MonthBalanceChart } from "../dashboard/MonthBalanceChart";
import { CategoryChanges } from "../reports/CategoryChanges";
import { DebtKindPicker } from "../debts/DebtKindPicker";
import { DebtsPage } from "../debts/DebtsPage";
import { MovementCardList } from "../movements/MovementCardList";
import { ReceiptField } from "../../components/ReceiptField";
import { BalanceCard } from "../dashboard/BalanceCard";
import { BudgetAlertBanner } from "../budget/BudgetAlertBanner";
import { SanProgress } from "../debts/SanProgress";
import { GoalPaceNote } from "../goals/GoalPaceNote";
import { RecurrencesPanel } from "../movements/RecurrencesPanel";
import { ReminderCard } from "../settings/ReminderCard";
import { MonthAnswer } from "../dashboard/MonthAnswer";
import { BottomNav } from "../../components/layout/BottomNav";
import { StatusPill } from "../../components/StatusPill";
import { ICON_TEXT, Repeat } from "../../components/icons";
import { PageFallback } from "../../components/PageFallback";
import { MovementsPage } from "../movements/MovementsPage";
import { rememberFilters } from "../../app/viewMemory";
import { today } from "../../lib/format";

/**
 * Vistas previas de cada novedad.
 *
 * Monta los componentes reales de la app con datos de ejemplo, en vez de
 * dibujos que los imiten. Asi lo que se ve aqui es exactamente lo que se ve en
 * la app, y sigue siendolo cuando la interfaz cambie: no hay una captura que
 * envejezca ni un dibujo que haya que rehacer.
 */

const noop = () => undefined;

/** Fecha a `months` meses vista, para que los ejemplos no venzan con el tiempo. */
function monthsFromToday(months: number): string {
  const [year, month, day] = today().split("-").map(Number);
  const target = new Date(Date.UTC(year!, month! - 1 + months, day!));
  return target.toISOString().slice(0, 10);
}

const SPACE = "espacio-ejemplo";

const goal: Goal = {
  id: "meta-ejemplo",
  spaceId: SPACE,
  name: "Fondo de emergencia",
  targetCents: 100_000_00,
  savedCents: 30_000_00,
  targetDate: monthsFromToday(7),
  priority: "MEDIUM",
  status: "ACTIVE",
  createdAt: `${monthsFromToday(-1)}T12:00:00.000Z`
};

const limits: BudgetLimit[] = [
  { id: "l1", spaceId: SPACE, month: "2026-08", category: "Transporte", limitCents: 5_000_00 },
  { id: "l2", spaceId: SPACE, month: "2026-08", category: "Alimentacion", limitCents: 10_000_00 }
];

const expense = (id: string, category: string, amountCents: number): Movement => ({
  id,
  spaceId: SPACE,
  type: "EXPENSE",
  status: "REGISTERED",
  amountCents,
  effectiveDate: today(),
  description: category,
  category,
  createdAt: `${today()}T12:00:00.000Z`
});

const budgetSummary = calculateSummary([
  expense("m1", "Transporte", 6_200_00),
  expense("m2", "Alimentacion", 8_500_00)
]);

const balance: Balance = {
  openingCents: 15_000_00,
  incomeCents: 132_400_00,
  expenseCents: 88_900_00,
  contributionCents: 30_000_00,
  totalCents: 58_500_00,
  earmarkedCents: 30_000_00,
  freeCents: 28_500_00
};

const recurrences: RecurringMovement[] = [
  {
    id: "r1",
    spaceId: SPACE,
    type: "EXPENSE",
    frequency: "MONTHLY",
    amountCents: 25_000_00,
    description: "Alquiler",
    category: "Vivienda",
    startDate: monthsFromToday(-3),
    endDate: null,
    goalId: null,
    nextRunDate: monthsFromToday(1),
    active: true,
    createdAt: `${monthsFromToday(-3)}T12:00:00.000Z`
  },
  {
    id: "r2",
    spaceId: SPACE,
    type: "INCOME",
    frequency: "MONTHLY",
    amountCents: 65_000_00,
    description: "Sueldo",
    category: "Salario",
    startDate: monthsFromToday(-3),
    endDate: null,
    goalId: null,
    nextRunDate: monthsFromToday(1),
    active: true,
    createdAt: `${monthsFromToday(-3)}T12:00:00.000Z`
  },
  {
    id: "r3",
    spaceId: SPACE,
    type: "EXPENSE",
    frequency: "MONTHLY",
    amountCents: 750_00,
    description: "Streaming",
    category: "Otros gastos",
    startDate: monthsFromToday(-3),
    endDate: null,
    goalId: null,
    nextRunDate: monthsFromToday(1),
    active: false,
    createdAt: `${monthsFromToday(-3)}T12:00:00.000Z`
  }
];

const san: Debt = {
  id: "san-ejemplo",
  spaceId: SPACE,
  kind: "SAN",
  status: "ACTIVE",
  name: "San del trabajo",
  counterparty: "María",
  principalCents: 0,
  installmentCents: 5_000_00,
  members: 10,
  turnPosition: 7,
  dueDate: null,
  notes: null,
  paidCents: 20_000_00,
  createdAt: `${monthsFromToday(-4)}T12:00:00.000Z`
};

export function RecurrencePreview() {
  return (
    <RecurrencesPanel
      accessToken=""
      spaceId={SPACE}
      recurrences={recurrences}
      customCategories={[]}
      goals={[goal]}
      onSaved={noop}
    />
  );
}

export function BudgetAlertPreview() {
  return <BudgetAlertBanner limits={limits} summary={budgetSummary} />;
}

export function GoalPacePreview() {
  return (
    <div className="panel goal-card preview-goal">
      <h2>{goal.name}</h2>
      <div className="goal-meta">
        <span>Faltan RD$70,000</span>
        <span>Fecha objetivo</span>
      </div>
      <GoalPaceNote goal={goal} />
    </div>
  );
}

export function BalancePreview() {
  return <BalanceCard balance={balance} />;
}

export function SanPreview() {
  return (
    <article className="panel debt-card">
      <div className="debt-card-top">
        <div>
          <h2>{san.name}</h2>
          <p className="debt-counterparty">{san.counterparty}</p>
        </div>
      </div>
      <SanProgress debt={san} progress={calculateDebtProgress(san)} />
    </article>
  );
}

export function ReceiptPreview() {
  return (
    <div className="panel">
      <ReceiptField userId="" value={null} onChange={noop} />
    </div>
  );
}

export function OfflinePreview() {
  return <OfflineBanner online pending={2} onSync={noop} />;
}

const sampleDebts: Debt[] = [
  {
    id: "deuda-ejemplo",
    spaceId: SPACE,
    kind: "DEBT",
    status: "ACTIVE",
    name: "Tarjeta de crédito",
    counterparty: "Banco Popular",
    principalCents: 45_000_00,
    installmentCents: 0,
    members: null,
    turnPosition: null,
    dueDate: null,
    notes: null,
    paidCents: 32_000_00,
    createdAt: `${monthsFromToday(-5)}T12:00:00.000Z`
  },
  {
    id: "prestamo-ejemplo",
    spaceId: SPACE,
    kind: "LOAN",
    status: "ACTIVE",
    name: "Préstamo a Juan",
    counterparty: "Juan",
    principalCents: 15_000_00,
    installmentCents: 0,
    members: null,
    turnPosition: null,
    dueDate: null,
    notes: null,
    paidCents: 5_000_00,
    createdAt: `${monthsFromToday(-2)}T12:00:00.000Z`
  }
];

const sampleMovements: Movement[] = [
  {
    id: "mov-1",
    spaceId: SPACE,
    type: "EXPENSE",
    status: "REGISTERED",
    amountCents: 1_250_00,
    effectiveDate: today(),
    description: "Compra en el supermercado",
    category: "Alimentacion",
    createdAt: `${today()}T12:00:00.000Z`,
    receiptPath: "ejemplo/recibo.jpg"
  },
  {
    id: "mov-2",
    spaceId: SPACE,
    type: "INCOME",
    status: "REGISTERED",
    amountCents: 65_000_00,
    effectiveDate: today(),
    description: "Sueldo de este mes",
    category: "Salario",
    createdAt: `${today()}T12:00:00.000Z`,
    recurringMovementId: "r1"
  },
  {
    id: "mov-3",
    spaceId: SPACE,
    type: "EXPENSE",
    status: "SCHEDULED",
    amountCents: 25_000_00,
    effectiveDate: today(),
    description: "Alquiler",
    category: "Vivienda",
    createdAt: `${today()}T12:00:00.000Z`
  }
];

export function DebtsModulePreview() {
  return <DebtsPage accessToken="" spaceId={SPACE} debts={sampleDebts} onSaved={noop} />;
}

export function DebtKindPickerPreview() {
  return (
    <div className="panel">
      <DebtKindPicker value="DEBT" onChange={noop} />
    </div>
  );
}

export function MovementsMobilePreview() {
  return (
    <div className="panel">
      {/* La lista de movil se dibuja siempre aqui: la vista previa la ensena
          fuera de su ancho, y ocultarla dejaria el hueco vacio. */}
      <div className="movement-cards preview-forced">
        <MovementCardList movements={sampleMovements} onEdit={noop} />
      </div>
    </div>
  );
}

export function ReminderPreview() {
  return (
    <ReminderCard
      settings={{ enabled: true, time: "20:00" }}
      onChange={noop}
      initialPermission="granted"
    />
  );
}

/** Dos avisos seguidos, como se apilan al guardar con y sin conexion. */
export function ToastPreview() {
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      <ToastCard message="Gasto guardado" tone="success" />
      <ToastCard message="Guardado sin conexión: se sube solo cuando vuelva la señal" tone="info" />
    </div>
  );
}

/** Dia del mes en curso sin pasarse del ultimo, para que el ejemplo cuadre cualquier dia. */
function dayThisMonth(day: number): string {
  const [year, month] = today().split("-").map(Number);
  const days = new Date(year!, month!, 0).getDate();
  return `${today().slice(0, 7)}-${String(Math.min(Math.max(day, 1), days)).padStart(2, "0")}`;
}

function monthMovement(
  id: string,
  type: Movement["type"],
  status: Movement["status"],
  amountCents: number,
  day: number,
  description: string
): Movement {
  return {
    id,
    spaceId: SPACE,
    type,
    status,
    amountCents,
    effectiveDate: dayThisMonth(day),
    description,
    category: description,
    createdAt: `${today()}T12:00:00.000Z`
  };
}

/** Un mes con un bache antes de la quincena, contado desde hoy. */
export function MonthBalancePreview() {
  const now = Number(today().slice(8, 10));
  const movements = [
    monthMovement("b1", "INCOME", "REGISTERED", 32_000_00, 1, "Quincena"),
    monthMovement("b2", "EXPENSE", "REGISTERED", 18_000_00, Math.min(2, now), "Alquiler"),
    monthMovement("b3", "EXPENSE", "REGISTERED", 6_500_00, Math.min(6, now), "Supermercado"),
    monthMovement("b4", "EXPENSE", "REGISTERED", 4_200_00, Math.min(10, now), "Transporte"),
    monthMovement("b5", "EXPENSE", "REGISTERED", 2_800_00, now, "Luz"),
    monthMovement("b6", "EXPENSE", "SCHEDULED", 3_500_00, now + 1, "Tarjeta"),
    monthMovement("b7", "INCOME", "SCHEDULED", 32_000_00, now < 15 ? 15 : now + 3, "Quincena"),
    monthMovement("b8", "EXPENSE", "SCHEDULED", 9_000_00, now + 6, "Préstamo"),
    monthMovement("b9", "CONTRIBUTION", "SCHEDULED", 5_000_00, now + 9, "Ahorro")
  ];
  return <MonthBalanceChart movements={movements} month={today().slice(0, 7)} />;
}

/** Fijo en el dia 12 de 30, para que el ejemplo diga siempre lo mismo. */
const PACE_EXAMPLE = { ratio: 0.4, current: true };

export function BudgetPacePreview() {
  const rows = [
    { category: "Supermercado", spent: 7_000_00, limit: 10_000_00 },
    { category: "Salidas", spent: 1_600_00, limit: 4_000_00 }
  ];
  return (
    <div className="panel preview-budget-pace">
      <p className="budget-pace-legend">
        <i aria-hidden="true" /> Día 12 de 30: la marca muestra hasta dónde llegarías gastando
        parejo todo el mes.
      </p>
      {rows.map((row) => (
        <div className="budget-usage" key={row.category}>
          <strong>{row.category}</strong>
          <BudgetUsage spent={row.spent} limit={row.limit} elapsed={PACE_EXAMPLE} />
        </div>
      ))}
    </div>
  );
}

const changesNow = calculateSummary([
  expense("c1", "Supermercado", 12_300_00),
  expense("c2", "Salidas", 4_100_00),
  expense("c3", "Luz", 2_600_00),
  expense("c4", "Transporte", 3_200_00)
]);

const changesBefore = calculateSummary([
  expense("p1", "Supermercado", 10_000_00),
  expense("p2", "Salidas", 3_000_00),
  expense("p3", "Luz", 3_000_00),
  expense("p4", "Transporte", 4_000_00)
]);

export function CategoryChangesPreview() {
  return (
    <CategoryChanges
      summary={changesNow}
      previousSummary={changesBefore}
      month={today().slice(0, 7)}
    />
  );
}

/** El aviso de la pantalla de entrada cuando el servidor no contesta. */
export function ServiceErrorPreview() {
  return (
    <div className="panel">
      <p className="auth-error" role="alert">
        {describeAuthError(new TypeError("Failed to fetch"))}
      </p>
    </div>
  );
}

/**
 * Las tres novedades de la 1.0 que no son una pantalla nueva.
 *
 * Dos de ellas —que abra antes y que te devuelva donde estabas— no se pueden
 * retratar con una pantalla, porque lo que cambia es el tiempo y el camino. Lo
 * que si se puede es ensenar lo medido y el estado en el que te deja.
 */

/** Lo medido antes y despues, sobre la compilacion de produccion. */
const SPEED_ROWS = [
  {
    label: "Primera carga en el teléfono",
    unit: "KB",
    before: 541,
    after: 451,
    note: "lo que hay que descargar antes de ver algo"
  },
  {
    label: "Abrir el panel de movimiento, la primera vez",
    unit: "ms",
    before: 146,
    after: 83,
    note: "el tirón era el desenfoque del fondo"
  }
];

export function StartupSpeedPreview() {
  return (
    <div className="panel preview-speed">
      {SPEED_ROWS.map((row) => (
        <div key={row.label} className="preview-speed-row">
          <p className="preview-speed-label">
            {row.label} <span>{row.note}</span>
          </p>
          <div className="preview-speed-bars">
            <span className="preview-speed-bar is-before" style={{ width: "100%" }}>
              <i>Antes</i>
              <b>
                {row.before} {row.unit}
              </b>
            </span>
            <span
              className="preview-speed-bar is-after"
              style={{ width: `${Math.round((row.after / row.before) * 100)}%` }}
            >
              <i>Ahora</i>
              <b>
                {row.after} {row.unit}
              </b>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MonthSwitchPreview() {
  return (
    <div className="preview-month-switch">
      <div>
        <p className="preview-caption">Antes: la pantalla se vaciaba</p>
        <PageFallback />
      </div>
      <div>
        <p className="preview-caption">Ahora: se queda, apenas atenuado</p>
        {/* El mismo contenedor y la misma clase que usa la app al cambiar de
            mes, para que el atenuado que se ve aqui sea el de verdad. */}
        <div className="page-transition is-stale">
          <BalanceCard balance={balance} />
        </div>
      </div>
    </div>
  );
}

/**
 * La memoria de la pantalla de Movimientos, con su propio nombre.
 *
 * Montar aqui la pantalla de verdad obliga a darle un nombre aparte: si usara
 * el suyo, esta vista previa le cambiaria los filtros a quien este usando
 * Movimientos.
 */
const MEMORY_EXAMPLE_PATH = "/novedades/vuelves-donde-estabas";

rememberFilters(MEMORY_EXAMPLE_PATH, {
  query: "supermercado",
  type: "EXPENSE",
  status: "ALL",
  period: "ALL",
  rangeFrom: "",
  rangeTo: ""
});

export function ViewMemoryPreview() {
  return (
    <div className="preview-view-memory">
      <p className="preview-caption">
        Vuelves a Movimientos y sigue puesto lo que tenías: el filtro, la
        búsqueda y el sitio de la lista.
      </p>
      <MovementsPage
        movements={sampleMovements}
        onAdd={noop}
        onEdit={noop}
        viewPath={MEMORY_EXAMPLE_PATH}
      />
    </div>
  );
}

/** El Inicio nuevo, con el caso que mas importa: cierra bien pero hay un dia
    en que no alcanza. */
export function MonthAnswerPreview() {
  const mes = today().slice(0, 7);
  const dia = (d: number) => `${mes}-${String(d).padStart(2, "0")}`;
  const hoy = Number(today().slice(8, 10));
  const movimiento = (
    d: number,
    type: "INCOME" | "EXPENSE",
    cents: number,
    description: string
  ): Movement => ({
    id: `${type}-${d}`,
    spaceId: SPACE,
    type,
    status: d <= hoy ? "REGISTERED" : "SCHEDULED",
    amountCents: cents,
    effectiveDate: dia(d),
    description,
    category: "Alimentacion",
    createdAt: `${dia(1)}T12:00:00.000Z`
  });

  return (
    <div className="hero">
      <div>
        <MonthAnswer
          month={mes}
          today={today()}
          movements={[
            movimiento(1, "INCOME", 32_000_00, "Quincena"),
            movimiento(5, "EXPENSE", 18_000_00, "Alquiler"),
            movimiento(Math.min(hoy, 20), "EXPENSE", 11_500_00, "Supermercado"),
            movimiento(Math.min(28, hoy + 4), "INCOME", 32_000_00, "Quincena")
          ]}
          availableCents={2_500_00}
          balanceCents={2_500_00}
        />
      </div>
    </div>
  );
}

/** El peso del icono dice en que pestana estas. */
export function NavWeightPreview() {
  return (
    <div className="preview-nav">
      <BottomNav pathname="/metas" />
    </div>
  );
}

/** Lo que todavia no ha pasado, marcado sin que el color ocupe media pantalla. */
export function PendingMarkPreview() {
  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <StatusPill tone="registered" label="Registrado" />
        <StatusPill tone="scheduled" label="Programado" />
        <StatusPill tone="paused" label="En pausa" />
      </div>
      <span className="recurrence-badge pending">
        <Repeat size={ICON_TEXT} aria-hidden="true" />
        Se repite cada mes
      </span>
    </div>
  );
}
