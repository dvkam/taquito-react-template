import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

vi.mock('./Wallet', () => ({
  subscribeAccount: vi.fn((listener: (address: undefined, error: undefined) => void) => {
    listener(undefined, undefined);
    return vi.fn();
  }),
  connectWallet: vi.fn(),
  disconnectWallet: vi.fn(),
  getBalance: vi.fn(),
  getCounter: vi.fn(async () => '42'),
  sendTezos: vi.fn(),
  changeCounter: vi.fn(),
}));
vi.mock('./sapling/SaplingLab', () => ({ default: () => <p>Lab loaded</p> }));

async function renderApp() {
  vi.resetModules();
  const { default: App } = await import('./App');
  render(<App />);
  await screen.findByText('Current counter: 42');
}

beforeEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllEnvs());

it('leaves the Sapling lab out unless VITE_SAPLING_LAB is 1', async () => {
  // Explicit, so the result does not depend on the flag of the surrounding build.
  vi.stubEnv('VITE_SAPLING_LAB', undefined);
  await renderApp();
  expect(screen.queryByRole('button', { name: 'Open Sapling lab' })).toBeNull();
});

it('treats any other VITE_SAPLING_LAB value as off', async () => {
  vi.stubEnv('VITE_SAPLING_LAB', 'true');
  await renderApp();
  expect(screen.queryByRole('button', { name: 'Open Sapling lab' })).toBeNull();
});

it('offers the Sapling lab when VITE_SAPLING_LAB is 1', async () => {
  vi.stubEnv('VITE_SAPLING_LAB', '1');
  await renderApp();
  fireEvent.click(screen.getByRole('button', { name: 'Open Sapling lab' }));
  expect(await screen.findByText('Lab loaded')).toBeTruthy();
});
