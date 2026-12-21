import type { Evidence } from './types';
import { getLocalDateString } from '../../utils/sanitize';

export const CLOUD_AI_ENABLED_STORAGE_KEY = '__SMART_ADVISOR_CLOUD_AI_ENABLED__';
export const CLOUD_AI_DAILY_USAGE_KEY = '__SMART_ADVISOR_CLOUD_AI_DAILY_USAGE__';
export const CLOUD_AI_DAILY_LIMIT = 40;

const PRIMARY_CLOUD_MODEL = 'gemini-4-hydrogen';
const FALLBACK_CLOUD_MODEL = 'gemini-3.5-flash-lite';
const PRIMARY_TIMEOUT_MS = 25_000;
const FALLBACK_TIMEOUT_MS = 35_000;
const MAX_EVIDENCE_CHARS = 9_000;
const MAX_HISTORY_TURNS = 6;

const SENSITIVE_FIELD_KEYS = new Set([
  'password',
  'passwordHash',
  'password_hash',
  'pin',
  'pinHash',
  'pin_hash',
  'licenseKey',
  'license_key',
  'salt',
  'token',
  'idToken',
  'ownerEmail',
  'requesterEmail'
]);

export interface CloudAIUsageStatus {
  date: string;
  count: number;
  limit: number;
  remaining: number;
}

export interface CloudGeminiRequest {
  query: string;
  intentName: string;
  evidences: Evidence[];
  localDraftAnswer?: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  currency?: string;
  storeName?: string;
}

export interface CloudGeminiResult {
  answer: string;
  modelUsed: string;
  remainingQuota: number;
}

function getTodayKey(): string {
  try {
    return getLocalDateString();
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function isCloudAIPreferenceEnabled(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(CLOUD_AI_ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setCloudAIPreferenceEnabled(enabled: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CLOUD_AI_ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {}
}

export function getCloudAIDailyUsage(todayOverride?: string): CloudAIUsageStatus {
  const today = todayOverride || getTodayKey();
  let count = 0;
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(CLOUD_AI_DAILY_USAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { date?: string; count?: number };
        if (parsed?.date === today && typeof parsed.count === 'number' && Number.isFinite(parsed.count)) {
          count = Math.max(0, Math.floor(parsed.count));
        }
      }
    } catch {}
  }
  const remaining = Math.max(0, CLOUD_AI_DAILY_LIMIT - count);
  return { date: today, count, limit: CLOUD_AI_DAILY_LIMIT, remaining };
}

export function recordCloudAIUsage(todayOverride?: string): CloudAIUsageStatus {
  const current = getCloudAIDailyUsage(todayOverride);
  const nextCount = current.count + 1;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(
        CLOUD_AI_DAILY_USAGE_KEY,
        JSON.stringify({ date: current.date, count: nextCount })
      );
    } catch {}
  }
  return {
    date: current.date,
    count: nextCount,
    limit: CLOUD_AI_DAILY_LIMIT,
    remaining: Math.max(0, CLOUD_AI_DAILY_LIMIT - nextCount)
  };
}

function scrubSensitiveFields(value: unknown, depth = 0): unknown {
  if (depth > 5 || value == null) return value;
  if (typeof value === 'string') {
    return value.length > 1500 ? `${value.slice(0, 1500)}…` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 30).map((item) => scrubSensitiveFields(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_FIELD_KEYS.has(key)) continue;
      out[key] = scrubSensitiveFields(val, depth + 1);
    }
    return out;
  }
  return String(value);
}

/**
 * Compacts local accounting evidences and RAG excerpts into a clean, privacy-minimized JSON summary
 * so Gemini only receives relevant data and never sees passwords, hashes, tokens, or full tables.
 */
export function sanitizeEvidenceForCloud(evidences: Evidence[]): string {
  if (!Array.isArray(evidences) || evidences.length === 0) {
    return 'لا توجد بيانات رقمية مستخرجة مباشرة لهذا السؤال.';
  }

  const compact = evidences.slice(0, 8).map((ev, index) => ({
    index: index + 1,
    source: ev.source,
    tool: ev.metadata?.toolName || ev.metadata?.title || undefined,
    data: scrubSensitiveFields(ev.data)
  }));

  let serialized = '';
  try {
    serialized = JSON.stringify(compact, null, 2);
  } catch {
    serialized = compact.map((c) => `[${c.source}] ${String(c.data)}`).join('\n');
  }

  if (serialized.length > MAX_EVIDENCE_CHARS) {
    return `${serialized.slice(0, MAX_EVIDENCE_CHARS)}\n…(تم اختصار البقية لحماية الخصوصية والسرعة)`;
  }
  return serialized;
}

