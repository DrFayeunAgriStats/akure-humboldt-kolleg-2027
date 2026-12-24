import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {panelScores, parseRatings, REVIEW_CRITERIA, weightedTotal} from '../lib/abstract-scorecard.ts';
registerHooks({
  resolve(specifier,context,nextResolve) {
    return nextResolve(specifier === './abstract-scorecard' ? './abstract-scorecard.ts' : specifier,context);
  }
});
const {parseSyntheticProviderScore, simulatedAssessment} = await import('../lib/synthetic-abstract-review.ts');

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
