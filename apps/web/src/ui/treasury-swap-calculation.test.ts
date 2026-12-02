import { describe, expect, it } from 'vitest';
import { computeTreasuryNetAmount } from './treasury-swap-calculation';

describe('computeTreasuryNetAmount', () => {
  it('deriva el neto restando la comisión de la conversión', () => {
    expect(computeTreasuryNetAmount('100000', '50', '5')).toBe('1995.00');
  });

  it('acepta decimales con coma', () => {
    expect(computeTreasuryNetAmount('100000,50', '50,25', '5,25')).toBe('1984.81');
  });

  it('devuelve vacío mientras falte un dato válido', () => {
    expect(computeTreasuryNetAmount('', '50', '0')).toBe('');
    expect(computeTreasuryNetAmount('100000', '0', '0')).toBe('');
    expect(computeTreasuryNetAmount('100000', 'abc', '0')).toBe('');
  });

  it('nunca genera un neto negativo cuando la comisión supera el bruto', () => {
    expect(computeTreasuryNetAmount('100', '50', '99')).toBe('0.00');
  });
});
