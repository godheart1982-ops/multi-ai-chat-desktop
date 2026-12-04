import type { AIProvider, ChatMode, ProviderState, WorkflowPresetId } from '../../shared/types';
import { DEFAULT_FREE_TARGET_PROVIDERS } from '../../shared/constants';
import { formatI18n, t } from '../i18n/t';
import type { Locale } from '../i18n/resolve';
import { isSendable } from '../workflow/sendability';
import { PRESET_CATALOG, defaultRolesForPreset, type PresetCatalogEntry } from './presetCatalogData';
import type { ModeRoleAssignments } from './modeRoleAssignment';

export function PresetCatalog({
  mode,
  selectedPresetId,
  onSelectPreset,
  locale = 'en',
  visiblePresetCount = PRESET_CATALOG.length,
  states,
  modeRoles,
  activeProviders,
  disabled = false,
  detailsPresetId,
  layout = 'wide',
}: {
  mode: ChatMode;
  selectedPresetId?: WorkflowPresetId;
  onSelectPreset: (presetId: WorkflowPresetId) => void;
  locale?: Locale;
  visiblePresetCount?: number;
  states?: Record<AIProvider, ProviderState>;
  modeRoles?: ModeRoleAssignments;
  activeProviders?: readonly AIProvider[];
  disabled?: boolean;
  detailsPresetId?: WorkflowPresetId;
  layout?: 'wide' | 'sidebar';
}) {
  const visiblePresets = PRESET_CATALOG.slice(0, visiblePresetCount);
  const quickMode = visiblePresetCount < PRESET_CATALOG.length;
  const activePresetId = selectedPresetId ?? mode;
  const detailPreset = PRESET_CATALOG.find((preset) => preset.id === detailsPresetId);
  return (
    <section aria-label={t('preset.catalog.aria', locale)} className="space-y-2">
      {layout === 'sidebar'
        ? renderPresetPills({
            presets: visiblePresets,
            onSelectPreset,
            locale,
            states,
            modeRoles,
            activeProviders,
            disabled,
            activePresetId,
          })
        : renderPresetGrid({
            presets: visiblePresets,
            onSelectPreset,
            locale,
            states,
            modeRoles,
            activeProviders,
            disabled,
            compact: false,
            className: quickMode
              ? 'grid gap-2 lg:grid-cols-3'
              : 'grid gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
            activePresetId,
          })}
      {detailPreset ? (
        <div className="ai-sister-preset-detail rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-xs dark:border-sky-900 dark:bg-sky-950/30">
          <div className="font-semibold text-sky-900 dark:text-sky-100">{t(detailPreset.displayNameKey, locale)}</div>
          <p className="mt-1 leading-relaxed text-zinc-700 dark:text-zinc-300">{t(detailPreset.descriptionKey, locale)}</p>
          {/* Own row, wrapping: the cost label runs from a few words to a full line
              (brainstorm), so an inline pill laid the panel out differently per preset. */}
          <span className="mt-2 inline-block rounded-full bg-white px-2 py-1 text-[0.6875rem] leading-relaxed text-zinc-600 dark:bg-zinc-900 dark:text-zinc-300">
            {presetCostLabel(detailPreset, locale, modeRoles)}
          </span>
        </div>
      ) : null}
    </section>
  );
}

