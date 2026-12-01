import { BRAINSTORM_ROUND_COUNT, DEFAULT_BRAINSTORM_ROLES } from '../../../shared/constants';
import type { BrainstormRoles } from '../../../shared/types';
import type { GraphEdge, GraphRole, StepNode, WorkflowGraph } from './types';

type BrainstormRole = 'first' | 'second' | 'third' | 'fourth' | 'fifth' | 'sixth';

const UI_LABELS: Record<BrainstormRole, string> = {
  first: 'First',
  second: 'Second',
  third: 'Third',
  fourth: 'Fourth',
  fifth: 'Fifth',
  sixth: 'Sixth',
};

function nodeId(round: number, role: BrainstormRole): string {
  return `round${round}_${role}`;
}

function activeSpeakersForRoles(rolesConfig: BrainstormRoles): BrainstormRole[] {
  const speakers: BrainstormRole[] = ['first', 'second'];
  if (rolesConfig.third) speakers.push('third');
  if (rolesConfig.third && rolesConfig.fourth) speakers.push('fourth');
  if (rolesConfig.third && rolesConfig.fourth && rolesConfig.fifth) speakers.push('fifth');
  if (rolesConfig.third && rolesConfig.fourth && rolesConfig.fifth && rolesConfig.sixth) speakers.push('sixth');
  return speakers;
}

function speakersForRound(speakers: readonly BrainstormRole[], round: number): BrainstormRole[] {
  const offset = (round - 1) % speakers.length;
  return Array.from({ length: speakers.length }, (_, index) => speakers[(offset + index) % speakers.length]);
}

function makeBrainstormNode(
  round: number,
  role: BrainstormRole,
  speakerPosition: number,
  speakersPerRound: number,
  hasSummarySeat: boolean,
): StepNode {
  return {
    kind: 'step',
    provider: { type: 'role', role },
    role: `B${round}`,
    label: {
      builder: 'label.brainstorm.round',
      args: [{ kind: 'literal', value: round }],
    },
    status: {
      builder: 'status.brainstorm.round',
      args: [
        { kind: 'literal', value: round },
        { kind: 'literal', value: speakerPosition },
      ],
    },
    prompt: {
      builder: 'brainstorm.buildPrompt',
      args: [
        { kind: 'input', name: 'question' },
        { kind: 'literal', value: round },
        { kind: 'literal', value: speakerPosition },
        { kind: 'history', name: 'brainstorm' },
        { kind: 'literal', value: speakersPerRound },
        { kind: 'literal', value: hasSummarySeat ? 1 : 0 },
      ],
    },
    output: `${nodeId(round, role)}Response`,
    policy: 'serialRunStep',
    appendHistory: {
      history: 'brainstorm',
      value: {
        round: { kind: 'literal', value: round },
        text: { kind: 'selfOutput' },
      },
    },
  };
}

export function buildBrainstormGraph(rolesConfig: BrainstormRoles = DEFAULT_BRAINSTORM_ROLES): WorkflowGraph {
  const speakers = activeSpeakersForRoles(rolesConfig);
  const includeSummary = Boolean(rolesConfig?.summary);
  const roles: Record<string, GraphRole> = {};
  for (const speaker of speakers) {
    const provider = rolesConfig[speaker] ?? DEFAULT_BRAINSTORM_ROLES.first;
    roles[speaker] = { defaultProvider: provider, uiLabel: UI_LABELS[speaker] };
  }
  if (includeSummary && rolesConfig.summary) {
    roles.summary = { defaultProvider: rolesConfig.summary, uiLabel: 'Summary' };
  }

  const order: { round: number; role: BrainstormRole; speakerPosition: number }[] = [];
  for (let round = 1; round <= BRAINSTORM_ROUND_COUNT; round += 1) {
    speakersForRound(speakers, round).forEach((role, index) => {
      order.push({ round, role, speakerPosition: index + 1 });
    });
  }

  const nodes: Record<string, StepNode> = Object.fromEntries(
    order.map(({ round, role, speakerPosition }) => [
      nodeId(round, role),
      makeBrainstormNode(round, role, speakerPosition, speakers.length, includeSummary),
    ]),
  );

  const ids = order.map(({ round, role }) => nodeId(round, role));
  if (includeSummary) {
    const summaryId = 'brainstorm_summary';
    ids.push(summaryId);
    nodes[summaryId] = {
      kind: 'step',
      provider: { type: 'role', role: 'summary' },
      role: 'summary',
      label: { builder: 'label.roundtable.summary' },
      status: { builder: 'status.roundtable.summary' },
      prompt: {
        builder: 'brainstorm.summary',
        args: [
          { kind: 'input', name: 'question' },
          { kind: 'history', name: 'brainstorm' },
        ],
      },
      output: 'brainstormSummaryResponse',
      policy: 'serialRunStep',
    };
  }
  const edges: GraphEdge[] = ids.slice(0, -1).map((from, index) => ({ from, to: ids[index + 1] }));

  return {
    schemaVersion: 1,
    id: 'brainstorm',
    version: 4,
    mode: 'free',
    start: ids[0],
    roles,
    preflight: {
      kind: 'serial',
      // Custom assignments may share a provider; the built-in default uses all four.
      requiredRoles: includeSummary ? [...speakers, 'summary'] : [...speakers],
    },
    nodes,
    edges,
    onComplete: { status: '' },
  };
}

export const brainstormGraph: WorkflowGraph = buildBrainstormGraph();
