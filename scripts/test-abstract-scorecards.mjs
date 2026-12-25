import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {panelScores, parseRatings, REVIEW_CRITERIA, weightedTotal} from '../lib/abstract-scorecard.ts';
registerHooks({
  resolve(specifier,context,nextResolve) {
    return nextResolve(specifier === './abstract-scorecard' ? './abstract-scorecard.ts' : specifier,context);
  }
});
const {
  parseSyntheticProviderScore, providerTestConfigured, runSyntheticModelAssessment,
  simulatedAssessment, SyntheticGatewayBillingError, SYNTHETIC_ABSTRACT
} = await import('../lib/synthetic-abstract-review.ts');

const ratings = score => Object.fromEntries(REVIEW_CRITERIA.map(criterion => [criterion.id,score]));
test('ten ratings have exactly 100 available points and reject malformed submissions',()=>{
  assert.equal(REVIEW_CRITERIA.length,10);
  assert.equal(weightedTotal(parseRatings(ratings(1))),20);
  assert.equal(weightedTotal(parseRatings(ratings(5))),100);
  assert.equal(weightedTotal(parseRatings({...ratings(4),methods:5})),83);
  assert.equal(parseRatings({...ratings(4),methods:6}),null);
  assert.equal(parseRatings({...ratings(4),methods:'4'}),null);
  assert.equal(parseRatings({...ratings(4),methods:undefined}),null);
  assert.equal(parseRatings({...ratings(4),extra:4}),null);
});
test('the model stays at a quarter of the panel score even if one human review is pending',()=>{
  const [a,b,c] = [80,75,85].map(total=>({total,recommendation:'accept'}));
  assert.equal(panelScores([a,b,c],72).average,80);
  assert.equal(panelScores([a,b,c],72).combined,78);
  assert.equal(panelScores([a,b],72).combined,76.125);
  assert.equal(panelScores([a,b],72).provisional,true);
  assert.equal(panelScores([a],72).combined,null);
  assert.equal(panelScores([a,b,c]).combined,null);
  assert.equal(panelScores([]).average,null);
});
test('a 20-point spread and a split acceptance/rejection recommendation flag independently',()=>{
  const reviews = [{total:80,recommendation:'accept'},{total:60,recommendation:'reject'}];
  assert.equal(panelScores(reviews).scoreDisagreement,true);
  assert.equal(panelScores(reviews).recommendationDisagreement,true);
  assert.equal(panelScores([{...reviews[0],total:79},reviews[1]]).scoreDisagreement,false);
});
test('test assessment is labelled and provider outputs are validated and scored locally',()=>{
  const sample = simulatedAssessment();
  assert.equal(sample.source,'simulation');
  assert.equal(sample.total,73);
  const model = parseSyntheticProviderScore({ratings:sample.ratings,reasons:sample.reasons});
  assert.equal(model.source,'model');
  assert.equal(model.total,sample.total);
  assert.throws(()=>parseSyntheticProviderScore({ratings:{...sample.ratings,english:0},reasons:sample.reasons}));
  assert.throws(()=>parseSyntheticProviderScore({ratings:sample.ratings,reasons:{...sample.reasons,english:''}}));
  assert.throws(()=>parseSyntheticProviderScore({ratings:sample.ratings,reasons:sample.reasons,total:100}));
});

test('keyless gateway sends only the fictional fixture and reports missing credits',async t=>{
  const keys = ['AI_ABSTRACT_SYNTHETIC_PROVIDER','AI_ABSTRACT_REVIEW_MODEL','AI_GATEWAY_API_KEY','VERCEL_OIDC_TOKEN'];
  const original = keys.map(key=>process.env[key]);
  t.after(()=>keys.forEach((key,index)=>{
    if (original[index]===undefined) delete process.env[key];
    else process.env[key]=original[index];
  }));
  delete process.env.AI_GATEWAY_API_KEY;
  delete process.env.VERCEL_OIDC_TOKEN;
  process.env.AI_ABSTRACT_REVIEW_MODEL='openai/gpt-4.1-mini';
  process.env.AI_ABSTRACT_SYNTHETIC_PROVIDER='true';

  assert.equal(providerTestConfigured(),false);
  assert.equal(providerTestConfigured('fictional-oidc-token'),true);

  const sample = simulatedAssessment();
  const completion = {choices:[{finish_reason:'stop',message:{
    content:JSON.stringify({ratings:sample.ratings,reasons:sample.reasons})
  }}]};
  const fetchMock = t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer fictional-oidc-token');
    const request = JSON.parse(options.body);
    assert.equal(request.model,'openai/gpt-4.1-mini');
    assert.deepEqual(JSON.parse(request.messages[1].content),SYNTHETIC_ABSTRACT);
    assert.equal(request.response_format.json_schema.strict,true);
    return Response.json(completion);
  });
  const result=await runSyntheticModelAssessment('fictional-oidc-token');
  assert.equal(result.source,'model');
  assert.equal(result.total,73);
  fetchMock.mock.mockImplementation(async ()=>Response.json({error:{message:'Add a credit card to use free AI Gateway credit.'}},{status:403}));
  await assert.rejects(runSyntheticModelAssessment('fictional-oidc-token'),SyntheticGatewayBillingError);
  process.env.AI_ABSTRACT_SYNTHETIC_PROVIDER='false';
  await assert.rejects(runSyntheticModelAssessment('fictional-oidc-token'),/not configured/);
  assert.equal(fetchMock.mock.callCount(),2);
});
