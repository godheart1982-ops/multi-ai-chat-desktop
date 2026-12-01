import {
  DEFAULT_ROUNDTABLE_ROLES,
  DEFAULT_ROUNDTABLE_ROUNDS,
  type RoundtableRoundCount,
  roundtablePhaseForRound,
} from '../../../shared/constants';
import type { RoundtableRoles } from '../../../shared/types';
import type { GraphEdge, StepNode, WorkflowGraph } from './types';

type RoundtableSeatRole = 'first' | 'second' | 'third' | 'fourth' | 'fifth' | 'sixth';
const SEAT_UI_LABELS: Record<RoundtableSeatRole, string> = {
  first: 'First',
  second: 'Second',
  third: 'Third',
  fourth: 'Fourth',
  fifth: 'Fifth',
  sixth: 'Sixth',
};

function nodeId(round: number, role: RoundtableSeatRole): string {
  return `round${round}_${role}`;
}

export function buildRoundtableGraph(
  rolesConfig?: RoundtableRoles,
  roundCount: RoundtableRoundCount = DEFAULT_ROUNDTABLE_ROUNDS,
): WorkflowGraph {
  const speakers: RoundtableSeatRole[] = ['first', 'second'];
  if (!rolesConfig) {
    speakers.push('third', 'fourth');
  } else {
    if (rolesConfig.third) {
      speakers.push('third');
      if (rolesConfig.fourth) {
        speakers.push('fourth');
        if (rolesConfig.fifth) {
          speakers.push('fifth');
          if (rolesConfig.sixth) speakers.push('sixth');
        }
      }
    }
  }
  const includeSummary = Boolean(rolesConfig?.summary);
  const totalRounds: RoundtableRoundCount =
    roundCount === 2 || roundCount === 3 || roundCount === 4 || roundCount === 5
      ? roundCount
      : DEFAULT_ROUNDTABLE_ROUNDS;

  const roles: WorkflowGraph['roles'] = {};
  for (const seat of speakers) {
    const defaultProvider =
      (DEFAULT_ROUNDTABLE_ROLES as Partial<Record<RoundtableSeatRole, RoundtableRoles['first']>>)[seat] ??
      rolesConfig?.[seat] ??
      DEFAULT_ROUNDTABLE_ROLES.first;
    roles[seat] = { defaultProvider, uiLabel: SEAT_UI_LABELS[seat] };
  }
  if (includeSummary && rolesConfig?.summary) {
    roles.summary = { defaultProvider: rolesConfig.summary, uiLabel: 'Summary' };
  }

  const order: string[] = [];
  const nodes: Record<string, StepNode> = {};

  for (let round = 1; round <= totalRounds; round += 1) {
    const phase = roundtablePhaseForRound(round, totalRounds);
    for (const speaker of speakers) {
      const id = nodeId(round, speaker);
      order.push(id);
      nodes[id] = {
        kind: 'step',
        provider: { type: 'role', role: speaker },
        role: `R${round}`,
        label: {
          builder: 'label.roundtable.round',
          args: [{ kind: 'literal', value: round }],
        },
        status: {
          builder: 'status.roundtable.speaker',
          args: [
            { kind: 'literal', value: round },
            { kind: 'literal', value: phase },
          ],
        },
        prompt: {
          builder: 'roundtable.buildPrompt',
          args: [
            { kind: 'input', name: 'question' },
            { kind: 'literal', value: round },
            { kind: 'providerName', provider: { type: 'role', role: speaker } },
            { kind: 'history', name: 'roundtable' },
            { kind: 'literal', value: totalRounds },
            { kind: 'literal', value: speakers.length },
          ],
        },
        output: `${id}Response`,
        policy: 'serialRunStep',
        appendHistory: {
          history: 'roundtable',
          value: {
            round: { kind: 'literal', value: round },
            text: { kind: 'selfOutput' },
          },
        },
      };
    }
  }

  if (includeSummary) {
    const summaryId = 'roundtable_summary';
    order.push(summaryId);
    nodes[summaryId] = {
      kind: 'step',
      provider: { type: 'role', role: 'summary' },
      role: 'summary',
      label: { builder: 'label.roundtable.summary' },
      status: { builder: 'status.roundtable.summary' },
      prompt: {
        builder: 'roundtable.summary',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'history', name: 'roundtable' },
        ],
      },
      output: 'roundtableSummaryResponse',
      policy: 'serialRunStep',
    };
  }

  const edges: GraphEdge[] = order.slice(0, -1).map((from, index) => ({ from, to: order[index + 1] }));
  const requiredRoles = includeSummary ? [...speakers, 'summary'] : [...speakers];

  return {
    schemaVersion: 1,
    id: 'roundtable',
    version: 5,
    mode: 'roundtable',
    start: order[0],
    roles,
    preflight: {
      kind: 'serial',
      // Custom assignments may share a provider; the built-in default uses all four.
      requiredRoles,
    },
    nodes,
    edges,
    onComplete: { status: '' },
  };
}

export const roundtableGraph: WorkflowGraph = buildRoundtableGraph();
