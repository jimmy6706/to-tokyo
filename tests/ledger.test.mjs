import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createStore } from '../server.mjs';
import { ids, problem, won, allocate, settle } from '../ledger.js';

const [a,b,c]=ids;
const dinner={op:'expense',kind:'expense',currency:'JPY',title:'저녁 식사',amount:12000,payer:a,at:'2026-12-16T20:00',split:ids,shares:null,actual:null,booking:''};
const transfer={op:'expense',kind:'transfer',payer:c,to:a,amount:20000,currency:'KRW',at:'2026-12-10T23:59'};
const member=id=>({role:'member',id});
const submit=(db,id,data)=>db.mutate(member(id),{requestId:randomUUID(),...data});

test('unpriced yen blocks results, actual billing overrides the rate, transfers do not inflate totals',()=>{
  const partial=settle([dinner,transfer]);
  assert.equal(partial.total,null);
  assert.equal(partial.people[a].net,null);
  assert.deepEqual(partial.transfers,[]);
  assert.equal(won({...dinner,actual:110000}),110000);
  const taxi={...dinner,amount:3000,payer:b,split:[a,b]};
  const lodging={...dinner,amount:540000,currency:'KRW'};
  const ledger=[dinner,taxi,lodging,transfer];
  const r=settle(ledger,90000);
  assert.deepEqual(r.original,{JPY:15000,KRW:540000});
  assert.equal(r.total,675000);
  assert.equal(r.count,3);
  assert.deepEqual(r.people[a],{id:a,paid:648000,share:229500,received:20000,sent:0,net:398500});
  assert.deepEqual(r.transfers,[{payer:b,to:a,amount:202500},{payer:c,to:a,amount:196000}]);
  ledger.push(...r.transfers.map(t=>({...transfer,...t})));
  assert.deepEqual(settle(ledger,90000).transfers,[]);
  ledger.push({...taxi,amount:300,payer:b,split:[c]});
  assert.deepEqual(settle(ledger,90000).transfers,[{payer:c,to:b,amount:2700}]);
  assert.notDeepEqual(settle(ledger,90789).transfers,r.transfers);
});

test('round-half-up conversion, largest remainders, custom weights, exact aggregate invariants',()=>{
  assert.equal(won({...dinner,amount:1},85000),9);
  assert.deepEqual(allocate({...dinner,split:[c,b,a]},100),{[a]:34,[b]:33,[c]:33});
  assert.deepEqual(allocate({...dinner,shares:{[a]:6000,[b]:4000,[c]:2000}},101),{[a]:50,[b]:34,[c]:17});
  for (let i=1;i<=1500;i++) {
    const largest=9999999999-i;
    const expenses=[
      {...dinner,amount:i,split:i%2?[a,c]:ids},
      {...dinner,amount:largest,payer:c,shares:{[a]:i,[b]:i,[c]:largest-i*2}},
      {...dinner,amount:i*19,currency:'KRW',payer:b,split:[a]},
      {...dinner,amount:largest,actual:i,shares:{[a]:largest-2,[b]:1,[c]:1}}
    ];
    const result=settle([...expenses,transfer],999999-i);
    const sum=key=>Object.values(result.people).reduce((n,p)=>n+p[key],0);
    assert.equal(sum('net'),0);
    assert.equal(sum('paid'),result.total);
    assert.equal(sum('share'),result.total);
    assert.ok(result.transfers.length<=2);
    assert.deepEqual(settle([...expenses,transfer,...result.transfers.map(t=>({...transfer,...t}))],999999-i).transfers,[]);
  }
});

test('shared SQLite API enforces member access, immutable provenance, revisions, replay and reservation uniqueness',t=>{
  const db=createStore(':memory:');
  t.after(()=>db.db.close());
  const viewer={role:'viewer',day:'16'};
  const request={...dinner,requestId:randomUUID(),author:b,booking:'airbnb'};
  const first=submit(db,c,request);
  assert.equal(first.author,c);
  assert.equal(first.payer,a);
  assert.equal(first.source,request.requestId);
  assert.deepEqual(submit(db,c,request),first);
  assert.deepEqual(db.state(member(b)).ledger.entries,[first]);
  assert.equal(db.state(viewer).ledger,undefined);
  assert.throws(()=>db.mutate(viewer,request),{status:403});
  assert.throws(()=>submit(db,b,{...dinner,actor:a}),{status:403});
  assert.throws(()=>submit(db,b,dinner),{status:409});
  assert.throws(()=>submit(db,b,{...request,amount:2222,allowDuplicate:true}),{status:409});
  const edit={...dinner,id:first.id,rev:first.rev,amount:799,currency:'KRW',booking:'airbnb'};
  const updated=submit(db,b,edit);
  assert.equal(updated.author,c);
  assert.equal(updated.created,first.created);
  assert.equal(updated.by,b);
  assert.throws(()=>submit(db,a,edit),{status:409});
  const remove={op:'remove',scope:'expense',id:first.id,rev:1};
  assert.throws(()=>submit(db,a,remove),{status:409});
  const deleted=submit(db,a,{...remove,rev:updated.rev});
  assert.equal(db.state(member(c)).ledger.entries.length,0);
  const restore={...remove,op:'restore',rev:deleted.rev};
  assert.throws(()=>submit(db,c,restore),{status:403});
  submit(db,a,restore);
  submit(db,c,transfer);
  const fx={op:'settlementRate',rev:0,value:90005};
  submit(db,a,fx);
  assert.throws(()=>submit(db,b,fx),{status:409});
  assert.equal(db.state(member(c)).ledger.rate.value,90005);
  assert.equal(db.state(member(b)).ledger.entries.length,2);
  assert.equal(db.state(viewer).ledger,undefined);
});

test('reject invalid splits, dates and currencies at both boundaries',t=>{
  const db=createStore(':memory:');
  t.after(()=>db.db.close());
  for (const invalid of [{amount:0},{amount:-1},{amount:3.5},{currency:'USD'},{payer:'bad'},{split:[]},{split:[a]},{split:[b,b]},
    {split:['other']},{title:'   '},{at:'2026-02-30T12:37'},{shares:{[a]:1,[b]:2,[c]:3}},{actual:0},{...transfer,to:c}]) {
    const row={...dinner,...invalid};
    assert.ok(problem(row));
    assert.throws(()=>submit(db,b,row),{status:400});
  }
  for(const value of [0,1000000,875.41]) assert.throws(()=>submit(db,b,{op:'settlementRate',rev:0,value}),{status:400});
  assert.deepEqual(db.state(member(a)).ledger,{entries:[],rate:null});
});
