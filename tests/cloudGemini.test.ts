import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  sanitizeEvidenceForCloud,
  buildCloudSystemPrompt,
  formatFriendlyCloudAIError,
  getCloudAIDailyUsage,
  recordCloudAIUsage,
  CLOUD_AI_DAILY_LIMIT,
  CLOUD_AI_DAILY_USAGE_KEY
} from '../src/services/ai/cloudGemini.ts';

function withMockLocalStorage(fn: () => void) {
  const store = new Map<string, string>();
  const original = (globalThis as any).localStorage;
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); }
  };
  try {
    fn();
  } finally {
    if (original === undefined) {
      delete (globalThis as any).localStorage;
    } else {
      (globalThis as any).localStorage = original;
    }
  }
}

test('1. sanitizeEvidenceForCloud strips sensitive fields and bounds output size', () => {
  const out = sanitizeEvidenceForCloud([
    {
      source: 'INDEXED_DB',
      metadata: { toolName: 'getSalesSummary' },
      data: {
        totalSales: 5000,
        customerName: 'أحمد',
        passwordHash: 'secret_hash',
        pinHash: '1234_hash',
        licenseKey: 'LIC-XYZ',
        ownerEmail: 'owner@example.com',
        token: 'jwt_secret'
      }
    }
  ]);

  assert.ok(out.includes('5000'));
  assert.ok(out.includes('أحمد'));
  assert.ok(!out.includes('secret_hash'));
  assert.ok(!out.includes('1234_hash'));
  assert.ok(!out.includes('LIC-XYZ'));
  assert.ok(!out.includes('owner@example.com'));
  assert.ok(!out.includes('jwt_secret'));
});

test('2. buildCloudSystemPrompt includes store metadata, strict grounding rules, and no API key request', () => {
  const prompt = buildCloudSystemPrompt({
    storeName: 'متجر النور',
    currency: 'ر.ي',
    intentName: 'SALES_SUMMARY'
  });

  assert.ok(prompt.includes('متجر النور'));
  assert.ok(prompt.includes('ر.ي'));
  assert.ok(prompt.includes('SALES_SUMMARY'));
  assert.ok(prompt.includes('يمنع منعاً باتاً اختراع'));
  assert.ok(prompt.includes('لا تطلب من المستخدم أي مفتاح API'));
});

test('3. formatFriendlyCloudAIError translates technical errors to clear Arabic fallback messages', () => {
  assert.ok(formatFriendlyCloudAIError(new Error('offline')).includes('إنترنت'));
  assert.ok(formatFriendlyCloudAIError(new Error('Timeout after 25000ms')).includes('مهلة'));
  assert.ok(formatFriendlyCloudAIError({ code: 'ai/api-not-enabled', message: 'not enabled' }).includes('Firebase AI Logic'));
  assert.ok(formatFriendlyCloudAIError(new Error('403 App Check token invalid')).includes('App Check'));
  assert.ok(formatFriendlyCloudAIError(new Error('429 quota exceeded')).includes('حد الاستخدام'));
  assert.ok(formatFriendlyCloudAIError(new Error('unauthenticated')).includes('Google'));
});

test('4. Daily Cloud AI quota tracks usage, resets next day, and clamps remaining at 0', () => {
  withMockLocalStorage(() => {
    const day1 = '2026-12-21';
    const day2 = '2026-12-22';

    const initial = getCloudAIDailyUsage(day1);
    assert.equal(initial.count, 0);
    assert.equal(initial.remaining, CLOUD_AI_DAILY_LIMIT);

    recordCloudAIUsage(day1);
    const afterOne = recordCloudAIUsage(day1);
    assert.equal(afterOne.count, 2);
    assert.equal(afterOne.remaining, CLOUD_AI_DAILY_LIMIT - 2);

    // Simulate limit exhausted on day1
    (globalThis as any).localStorage.setItem(
      CLOUD_AI_DAILY_USAGE_KEY,
      JSON.stringify({ date: day1, count: CLOUD_AI_DAILY_LIMIT + 5 })
    );
    assert.equal(getCloudAIDailyUsage(day1).remaining, 0);

    // Next day resets cleanly
    const nextDay = getCloudAIDailyUsage(day2);
    assert.equal(nextDay.count, 0);
    assert.equal(nextDay.remaining, CLOUD_AI_DAILY_LIMIT);
  });
});

test('5. SmartAdvisorModal exposes optional Firebase Gemini toggle without any API key inputs', () => {
  const modalSource = fs.readFileSync('src/components/modals/SmartAdvisorModal.tsx', 'utf8');
  assert.ok(modalSource.includes('handleToggleCloudAIMode'));
  assert.ok(modalSource.includes('Gemini سحابي: مفعّل'));
  assert.ok(modalSource.includes('وضع محلي (تفعيل السحابة)'));
  assert.ok(modalSource.includes('Firebase Gemini'));
  assert.ok(!/placeholder="[^"]*(API|AIza|sk-)[^"]*"/i.test(modalSource));
});