export function buildCloudSystemPrompt(params: {
  storeName?: string;
  currency?: string;
  intentName: string;
}): string {
  const storeLabel = params.storeName?.trim() || 'المتجر';
  const currencyLabel = params.currency?.trim() || 'ر.س';

  return [
    `أنت «المستشار المحاسبي الذكي» داخل نظام محاسبي وإدارة مخزون عربي خاص بـ «${storeLabel}».`,
    `العملة المعتمدة للعرض: ${currencyLabel}.`,
    `القصد المكتشف محلياً: ${params.intentName || 'GENERAL'}.`,
    '',
    'قواعد الدقة المحاسبية الصارمة (ممنوع مخالفتها):',
    '1. أجب باللغة العربية الواضحة والمنظمة وبأسلوب عملي ومختصر.',
    '2. اعتمد فقط على «الأدلة والبيانات المحاسبية الحية» و«مسودة التحليل المحلي» المرفقة لك من قاعدة البيانات المحلية.',
    '3. يمنع منعاً باتاً اختراع أو تخمين أي رقم أو اسم عميل أو صنف أو فاتورة غير موجودة في البيانات المرفقة.',
    '4. إذا كانت البيانات المرفقة غير كافية للإجابة بدقة، صرّح بوضوح أن المعلومة غير متوفرة حالياً في السجلات المرفقة واقترح السؤال الأنسب أو القسم المسؤول داخل البرنامج.',
    '5. عند الإجابة عن أسئلة «أقسام النظام» أو «كيف أستخدم»، اشرح الخطوات بوضوح وترتيب نقطي عملي.',
    '6. لا تطلب من المستخدم أي مفتاح API ولا تذكر تفاصيل تقنية داخلية عن الخوادم أو قواعد الحماية.'
  ].join('\n');
}

