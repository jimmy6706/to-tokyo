import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../server.mjs';

const member = id => ({role:'member',id});
const a=member('pilgyu'), b=member('inhye');
const task = {op:'item',kind:'shared',title:'공동 준비물',detail:'',assignee:b.id,qty:1};
const send = (db,who,payload) => db.mutate(who,{requestId:randomUUID(),...payload});

test('persistent revisions, request replay, restore and authorship', t=>{
  const dir = mkdtempSync(join(tmpdir(),'trip-test-'));
  const file = join(dir,'qa.sqlite');
  let db = createStore(file);
  t.after(()=>{db.db.close();rmSync(dir,{recursive:true,force:true});});
  const request = {...task,requestId:randomUUID()};
  const item = db.mutate(a,request);
  db.db.close();
  db = createStore(file);
  assert.deepEqual(db.mutate(a,request),item);
  assert.equal(db.state(b).items.length,1);
  const changed=send(db,b,{...task,id:item.id,rev:item.rev,title:'수정'});
  assert.equal(changed.author,a.id);
  assert.equal(changed.by,b.id);
  assert.throws(()=>send(db,a,{...task,id:item.id,rev:item.rev}),{status:409});
  const checked=send(db,b,{op:'check',id:item.id,rev:0,done:true});
  assert.throws(()=>send(db,a,{op:'check',id:item.id,rev:0,done:false}),{status:409});
  const removed=send(db,a,{op:'remove',scope:'item',id:item.id,rev:changed.rev});
  assert.equal(db.state(b).items.length,0);
  send(db,a,{op:'restore',scope:'item',id:item.id,rev:removed.rev});
  assert.deepEqual(db.state(b).checks,[checked]);
});

test('personal list, legacy place-wide notes and single-visit notes',t=>{
  const db=createStore(':memory:');
  t.after(()=>db.db.close());
  send(db,a,{...task,kind:'personal'});
  assert.equal(db.state(b).items.length,0);
  const note={op:'note',text:'공통 메모',place:'asakusa',days:['18'],visit:''};
  send(db,a,note);
  send(db,b,{...note,text:'개별 메모',visit:'18/asakusa-2'});
  assert.equal(db.state(a).notes.length,2);
  const viewer={role:'viewer',day:'18',visit:'asakusa.18/asakusa'};
  assert.deepEqual(db.state(viewer).notes.map(n=>n.text),['공통 메모']);
  assert.throws(()=>send(db,viewer,note),{status:403});
});
