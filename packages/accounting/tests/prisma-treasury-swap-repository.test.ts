import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Money } from '@corebiz/shared-kernel';
import { TreasurySwap } from '../src/domain/model/treasury-swap';
import { PrismaTreasurySwapRepository } from '../src/infrastructure/prisma/prisma-treasury-swap-repository';

const tenantId = '018e245a-0000-7000-8000-000000000001';
const swapId = '018e245a-0000-7000-8000-000000000002';
const sourceAccountId = '018e245a-0000-7000-8000-000000000003';
const targetAccountId = '018e245a-0000-7000-8000-000000000004';
const feeAccountId = '018e245a-0000-7000-8000-000000000005';
const journalEntryId = '018e245a-0000-7000-8000-000000000006';
const operatorUserId = '018e245a-0000-7000-8000-000000000007';
const date = new Date('2026-11-24T10:00:00.000Z');
const createdAt = new Date('2026-11-24T10:01:00.000Z');

function aSwap(): TreasurySwap {
  const result = TreasurySwap.create({
    id: swapId,
    tenantId,
    swapNumber: 7n,
    date,
    sourceAccountId,
    sourceCurrency: 'USD',
    sourceAmount: Money.fromMinor(100_000n, 'USD'),
    targetAccountId,
    targetCurrency: 'VES',
    targetAmount: Money.fromMinor(36_500_000n, 'VES'),
    feeAccountId,
    feeAmount: Money.fromMinor(250n, 'VES'),
    exchangeRateScaled: 3_650_000_000n,
    counterpartyReference: 'REF-SYNTHETIC-001',
    operatorUserId,
    description: 'Operación sintética de prueba',
    journalEntryId,
    status: 'COMPLETED',
    createdAt,
  });

  if (!result.ok) {
    throw new Error(`No se pudo construir el swap de prueba: ${result.error.kind}`);
  }

  return result.value;
}

function aRow() {
  return {
    id: swapId,
    tenant_id: tenantId,
    swap_number: 7n,
    date,
    source_account_id: sourceAccountId,
    source_currency: 'USD',
    source_amount_minor: 100_000n,
    target_account_id: targetAccountId,
    target_currency: 'VES',
    target_amount_minor: 36_500_000n,
    fee_account_id: feeAccountId,
    fee_amount_minor: 250n,
    exchange_rate_scaled: 3_650_000_000n,
    counterparty_reference: 'REF-SYNTHETIC-001',
    operator_user_id: operatorUserId,
    description: 'Operación sintética de prueba',
    journal_entry_id: journalEntryId,
    status: 'COMPLETED',
    created_at: createdAt,
  };
}

describe('PrismaTreasurySwapRepository', () => {
  let findFirst: ReturnType<typeof vi.fn>;
  let findMany: ReturnType<typeof vi.fn>;
  let upsert: ReturnType<typeof vi.fn>;
  let repository: PrismaTreasurySwapRepository;

  beforeEach(() => {
    findFirst = vi.fn();
    findMany = vi.fn();
    upsert = vi.fn();
    repository = new PrismaTreasurySwapRepository({
      treasury_swaps: { findFirst, findMany, upsert },
    } as never);
  });

  it('filtra por tenant al buscar por id y reconstruye el agregado', async () => {
    findFirst.mockResolvedValue(aRow());

    const found = await repository.findById(tenantId, swapId);

    expect(findFirst).toHaveBeenCalledWith({
      where: { tenant_id: tenantId, id: swapId },
    });
    expect(found).not.toBeNull();
    expect(found?.swapNumber).toBe(7n);
    expect(found?.sourceAmount.minorUnits).toBe(100_000n);
    expect(found?.targetAmount.minorUnits).toBe(36_500_000n);
    expect(found?.targetAmount.currency).toBe('VES');
    expect(found?.createdAt).toEqual(createdAt);
  });

  it('devuelve null cuando el swap no pertenece al tenant', async () => {
    findFirst.mockResolvedValue(null);

    await expect(repository.findById('otro-tenant', swapId)).resolves.toBeNull();
  });

  it('calcula el siguiente correlativo solo dentro del tenant', async () => {
    findFirst.mockResolvedValue({ swap_number: 41n });

    await expect(repository.nextSwapNumber(tenantId)).resolves.toBe(42n);
    expect(findFirst).toHaveBeenCalledWith({
      where: { tenant_id: tenantId },
      orderBy: { swap_number: 'desc' },
      select: { swap_number: true },
    });
  });

  it('empieza el correlativo en uno cuando el tenant no tiene swaps', async () => {
    findFirst.mockResolvedValue(null);

    await expect(repository.nextSwapNumber(tenantId)).resolves.toBe(1n);
  });

  it('persiste el agregado completo con upsert por tenant y número', async () => {
    await repository.save(aSwap());

    expect(upsert).toHaveBeenCalledTimes(1);
    const args = upsert.mock.calls[0]?.[0] as
      | {
          where: { tenant_id_swap_number: { tenant_id: string; swap_number: bigint } };
          create: Record<string, unknown>;
          update: Record<string, unknown>;
        }
      | undefined;
    expect(args?.where).toEqual({
      tenant_id_swap_number: { tenant_id: tenantId, swap_number: 7n },
    });
    expect(args?.create).toMatchObject({
      id: swapId,
      tenant_id: tenantId,
      swap_number: 7n,
      source_currency: 'USD',
      source_amount_minor: 100_000n,
      target_currency: 'VES',
      target_amount_minor: 36_500_000n,
      fee_amount_minor: 250n,
      exchange_rate_scaled: 3_650_000_000n,
      journal_entry_id: journalEntryId,
      status: 'COMPLETED',
    });
    expect(args?.update).toMatchObject({
      counterparty_reference: 'REF-SYNTHETIC-001',
      description: 'Operación sintética de prueba',
      operator_user_id: operatorUserId,
    });
  });

  it('lista los swaps del tenant ordenados por fecha y correlativo', async () => {
    findMany.mockResolvedValue([aRow()]);

    const swaps = await repository.listByTenant(tenantId);

    expect(findMany).toHaveBeenCalledWith({
      where: { tenant_id: tenantId },
      orderBy: [{ date: 'desc' }, { swap_number: 'desc' }],
    });
    expect(swaps).toHaveLength(1);
    expect(swaps[0]?.id).toBe(swapId);
  });

  it('descarta filas que no satisfacen las invariantes del dominio', async () => {
    findMany.mockResolvedValue([{ ...aRow(), source_account_id: targetAccountId }]);

    await expect(repository.listByTenant(tenantId)).resolves.toEqual([]);
  });
});