export function formatFriendlyCloudAIError(err: unknown): string {
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lower = rawMessage.toLowerCase();
  const code = typeof err === 'object' && err && 'code' in err ? String((err as any).code).toLowerCase() : '';

  if (lower.includes('offline') || lower.includes('network') || lower.includes('failed to fetch') || code.includes('unavailable')) {
    return 'لا يوجد اتصال مستقر بالإنترنت حالياً — تم الرد عبر المحرك المحلي.';
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return 'انتهت مهلة الاتصال بـ Gemini — تم الرد تلقائياً عبر المحرك المحلي.';
  }
  if (lower.includes('api has not been used') || lower.includes('not enabled') || lower.includes('firebase ai') || code.includes('ai/api-not-enabled')) {
    return 'خدمة Firebase AI Logic غير مفعّلة بعد على مشروع Firebase — تم الرد عبر المحرك المحلي.';
  }
  if (lower.includes('app check') || lower.includes('appcheck') || lower.includes('403') || code.includes('permission-denied')) {
    return 'تعذر التحقق من صلاحية الاتصال السحابي (App Check / الصلاحيات) — تم الرد عبر المحرك المحلي.';
  }
  if (lower.includes('quota') || lower.includes('429') || lower.includes('resource-exhausted') || lower.includes('rate limit')) {
    return 'تم بلوغ حد الاستخدام المؤقت لـ Gemini — تم الرد تلقائياً عبر المحرك المحلي.';
  }
  if (lower.includes('unauthenticated') || lower.includes('auth')) {
    return 'يلزم تسجيل الدخول بحساب Google لتفعيل الذكاء السحابي — تم الرد عبر المحرك المحلي.';
  }
  return 'تعذر الاتصال بالذكاء السحابي مؤقتاً — تم الرد تلقائياً عبر المحرك المحلي.';
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${timeoutMs}ms (${label})`));
    }, timeoutMs);
    promise.then(
      (res) => {
        clearTimeout(timer);
        resolve(res);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function isRetryableCloudError(err: unknown): boolean {
  const msg = String(err instanceof Error ? err.message : err || '').toLowerCase();
  if (
    msg.includes('app check') ||
    msg.includes('appcheck') ||
    /\b(?:400|401|403)\b/.test(msg)
  ) {
    return false;
  }
  return (
    msg.includes('timeout') ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('quota') ||
    msg.includes('overloaded') ||
    msg.includes('not found') ||
    msg.includes('model') ||
    msg.includes('unavailable') ||
    msg.includes('resource-exhausted')
  );
}

let cachedAIInstance: any = null;

async function getLazyFirebaseAI() {
  const [{ getAI, GoogleAIBackend }, { firebaseApp, ensureFirebaseAppCheck }] = await Promise.all([
    import('firebase/ai'),
    import('../firebase')
  ]);
  await ensureFirebaseAppCheck();
  if (!cachedAIInstance) {
    cachedAIInstance = getAI(firebaseApp, { backend: new GoogleAIBackend() });
  }
  return cachedAIInstance;
}

/**
 * Generates a grounded, accurate Arabic answer using Firebase AI Logic (Gemini)
 * with ZERO hardcoded or user-entered API keys, Google Sign-In gating, daily quota guardrail,
 * and automatic primary -> fallback model failover.
 */
export async function askCloudGeminiWithEvidence(
  req: CloudGeminiRequest
): Promise<CloudGeminiResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('offline');
  }

  const { getCloudAuth } = await import('../firebase');
  const currentUser = getCloudAuth()?.currentUser;
  if (!currentUser) {
    throw new Error('unauthenticated');
  }

  const usage = getCloudAIDailyUsage();
  if (usage.remaining <= 0) {
    throw new Error(`daily quota reached (${usage.limit}/${usage.limit})`);
  }

  const [{ getGenerativeModel, ThinkingLevel }, ai] = await Promise.all([
    import('firebase/ai'),
    getLazyFirebaseAI()
  ]);

  const systemInstruction = buildCloudSystemPrompt({
    storeName: req.storeName,
    currency: req.currency,
    intentName: req.intentName
  });

  const evidenceBlock = sanitizeEvidenceForCloud(req.evidences);
  const historyLines = (req.conversationHistory || [])
    .slice(-MAX_HISTORY_TURNS)
    .map((m) => `${m.role === 'user' ? 'المستخدم' : 'المساعد'}: ${String(m.content || '').slice(0, 500)}`)
    .join('\n');

  const draftSection = req.localDraftAnswer
    ? `\n\n--- مسودة التحليل المحلي (للتحقق من الأرقام فقط) ---\n${req.localDraftAnswer.slice(0, 4000)}`
    : '';

  const historySection = historyLines
    ? `\n\n--- سياق المحادثة الأخير ---\n${historyLines}`
    : '';

  const userPrompt = [
    `سؤال المستخدم: ${req.query}`,
    historySection,
    `\n\n--- الأدلة والبيانات المحاسبية الحية (المصدر الوحيد المعتمد للأرقام) ---\n${evidenceBlock}`,
    draftSection,
    '\n\nالمطلوب: قدّم إجابة عربية دقيقة ومباشرة ومنظمة تجيب عن سؤال المستخدم بالكامل بالاعتماد على البيانات المرفقة فقط.'
  ].join('');

  const runModelAttempt = async (modelName: string, thinkingLevel: string, timeoutMs: number): Promise<string> => {
    const model = getGenerativeModel(
      ai,
      {
        model: modelName,
        systemInstruction,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2048,
          thinkingConfig: { thinkingLevel }
        }
      },
      { timeout: timeoutMs }
    );

    const streamResult = await withTimeout(
      model.generateContentStream(userPrompt),
      timeoutMs,
      modelName
    );

    let fullText = '';
    for await (const chunk of streamResult.stream) {
      const part = chunk.text();
      if (part) fullText += part;
    }
    const cleaned = fullText.trim();
    if (!cleaned) {
      throw new Error(`Empty response from ${modelName}`);
    }
    return cleaned;
  };

  let answer = '';
  let modelUsed = PRIMARY_CLOUD_MODEL;
  try {
    answer = await runModelAttempt(PRIMARY_CLOUD_MODEL, ThinkingLevel.LOW, PRIMARY_TIMEOUT_MS);
  } catch (primaryErr) {
    if (!isRetryableCloudError(primaryErr)) {
      throw primaryErr;
    }
    modelUsed = FALLBACK_CLOUD_MODEL;
    answer = await runModelAttempt(FALLBACK_CLOUD_MODEL, ThinkingLevel.MINIMAL, FALLBACK_TIMEOUT_MS);
  }

  const nextUsage = recordCloudAIUsage();
  return {
    answer,
    modelUsed,
    remainingQuota: nextUsage.remaining
  };
}
