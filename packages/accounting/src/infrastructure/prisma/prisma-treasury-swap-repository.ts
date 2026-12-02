import type { Prisma, PrismaClient } from '@corebiz/prisma-client';
import { Money, type Currency } from '@corebiz/shared-kernel';
import {
  TreasurySwap,
  type TreasurySwapRepository,
  type TreasurySwapStatus,
} from '../../domain/index';

type DbExecutor = PrismaClient | Prisma.TransactionClient;

export class PrismaTreasurySwapRepository implements TreasurySwapRepository {
  constructor(private readonly client: DbExecutor) {}

  async findById(tenantId: string, id: string): Promise<TreasurySwap | null> {
    const row = await this.client.treasury_swaps.findFirst({
      where: {
        tenant_id: tenantId,
        id,
      },
    });

    if (!row) {
      return null;
    }

    return this.mapToDomain(row);
  }

  async nextSwapNumber(tenantId: string): Promise<bigint> {
    const latest = await this.client.treasury_swaps.findFirst({
      where: {
        tenant_id: tenantId,
      },
      orderBy: {
        swap_number: 'desc',
      },
      select: {
        swap_number: true,
      },
    });

    return latest ? latest.swap_number + 1n : 1n;
  }

  async save(swap: TreasurySwap): Promise<void> {
    await this.client.treasury_swaps.upsert({
      where: {
        tenant_id_swap_number: {
          tenant_id: swap.tenantId,
          swap_number: swap.swapNumber,
        },
      },
      create: {
        id: swap.id,
        tenant_id: swap.tenantId,
        swap_number: swap.swapNumber,
        date: swap.date,
        source_account_id: swap.sourceAccountId,
        source_currency: swap.sourceCurrency,
        source_amount_minor: swap.sourceAmount.minorUnits,
        target_account_id: swap.targetAccountId,
        target_currency: swap.targetCurrency,
        target_amount_minor: swap.targetAmount.minorUnits,
        fee_account_id: swap.feeAccountId,
        fee_amount_minor: swap.feeAmount.minorUnits,
        exchange_rate_scaled: swap.exchangeRateScaled,
        counterparty_reference: swap.counterpartyReference,
        operator_user_id: swap.operatorUserId,
        description: swap.description,
        journal_entry_id: swap.journalEntryId,
        status: swap.status,
        created_at: swap.createdAt,
      },
      update: {
        date: swap.date,
        source_account_id: swap.sourceAccountId,
        source_currency: swap.sourceCurrency,
        source_amount_minor: swap.sourceAmount.minorUnits,
        target_account_id: swap.targetAccountId,
        target_currency: swap.targetCurrency,
        target_amount_minor: swap.targetAmount.minorUnits,
        fee_account_id: swap.feeAccountId,
        fee_amount_minor: swap.feeAmount.minorUnits,
        exchange_rate_scaled: swap.exchangeRateScaled,
        counterparty_reference: swap.counterpartyReference,
        operator_user_id: swap.operatorUserId,
        description: swap.description,
        journal_entry_id: swap.journalEntryId,
        status: swap.status,
      },
    });
  }

  async listByTenant(tenantId: string): Promise<readonly TreasurySwap[]> {
    const rows = await this.client.treasury_swaps.findMany({
      where: {
        tenant_id: tenantId,
      },
      orderBy: [{ date: 'desc' }, { swap_number: 'desc' }],
    });

    const swaps: TreasurySwap[] = [];
    for (const row of rows) {
      const swap = this.mapToDomain(row);
      if (swap) {
        swaps.push(swap);
      }
    }
    return swaps;
  }

  private mapToDomain(row: {
    id: string;
    tenant_id: string;
    swap_number: bigint;
    date: Date;
    source_account_id: string;
    source_currency: string;
    source_amount_minor: bigint;
    target_account_id: string;
    target_currency: string;
    target_amount_minor: bigint;
    fee_account_id: string;
    fee_amount_minor: bigint;
    exchange_rate_scaled: bigint;
    counterparty_reference: string;
    operator_user_id: string;
    description: string;
    journal_entry_id: string;
    status: string;
    created_at: Date;
  }): TreasurySwap | null {
    const result = TreasurySwap.create({
      id: row.id,
      tenantId: row.tenant_id,
      swapNumber: row.swap_number,
      date: row.date,
      sourceAccountId: row.source_account_id,
      sourceCurrency: row.source_currency as Currency,
      sourceAmount: Money.fromMinor(row.source_amount_minor, row.source_currency as Currency),
      targetAccountId: row.target_account_id,
      targetCurrency: row.target_currency as Currency,
      targetAmount: Money.fromMinor(row.target_amount_minor, row.target_currency as Currency),
      feeAccountId: row.fee_account_id,
      feeAmount: Money.fromMinor(row.fee_amount_minor, row.target_currency as Currency),
      exchangeRateScaled: row.exchange_rate_scaled,
      counterpartyReference: row.counterparty_reference,
      operatorUserId: row.operator_user_id,
      description: row.description,
      journalEntryId: row.journal_entry_id,
      status: row.status as TreasurySwapStatus,
      createdAt: row.created_at,
    });

    return result.ok ? result.value : null;
  }
}
