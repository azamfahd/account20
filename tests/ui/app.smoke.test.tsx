import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, waitFor } from '@testing-library/react';

// Keep the real module (so every import resolves), but silence every network-facing call.
vi.mock('../../src/services/firebase', async (importOriginal) => {
  const actual: any = await importOriginal();
  const noopUnsub = () => () => {};
  return {
    ...actual,
    subscribeToAuth: vi.fn(() => () => {}),
    subscribeToDeviceActivation: vi.fn(noopUnsub),
    subscribeToAllActivationRequests: vi.fn(noopUnsub),
    subscribeToOwnerNotices: vi.fn(noopUnsub),
    subscribeToAppVersion: vi.fn(noopUnsub),
    subscribeToAllUserProfiles: vi.fn(noopUnsub),
    fetchAllActivationRequestsOnce: vi.fn(async () => []),
    ensureDefaultAppVersionConfig: vi.fn(async () => {}),
    getLatestAppVersion: vi.fn(async () => null),
    signInWithGoogle: vi.fn(async () => { throw new Error('disabled in tests'); }),
    signOutGoogle: vi.fn(async () => {}),
  };
});

describe('App smoke test', () => {
  beforeAll(() => {
    // The app calls relative /api endpoints on startup; answer them locally.
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ exists: false }), { status: 200, headers: { 'Content-Type': 'application/json' } })));
  });

  it('renders the start screen with the trial notice and quick shortcuts', async () => {
    const { default: App } = await import('../../src/App');
    const { container, findByText, unmount } = render(<App />);

    expect(await findByText('النظام المحاسبي الذكي')).toBeInTheDocument();
    await waitFor(() => expect(container.textContent).toContain('المبيعات'));
    expect(container.textContent).toContain('المخزون');
    expect(container.textContent).toContain('العملاء');

    // Let pending database reads settle before tearing the tree down.
    await new Promise(r => setTimeout(r, 1000));
    unmount();
  });
});
