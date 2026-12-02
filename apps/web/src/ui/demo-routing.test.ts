import { describe, expect, it } from 'vitest';
import { DEMO_LANDING_PATH } from './demo-routing';

describe('DEMO_LANDING_PATH', () => {
  it('lleva al dashboard después de iniciar la demo', () => {
    expect(DEMO_LANDING_PATH).toBe('/');
  });
});
