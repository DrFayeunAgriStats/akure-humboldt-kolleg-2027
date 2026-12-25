import {parseRatings, REVIEW_CRITERIA, type Ratings, weightedTotal} from './abstract-scorecard';

export const SYNTHETIC_ABSTRACT = {
  title: 'Simulated maize responses to mulch under late-season dry spells',
  subtheme: 'Climate-smart agriculture and food security',
  body: 'This fictional example assesses whether surface mulch improves grain yield under late-season dry spells. A simulated randomised complete block trial compared three mulch rates with an unmulched control in four blocks at one site. From the simulated data, the 4 t/ha rate yielded 3.8 t/ha compared with 3.1 t/ha for the control (difference 0.7 t/ha, simulated 95% CI 0.2 to 1.2). The intermediate rate gave a smaller response. The example suggests prioritising the 4 t/ha rate for further field tests. A single simulated site cannot establish a transferable recommendation.'
};

export type SyntheticAssessment = {
  ratings: Ratings;
  reasons: Record<keyof Ratings, string>;
  total: number;
  source: 'simulation' | 'model';
};

const sampleRatings: Ratings = {
  alignment:5, originality:2, significance:3, objective:4, methods:4, evidence:4,
  conclusions:4, structure:4, english:4, implications:3
};

const sampleReasons: SyntheticAssessment['reasons'] = {
  alignment:'Directly addresses moisture management and crop production under dry spells.',
  originality:'The example applies an established practice and does not explain a distinctive innovation.',
  significance:'The question is relevant but the background gives little context on the size of the problem.',
  objective:'The objective identifies the intervention, stress period and response.',
  methods:'The example specifies treatment structure, blocking and replication. The analysis is not described.',
  evidence:'The key contrast gives yields, a difference and uncertainty. The intermediate treatment is only described qualitatively.',
  conclusions:'The conclusion follows from the simulated contrast and acknowledges limited transferability.',
  structure:'The abstract moves logically from the question to the simulated findings and implication.',
  english:'The wording is clear and consistent throughout.',
  implications:'The example identifies a realistic next test, but does not explain where the work should be replicated.'
};

export function simulatedAssessment(): SyntheticAssessment {
  return {ratings:sampleRatings, reasons:sampleReasons, total:weightedTotal(sampleRatings), source:'simulation'};
}

export function providerTestConfigured(oidcToken?: string | null): boolean {
  return process.env.AI_ABSTRACT_SYNTHETIC_PROVIDER === 'true' &&
    Boolean(process.env.AI_ABSTRACT_REVIEW_MODEL?.trim() && gatewayCredential(oidcToken));
}

function gatewayCredential(oidcToken?: string | null) {
  return process.env.AI_GATEWAY_API_KEY?.trim() || oidcToken?.trim() ||
    process.env.VERCEL_OIDC_TOKEN?.trim();
}

export class SyntheticGatewayBillingError extends Error {
  constructor() {
    super('AI Gateway credits are unavailable.');
  }
}

export function parseSyntheticProviderScore(payload: unknown): SyntheticAssessment {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Invalid model output.');
  const fields = payload as Record<string, unknown>;
  const ratings = parseRatings(fields.ratings);
  const reasons = fields.reasons;
  if (!ratings || Object.keys(fields).length !== 2 || !reasons ||
      typeof reasons !== 'object' || Array.isArray(reasons) || Object.keys(reasons).length !== REVIEW_CRITERIA.length) {
    throw new Error('Incomplete model scorecard.');
  }
  const notes = {} as SyntheticAssessment['reasons'];
  for (const {id} of REVIEW_CRITERIA) {
    const reason = (reasons as Record<string, unknown>)[id];
    if (typeof reason !== 'string' || !reason.trim() || reason.length > 450) throw new Error('Invalid model comments.');
    notes[id] = reason.trim();
  }
  return {ratings, reasons:notes, total:weightedTotal(ratings), source:'model'};
}

/** The provider receives a fixed fictional abstract, never an abstract ID or user-supplied text. */
export async function runSyntheticModelAssessment(oidcToken?: string | null): Promise<SyntheticAssessment> {
  const credential = gatewayCredential(oidcToken);
  const model = process.env.AI_ABSTRACT_REVIEW_MODEL?.trim();
  if (process.env.AI_ABSTRACT_SYNTHETIC_PROVIDER !== 'true' || !credential || !model) {
    throw new Error('The synthetic model connection is not configured.');
  }
  const keys = REVIEW_CRITERIA.map(criterion=>criterion.id);
  const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method:'POST',
    headers:{'Content-Type':'application/json', Authorization:'Bearer '+credential},
    cache:'no-store',
    signal:AbortSignal.timeout(23000),
    body:JSON.stringify({
      model,
      temperature:0,
      max_tokens:1400,
      messages:[
        {role:'system',content:'Assess this fictional abstract using only the supplied rubric and evidence. Return one integer from 1 to 5 and a brief reason for each criterion. Do not give a conference decision.\n'+
          REVIEW_CRITERIA.map(criterion => criterion.id+' '+criterion.label+' — '+criterion.levels.map((level,index)=>(index+1)+' '+level).join('; ')).join('\n')},
        {role:'user',content:JSON.stringify(SYNTHETIC_ABSTRACT)}
      ],
      response_format:{type:'json_schema',json_schema:{name:'synthetic_abstract_scorecard',strict:true,schema:{
        type:'object',additionalProperties:false,required:['ratings','reasons'],properties:{
          ratings:{type:'object',additionalProperties:false,required:keys,
            properties:Object.fromEntries(keys.map(key=>[key,{type:'integer',enum:[1,2,3,4,5]}]))},
          reasons:{type:'object',additionalProperties:false,required:keys,
            properties:Object.fromEntries(keys.map(key=>[key,{type:'string'}]))}
        }
      }}}
    })
  });
  if (response.status === 402 || response.status === 403) {
    const failure = await response.json().catch(() => null);
    const message = failure?.error?.message;
    if (response.status === 402 || (typeof message === 'string' && /credit|billing|payment|credit card/i.test(message))) {
      throw new SyntheticGatewayBillingError();
    }
  }
  if (!response.ok) throw new Error('The test model did not return an assessment.');
  const result = await response.json();
  const choice = result.choices?.[0];
  if (choice?.finish_reason !== 'stop' || typeof choice.message?.content !== 'string') {
    throw new Error('The test model returned an incomplete assessment.');
  }
  return parseSyntheticProviderScore(JSON.parse(choice.message.content));
}
