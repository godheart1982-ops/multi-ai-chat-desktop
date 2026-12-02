import type { AIProvider } from '../../shared/types';

const PROVIDER_ERROR_PATTERN = /^\[Error:\s*([\s\S]*?)\]$/;
const SEND_NOT_ACCEPTED_SUFFIX = 'send was not accepted; draft is still in composer';
const GEMINI_TRANSIENT_REFUSAL_REASON = 'gemini returned a transient canned refusal';
const GEMINI_TRANSIENT_REFUSAL_PATTERNS: readonly RegExp[] = [
  /^我只是一个文本\s*AI[，,]?\s*在这方面没法帮到你[。.]?$/i,
  /^我只是一個文字\s*AI[，,]?\s*在這方面無法幫到你[。.]?$/i,
  /^(?:我只是一个|身为一个)语言模型[，,]?\s*(?:不具备这方面的信息或能力[，,]?\s*因此)?(?:我)?(?:无法|没法|没办法|不能)(?:帮你|帮到你|协助|处理|提供这方面的帮助)[^。.\n]{0,20}[。.]?$/i,
  /^(?:我只是一個|身為一個)語言模型[，,]?\s*(?:不具備這方面的資訊或能力[，,]?\s*因此)?(?:我)?(?:無法|沒法|沒辦法|不能)(?:幫你|幫到你|協助|處理|提供這方面的幫助)[^。.\n]{0,20}[。.]?$/i,
  /^I(?:'m| am) (?:just )?a (?:text-based AI|language model),? and (?:I )?(?:can(?:'t|not) assist with that|don't have the capacity to help with that)\.?$/i,
  /^I(?:'m| am) a text-based AI,? and that is outside of my capabilities\.?$/i,
  /^I seem to be encountering an error\. Can I try something else for you\??$/i,
];

export function isGeminiTransientRefusal(provider: AIProvider | undefined, text: string): boolean {
  if (provider !== 'gemini') return false;
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length > 160) return false;
  return GEMINI_TRANSIENT_REFUSAL_PATTERNS.some((pattern) => pattern.test(normalized));
}

export class ProviderResponseError extends Error {
  readonly provider: AIProvider;
  readonly response: string;

  constructor(provider: AIProvider, response: string, reason: string) {
    super(reason);
    this.name = 'ProviderResponseError';
    this.provider = provider;
    this.response = response;
  }
}

const PROVIDER_PAGE_RELOADED_REASON = 'provider page reloaded during its turn';

export class ProviderPageReloadedError extends ProviderResponseError {
  constructor(provider: AIProvider) {
    super(provider, `[Error: ${PROVIDER_PAGE_RELOADED_REASON}]`, PROVIDER_PAGE_RELOADED_REASON);
    this.name = 'ProviderPageReloadedError';
  }
}

export function isProviderPageReloadedError(error: unknown): error is ProviderPageReloadedError {
  return error instanceof ProviderPageReloadedError;
}

export function providerResponseError(provider: AIProvider, response: string): ProviderResponseError | undefined {
  const trimmed = response.trim();
  const match = PROVIDER_ERROR_PATTERN.exec(trimmed);
  if (match) return new ProviderResponseError(provider, trimmed, match[1].trim());
  if (isGeminiTransientRefusal(provider, trimmed)) {
    return new ProviderResponseError(provider, trimmed, GEMINI_TRANSIENT_REFUSAL_REASON);
  }
  return undefined;
}

export function isRetryableSendRejection(error: ProviderResponseError): boolean {
  const lower = error.message.toLowerCase();
  return (
    lower === `${error.provider} ${SEND_NOT_ACCEPTED_SUFFIX}` ||
    lower === GEMINI_TRANSIENT_REFUSAL_REASON
  );
}
