import Link from 'next/link';
import { apiForRequest } from '@/api/session';
import { listAccounts } from '@/api/accounting';
import { listDisbursements } from '@/api/disbursements';
import { Screen, TableFrame, Empty } from '@/ui/shell';
import { Badge } from '@/ui/feedback';
import { Card, SectionTitle, Stat } from '@/ui/primitives';
import { buttonClasses } from '@/ui/button';
import { NoAccess } from '@/ui/no-access';
import { can } from '@corebiz/domain';
import { ArrowLeft, DollarSign, ReceiptText, ShieldCheck, Truck } from 'lucide-react';
import { filterLiquidAssetAccounts } from '@/ui/account-filters';
import { ExpensesForm } from '@/ui/expenses-form';

export default async function ExpensesPage() {
  const { ctx } = await apiForRequest();

  if (!can(ctx.actor, 'accounting:read')) {
    return (
      <Screen title="Gastos Operativos & Logística">
        <NoAccess />
      </Screen>
    );
  }

  const [disbursements, accounts] = await Promise.all([
    listDisbursements().catch(() => []),
    listAccounts().catch(() => []),
  ]);

  const assetAccounts = filterLiquidAssetAccounts(accounts);
  const expenseAccounts = accounts.filter((a) => a.category === 'EXPENSE' || a.category === 'COGS');

  const defaultSourceAccount =
    assetAccounts.find((a) => a.code.startsWith('1.1.01') || a.code.startsWith('10')) ??
    assetAccounts[0];

  const defaultExpenseAccount =
    expenseAccounts.find((a) => a.code.startsWith('6.1.03') || a.code === '6020') ??
    expenseAccounts[0];

  const totalLogistics = disbursements.filter((d) => d.category === 'LOGISTICS').length;
  const totalCustoms = disbursements.filter((d) => d.category === 'CUSTOMS_DUTIES').length;

  return (
    <Screen
      title="Gastos Operativos, Logística & Desembolsos"
      subtitle="Registro de pagos operativos (fletes, servicios, aranceles, suministros) con asientos de partida doble automáticos"
      action={
        <Link href="/accounting" className={buttonClasses({ variant: 'secondary', size: 'sm' })}>
          <ArrowLeft className="size-3.5" />
          <span>Volver a Contabilidad</span>
        </Link>
      }
    >
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Total Egresos"
          value={String(disbursements.length)}
          icon={ReceiptText}
          tone="brand"
        />
        <Stat label="Logística & Fletes" value={String(totalLogistics)} icon={Truck} tone="amber" />
        <Stat
          label="Aduanas & Aranceles"
          value={String(totalCustoms)}
          icon={ShieldCheck}
          tone="violet"
        />
        <Stat label="Partida Doble" value="100% Cuadrada" icon={DollarSign} tone="emerald" />
      </div>

      {can(ctx.actor, 'accounting:write') && (
        <Card className="mb-8 p-4 sm:p-6">
          <ExpensesForm
            assetAccounts={assetAccounts.map((a) => ({ id: a.id, code: a.code, name: a.name }))}
            expenseAccounts={expenseAccounts.map((a) => ({
              id: a.id,
              code: a.code,
              name: a.name,
            }))}
            defaultSourceId={defaultSourceAccount?.id ?? ''}
            defaultExpenseId={defaultExpenseAccount?.id ?? ''}
          />
        </Card>
      )}

      <SectionTitle>Egresos Registrados</SectionTitle>
      {disbursements.length === 0 ? (
        <Empty>No hay egresos operativos ni gastos logísticos registrados.</Empty>
      ) : (
        <TableFrame>
          <thead>
            <tr className="border-b border-line bg-canvas text-xs text-muted">
              <th className="px-4 py-3 font-medium"># Egreso</th>
              <th className="px-4 py-3 font-medium">Categoría</th>
              <th className="px-4 py-3 font-medium">Beneficiario</th>
              <th className="px-4 py-3 font-medium">Comprobante</th>
              <th className="px-4 py-3 font-medium">Fecha</th>
              <th className="px-4 py-3 text-right font-medium">Monto</th>
              <th className="px-4 py-3 font-medium">Concepto</th>
              <th className="px-4 py-3 font-medium">Asiento</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {disbursements.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-mono font-medium text-ink">
                  #{d.disbursementNumber}
                </td>
                <td className="px-4 py-3">
                  <Badge tone={d.category === 'LOGISTICS' ? 'warn' : 'neutral'}>{d.category}</Badge>
                </td>
                <td className="px-4 py-3 text-ink">
                  <div className="font-medium">{d.beneficiary}</div>
                  {d.taxId && <div className="font-mono text-[11px] text-muted">{d.taxId}</div>}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-ink-soft">
                  {d.receiptNumber ?? 'N/A'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted">{d.date.slice(0, 10)}</td>
                <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-warn-ink">
                  {d.amount} {d.currency}
                </td>
                <td className="max-w-[200px] truncate px-4 py-3 text-muted">{d.notes}</td>
                <td className="px-4 py-3 font-mono text-xs">
                  <Link href="/accounting/journal-entries" className="text-brand hover:underline">
                    {d.journalEntryId.slice(0, 8)}...
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
      )}
    </Screen>
  );
}
