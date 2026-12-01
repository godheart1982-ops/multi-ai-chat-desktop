import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MODE_ROLE_ASSIGNMENTS,
  assignModeRole,
  consultHasReviewer,
  consultInitialCount,
  keepModeRolesWithinProviders,
  migrateLegacyModeRoleAssignments,
  modeRoleFieldsForAssignment,
  normalizeModeRoleAssignments,
  setConsultIncludeReviewer,
  setConsultInitialCount,
  type ModeRoleAssignments,
} from '../ui/modeRoleAssignment';
import { defaultRolesForPreset } from '../ui/presetCatalogData';
import { mergeSettings, normalizeSettings, SETTINGS_SCHEMA_VERSION } from '../ui/settingsModel';

const LEGACY_MODE_ROLES: ModeRoleAssignments = {
  debate: { pro: 'chatgpt', con: 'claude', judge: 'gemini', summary: 'gemini' },
  consult: { first: 'chatgpt', second: 'gemini', reviewer: 'claude', summary: 'gemini' },
  coding: { planner: 'gemini', reviewer: 'chatgpt', coder: 'claude', tester: 'chatgpt' },
  roundtable: { first: 'claude', second: 'gemini', third: 'chatgpt', fourth: 'claude' },
  brainstorm: { first: 'claude', second: 'gemini', third: 'chatgpt', fourth: 'claude' },
};

describe('normalizeModeRoleAssignments', () => {
  it('uses every provider exactly once in each built-in four-role setup', () => {
    const expected = ['chatgpt', 'claude', 'gemini', 'grok'];
    for (const roles of Object.values(DEFAULT_MODE_ROLE_ASSIGNMENTS)) {
      expect([...Object.values(roles)].sort()).toEqual(expected);
    }
  });

  it('fills defaults for missing/garbage input', () => {
    expect(normalizeModeRoleAssignments(undefined)).toEqual(DEFAULT_MODE_ROLE_ASSIGNMENTS);
    expect(normalizeModeRoleAssignments({ debate: { pro: 'bogus' } }).debate.pro).toBe(
      DEFAULT_MODE_ROLE_ASSIGNMENTS.debate.pro,
    );
  });

  it('migrates exact legacy three-provider defaults without replacing custom modes', () => {
    const migrated = migrateLegacyModeRoleAssignments({
      ...LEGACY_MODE_ROLES,
      consult: { first: 'grok', second: 'gemini', reviewer: 'claude', summary: 'chatgpt' },
    });

    expect(migrated.debate).toEqual(DEFAULT_MODE_ROLE_ASSIGNMENTS.debate);
    expect(migrated.coding).toEqual(DEFAULT_MODE_ROLE_ASSIGNMENTS.coding);
    expect(migrated.roundtable).toEqual(DEFAULT_MODE_ROLE_ASSIGNMENTS.roundtable);
    expect(migrated.consult).toEqual({ first: 'grok', second: 'gemini', reviewer: 'claude', summary: 'chatgpt' });
  });

  it('runs the legacy migration only for unversioned saved settings', () => {
    expect(normalizeModeRoleAssignments(LEGACY_MODE_ROLES)).toEqual(LEGACY_MODE_ROLES);

    const upgraded = normalizeSettings({ modeRoles: LEGACY_MODE_ROLES });
    expect(upgraded.settingsSchemaVersion).toBe(SETTINGS_SCHEMA_VERSION);
    expect(upgraded.modeRoles).toEqual(DEFAULT_MODE_ROLE_ASSIGNMENTS);

    const savedCustom = mergeSettings(upgraded, { modeRoles: LEGACY_MODE_ROLES });
    expect(savedCustom.modeRoles).toEqual(LEGACY_MODE_ROLES);
    expect(normalizeSettings(savedCustom).modeRoles).toEqual(LEGACY_MODE_ROLES);
  });

  it('keeps valid overrides and allows the same provider in multiple roles', () => {
    const normalized = normalizeModeRoleAssignments({
      debate: { pro: 'gemini', con: 'claude', judge: 'gemini', summary: 'claude' },
    });
    expect(normalized.debate).toEqual({ pro: 'gemini', con: 'claude', judge: 'gemini', summary: 'claude' });
  });
});

describe('defaultRolesForPreset with custom assignments', () => {
  it('returns the customized roles for the mode', () => {
    const custom = assignModeRole(
      assignModeRole(DEFAULT_MODE_ROLE_ASSIGNMENTS, 'debate', 'pro', 'gemini'),
      'debate',
      'con',
      'claude',
    );
    expect(defaultRolesForPreset('debate', undefined, custom)).toMatchObject({ pro: 'gemini', con: 'claude' });
  });

  it('brainstorm preset uses its own independent brainstorm assignment', () => {
    const customRoundtable = assignModeRole(DEFAULT_MODE_ROLE_ASSIGNMENTS, 'roundtable', 'first', 'grok');
    expect(defaultRolesForPreset('free', 'brainstorm', customRoundtable)).toMatchObject({
      first: DEFAULT_MODE_ROLE_ASSIGNMENTS.brainstorm.first,
    });
    const customBrainstorm = assignModeRole(DEFAULT_MODE_ROLE_ASSIGNMENTS, 'brainstorm', 'first', 'grok');
    expect(defaultRolesForPreset('free', 'brainstorm', customBrainstorm)).toMatchObject({ first: 'grok' });
  });

  it('supports configurable consult initial responders (2-4) and optional reviewer', () => {
    const active = ['chatgpt', 'claude', 'gemini', 'grok'] as const;
    const expanded = setConsultInitialCount(DEFAULT_MODE_ROLE_ASSIGNMENTS, 4, active);
    expect(consultInitialCount(expanded.consult)).toBe(4);
    expect(new Set([expanded.consult.first, expanded.consult.second, expanded.consult.third, expanded.consult.fourth]).size).toBe(4);
    expect(modeRoleFieldsForAssignment('consult', expanded)).toEqual(['first', 'second', 'third', 'fourth', 'reviewer', 'summary']);

    const withoutReviewer = setConsultIncludeReviewer(expanded, false, active);
    expect(consultHasReviewer(withoutReviewer.consult)).toBe(false);
    expect(modeRoleFieldsForAssignment('consult', withoutReviewer)).toEqual(['first', 'second', 'third', 'fourth', 'summary']);

    const roundTripped = normalizeModeRoleAssignments(withoutReviewer);
    expect(roundTripped.consult).toEqual(withoutReviewer.consult);

    const repaired = keepModeRolesWithinProviders(expanded, ['chatgpt', 'deepseek', 'doubao', 'kimi']);
    expect(repaired.consult.third).toBeDefined();
    expect(repaired.consult.fourth).toBeDefined();
    for (const provider of Object.values(repaired.consult)) {
      expect(['chatgpt', 'deepseek', 'doubao', 'kimi']).toContain(provider);
    }
  });
});
