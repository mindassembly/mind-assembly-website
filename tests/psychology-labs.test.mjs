import test from 'node:test';
import assert from 'node:assert/strict';
import {baseRateCounts,nextSpan} from '../public/scripts/psychology-labs.js';
import {studios} from '../src/data/studios.mjs';
test('base rate model conserves population and shows mostly false positives at low prevalence',()=>{
 const r=baseRateCounts(1,95,95);
 assert.equal(r.tp+r.fn+r.fp+r.tn,1000);assert.ok(r.fp>r.tp);
 assert.equal(r.ppv,r.tp/r.positive);
 assert.equal(baseRateCounts(1,100,100).ppv,1);
 assert.equal(baseRateCounts(0,100,100).ppv,null);
});
test('span advances on success, ends after two misses or maximum length',()=>{
 assert.deepEqual(nextSpan(3,1,true),{length:4,misses:0,done:false});
 assert.equal(nextSpan(3,0,false).done,false);
 assert.equal(nextSpan(3,1,false).done,true);
 assert.equal(nextSpan(10,0,true).done,true);
});
test('catalogue includes eleven unique studios and preserves seven legacy links',()=>{
 assert.equal(studios.length,11);
 assert.equal(new Set(studios.map(s=>s.slug)).size,11);
 assert.equal(studios.filter(s=>s.legacy).length,7);
});
