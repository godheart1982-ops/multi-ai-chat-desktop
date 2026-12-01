import { describe, expect, it } from 'vitest';
import { ALL_AI_PROVIDERS, DEFAULT_FREE_TARGET_PROVIDERS } from '../../shared/constants';
import {
  DEFAULT_MODE_ROLE_ASSIGNMENTS,
  replaceModeRoleProvider,
} from '../ui/modeRoleAssignment';
import {
  activeProvidersForStandby,
  defaultSettings,
  normalizeSettings,
} from '../ui/settingsModel';

describe('active AI providers', () => {
  it('uses Kimi in the Claude seat and keeps the four-provider invariant', () => {
    const settings = normalizeSettings({ useKimi: true, openProviders: ['kimi', 'claude', 'meta'], presentation: { claude: 'center' } });
    expect(settings.activeProviders).toEqual(['chatgpt', 'kimi', 'gemini', 'grok']);
    expect(settings.openProviders).toEqual(['kimi']);
    expect(settings.presentation.claude).toBe('chip');
    expect(settings.presentation.kimi).toBe('side');
    expect(settings.modeRoles.consult.reviewer).toBe('kimi');
    expect(activeProvidersForStandby('grok', true)).toEqual(['chatgpt', 'kimi', 'gemini', 'meta']);
    expect(normalizeSettings({ useKimi: true, standbyProvider: 'claude' }).activeProviders).toEqual(settings.activeProviders);
  });

  it('keeps the original four providers active and Meta AI on standby by default', () => {
    const settings = defaultSettings();

    expect(settings.activeProviders).toEqual(DEFAULT_FREE_TARGET_PROVIDERS);
    expect(settings.presentation.meta).toBe('chip');
  });

  it('repairs invalid standby values to Meta AI and excludes standby from restore-open providers', () => {
    const settings = normalizeSettings({
      standbyProvider: 'not-a-provider',
      openProviders: ['chatgpt', 'meta'],
    });

    expect(settings.activeProviders).toEqual(DEFAULT_FREE_TARGET_PROVIDERS);
    expect(settings.openProviders).toEqual(['chatgpt']);
  });

  it('activates Meta AI when a core provider becomes standby and repairs its workflow seats', () => {
    const settings = normalizeSettings({
      settingsSchemaVersion: 2,
      standbyProvider: 'grok',
      modeRoles: DEFAULT_MODE_ROLE_ASSIGNMENTS,
      openProviders: ['grok', 'meta'],
    });

    expect(settings.activeProviders).toEqual([
      'chatgpt',
      'claude',
      'gemini',
      'meta',
    ]);
    expect(settings.openProviders).toEqual(['meta']);
    expect(settings.presentation.grok).toBe('chip');
    expect(settings.presentation.meta).toBe('side');
    expect(JSON.stringify(settings.modeRoles)).not.toContain('grok');
    for (const roles of Object.values(settings.modeRoles)) {
      expect(new Set(Object.values(roles))).toEqual(new Set(['chatgpt', 'claude', 'gemini', 'meta']));
    }
  });

  it('supports every four-provider selection, including DeepSeek, Doubao, Qwen, Claude, Kimi and Meta AI', () => {
    const combos: (typeof ALL_AI_PROVIDERS)[number][][] = [];
    const pick = (start: number, current: (typeof ALL_AI_PROVIDERS)[number][]) => {
      if (current.length === 4) {
        combos.push([...current]);
        return;
      }
      for (let i = start; i < ALL_AI_PROVIDERS.length; i += 1) {
        current.push(ALL_AI_PROVIDERS[i]);
        pick(i + 1, current);
        current.pop();
      }
    };
    pick(0, []);
    expect(combos.length).toBe(330);

    for (const activeProviders of combos) {
      const settings = normalizeSettings({ activeProviders, openProviders: ALL_AI_PROVIDERS });
      expect(settings.activeProviders).toEqual(activeProviders);
      expect(settings.openProviders).toEqual(activeProviders);
      for (const roles of Object.values(settings.modeRoles)) {
        expect(new Set(Object.values(roles))).toEqual(new Set(activeProviders));
      }
    }
  });

  it('allows enabling anywhere from 1 to all 9 providers and recovers from empty, duplicated, or unknown lists', () => {
    expect(normalizeSettings({ activeProviders: ['kimi', 'meta'] }).activeProviders).toEqual(['kimi', 'meta']);
    expect(
      normalizeSettings({ activeProviders: ['chatgpt', 'claude', 'gemini', 'grok', 'kimi', 'deepseek', 'doubao', 'qwen', 'wenxin', 'mistral'] }).activeProviders,
    ).toEqual(['chatgpt', 'claude', 'gemini', 'grok', 'kimi', 'deepseek', 'doubao', 'qwen', 'wenxin', 'mistral']);
    expect(normalizeSettings({ activeProviders: ALL_AI_PROVIDERS }).activeProviders).toEqual(ALL_AI_PROVIDERS);

    for (const activeProviders of [[], ['kimi', 'grok', 'kimi', 'meta'], ['kimi', 'meta', 'grok', 'unknown']]) {
      expect(normalizeSettings({ activeProviders }).activeProviders).toEqual(DEFAULT_FREE_TARGET_PROVIDERS);
    }
  });

  it('does not let a stale standby center consume the active provider center slot', () => {
    const settings = normalizeSettings({
      standbyProvider: 'grok',
      presentation: {
        chatgpt: 'side',
        claude: 'side',
        gemini: 'side',
        grok: 'center',
        meta: 'center',
      },
    });

    expect(settings.presentation.grok).toBe('chip');
    expect(settings.presentation.meta).toBe('center');
  });

  it('moves every seat owned by the newly selected standby to the previous standby', () => {
    const swapped = replaceModeRoleProvider(DEFAULT_MODE_ROLE_ASSIGNMENTS, 'grok', 'meta');

    expect(JSON.stringify(swapped)).not.toContain('grok');
    expect(JSON.stringify(swapped)).toContain('meta');
    expect(DEFAULT_MODE_ROLE_ASSIGNMENTS.debate.judge).toBe('grok');
  });
});
