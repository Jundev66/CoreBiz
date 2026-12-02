'use client';

import { useActionState } from 'react';
import { Truck } from 'lucide-react';
import { recordDisbursementAction, type DisbursementActionState } from '@/actions/disbursements';
import { Alert } from '@/ui/feedback';
import { CONTROL_CLASSES, LABEL_CLASSES } from '@/ui/field-classes';
import { buttonClasses } from '@/ui/button';

const INITIAL: DisbursementActionState = { status: 'idle' };

interface AccountOption {
  readonly id: string;
  readonly code: string;
  readonly name: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  InsufficientFunds:
    'Fondos insuficientes en la cuenta origen seleccionada para registrar este egreso.',
};

export function ExpensesForm({
  assetAccounts,
  expenseAccounts,
  defaultSourceId,
  defaultExpenseId,
}: {
  readonly assetAccounts: readonly AccountOption[];
  readonly expenseAccounts: readonly AccountOption[];
  readonly defaultSourceId: string;
  readonly defaultExpenseId: string;
}) {
  const [state, formAction, pending] = useActionState(recordDisbursementAction, INITIAL);

  return (
    <>
      {state.status === 'error' && state.error && (
        <Alert tone="danger" role="alert" className="mb-4">
          {ERROR_MESSAGES[state.error] ?? `No se pudo registrar el egreso (${state.error}).`}
        </Alert>
      )}
      {state.status === 'success' && state.message && (
        <Alert tone="success" role="status" className="mb-4">
          {state.message}
        </Alert>
      )}

      <div className="mb-4 flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-control bg-brand-soft text-brand">
          <Truck className="size-4" strokeWidth={2} />
        </span>
        <h2 className="text-base font-semibold text-ink">
          Registrar Nuevo Egreso Operativo o Flete
        </h2>
      </div>

      <form action={formAction} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="exp-date" className={LABEL_CLASSES}>
              Fecha del Pago
            </label>
            <input
              id="exp-date"
              type="date"
              name="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            />
          </div>

          <div>
            <label htmlFor="exp-category" className={LABEL_CLASSES}>
              Categoría del Gasto
            </label>
            <select
              id="exp-category"
              name="category"
              defaultValue="LOGISTICS"
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            >
              <option value="LOGISTICS">Logística, Fletes & Envíos</option>
              <option value="UTILITIES_RENT">Servicios Públicos & Alquiler</option>
              <option value="SUPPLIES">Suministros de Oficina & Operación</option>
              <option value="MAINTENANCE">Mantenimiento & Reparaciones</option>
              <option value="CUSTOMS_DUTIES">Aranceles & Trámites Aduanales</option>
              <option value="SERVICES">Servicios Profesionales</option>
              <option value="GENERAL">Otros Gastos Generales</option>
            </select>
          </div>

          <div>
            <label htmlFor="exp-beneficiary" className={LABEL_CLASSES}>
              Beneficiario / Proveedor
            </label>
            <input
              id="exp-beneficiary"
              type="text"
              name="beneficiary"
              placeholder="Ej: Fletes & Logística Nacional C.A."
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            />
          </div>

          <div>
            <label htmlFor="exp-tax-id" className={LABEL_CLASSES}>
              RIF / Identificación Fiscal
            </label>
            <input
              id="exp-tax-id"
              type="text"
              name="taxId"
              placeholder="Ej: J-12345678-9"
              className={`mt-1.5 font-mono ${CONTROL_CLASSES}`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="exp-receipt" className={LABEL_CLASSES}>
              N° Factura / Comprobante
            </label>
            <input
              id="exp-receipt"
              type="text"
              name="receiptNumber"
              placeholder="Ej: FAC-000492"
              className={`mt-1.5 font-mono ${CONTROL_CLASSES}`}
            />
          </div>

          <div>
            <label htmlFor="exp-source" className={LABEL_CLASSES}>
              Cuenta Origen (Fondos / Activo)
            </label>
            <select
              id="exp-source"
              name="sourceAccountId"
              defaultValue={defaultSourceId}
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            >
              {assetAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} - {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exp-account" className={LABEL_CLASSES}>
              Cuenta de Destino (Gasto)
            </label>
            <select
              id="exp-account"
              name="expenseAccountId"
              defaultValue={defaultExpenseId}
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            >
              {expenseAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} - {acc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exp-currency" className={LABEL_CLASSES}>
              Moneda
            </label>
            <select
              id="exp-currency"
              name="currency"
              defaultValue="USD"
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            >
              <option value="USD">USD</option>
              <option value="VES">VES</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="exp-amount" className={LABEL_CLASSES}>
              Monto
            </label>
            <input
              id="exp-amount"
              type="text"
              inputMode="decimal"
              name="amount"
              placeholder="0.00"
              className={`mt-1.5 font-mono tabular-nums ${CONTROL_CLASSES}`}
              required
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="exp-notes" className={LABEL_CLASSES}>
              Concepto / Justificación del Pago
            </label>
            <input
              id="exp-notes"
              type="text"
              name="notes"
              placeholder="Ej: Flete marítimo y despacho de contenedores al almacén central"
              className={`mt-1.5 ${CONTROL_CLASSES}`}
              required
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="submit" disabled={pending} className={buttonClasses({ size: 'md' })}>
            {pending ? 'Registrando...' : 'Registrar Egreso y Asentar en Libro Diario'}
          </button>
        </div>
      </form>
    </>
  );
}