function renderPresetGrid({
  presets,
  onSelectPreset,
  locale,
  states,
  modeRoles,
  activeProviders,
  disabled,
  className,
  compact = false,
  activePresetId,
  keyPrefix = 'preset',
}: {
  presets: PresetCatalogEntry[];
  onSelectPreset: (presetId: WorkflowPresetId) => void;
  locale: Locale;
  states?: Record<AIProvider, ProviderState>;
  modeRoles?: ModeRoleAssignments;
  activeProviders?: readonly AIProvider[];
  disabled: boolean;
  className: string;
  compact?: boolean;
  activePresetId: WorkflowPresetId;
  keyPrefix?: string;
}) {
  return (
    <div className={className}>
      {presets.map((preset) => {
        const selected = activePresetId === preset.id;
        const displayName = t(preset.displayNameKey, locale);
        const readiness = states ? presetReadiness(preset, states, locale, modeRoles, activeProviders) : undefined;
        return (
          <button
            key={`${keyPrefix}-${preset.id}`}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            disabled={disabled}
            className={`ai-sister-preset-card flex ${compact ? 'min-h-12 px-2 py-1.5' : 'min-h-14 px-3 py-2'} flex-col justify-center rounded-md border text-left transition ${
              selected ? 'border-sky-500 bg-sky-50 dark:bg-sky-950 text-sky-900 dark:text-zinc-50' : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-zinc-400 dark:hover:border-zinc-600'
            } disabled:cursor-not-allowed disabled:opacity-60`}
            aria-pressed={selected}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold">{displayName}</span>
              {readiness ? (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[0.6875rem] font-medium ${
                    readiness.ready
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                      : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {readiness.label}
                </span>
              ) : null}
            </span>
            {preset.metaKey ? <span className="mt-1 text-[0.6875rem] leading-none text-zinc-500 dark:text-zinc-400">{t(preset.metaKey, locale)}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

// The sidebar has to leave height for the embedded provider page, so presets collapse to one row of
// pills: the name plus a readiness dot, with the time estimate and readiness text in the tooltip.
function renderPresetPills({
  presets,
  onSelectPreset,
  locale,
  states,
  modeRoles,
  activeProviders,
  disabled,
  activePresetId,
}: {
  presets: readonly PresetCatalogEntry[];
  onSelectPreset: (presetId: WorkflowPresetId) => void;
  locale: Locale;
  states?: Record<AIProvider, ProviderState>;
  modeRoles?: ModeRoleAssignments;
  activeProviders?: readonly AIProvider[];
  disabled?: boolean;
  activePresetId: WorkflowPresetId;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {presets.map((preset) => {
        const selected = activePresetId === preset.id;
        const displayName = t(preset.displayNameKey, locale);
        const readiness = states ? presetReadiness(preset, states, locale, modeRoles, activeProviders) : undefined;
        const tooltip = [preset.metaKey ? t(preset.metaKey, locale) : undefined, readiness?.label]
          .filter((part): part is string => typeof part === 'string')
          .join(' · ');
        return (
          <button
            key={`pill-${preset.id}`}
            type="button"
            onClick={() => onSelectPreset(preset.id)}
            disabled={disabled}
            aria-pressed={selected}
            title={tooltip || undefined}
            className={`ai-sister-preset-card flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
              selected
                ? 'border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-zinc-50'
                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600'
            }`}
          >
            <span className="truncate">{displayName}</span>
            {readiness ? (
              <>
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    readiness.ready ? 'bg-emerald-500' : 'bg-zinc-300 dark:bg-zinc-600'
                  }`}
                  aria-hidden="true"
                />
                <span className="sr-only">{readiness.label}</span>
              </>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function presetCostLabel(
  preset: PresetCatalogEntry,
  locale: Locale,
  modeRoles?: ModeRoleAssignments,
): string {
  const roles = defaultRolesForPreset(preset.graphId, preset.id, modeRoles);
  const roleCount = roles ? Object.keys(roles).length : preset.requiredProviders.length;
  const loginCount = roles ? new Set(Object.values(roles)).size : preset.requiredProviders.length;
  return formatI18n(t(preset.costLabelKey, locale), { roles: roleCount, logins: loginCount });
}

function presetReadiness(
  preset: PresetCatalogEntry,
  states: Record<AIProvider, ProviderState>,
  locale: Locale,
  modeRoles?: ModeRoleAssignments,
  activeProviders?: readonly AIProvider[],
): { label: string; ready: boolean } {
  const roles = defaultRolesForPreset(preset.graphId, preset.id, modeRoles);
  const required = roles ? ([...new Set(Object.values(roles))] as AIProvider[]) : preset.requiredProviders;
  if (required.length === 0) {
    const providers = activeProviders ?? DEFAULT_FREE_TARGET_PROVIDERS;
    const readyCount = providers.filter((provider) => isSendable(states[provider])).length;
    return {
      label: formatI18n(t('preset.readinessAny', locale), { ready: readyCount }),
      ready: readyCount > 0,
    };
  }

  const readyCount = required.filter((provider) => isSendable(states[provider])).length;
  return {
    label: formatI18n(t('preset.readinessRequired', locale), { ready: readyCount, total: required.length }),
    ready: readyCount === required.length,
  };
}
