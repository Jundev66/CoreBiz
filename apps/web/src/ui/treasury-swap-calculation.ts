function parseDecimal(value: string): number {
  return Number.parseFloat(value.replace(',', '.'));
}

export function computeTreasuryNetAmount(
  sourceAmount: string,
  exchangeRate: string,
  feeAmount: string,
): string {
  const source = parseDecimal(sourceAmount);
  const rate = parseDecimal(exchangeRate);
  const fee = parseDecimal(feeAmount) || 0;

  if (!Number.isFinite(source) || source <= 0 || !Number.isFinite(rate) || rate <= 0) {
    return '';
  }

  const net = Math.max(0, source / rate - fee);
  return net.toFixed(2);
}
