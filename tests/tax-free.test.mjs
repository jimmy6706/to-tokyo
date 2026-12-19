import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateTaxFree as calculate, parseAmount} from '../tax-free.js';

const item = (amount,rate=10,included=true,eligible=true) => ({amount,rate,included,eligible});
const mixed = [item(3300),item(2160,8)];
const cart = [...mixed,item(1100,10,true,false)];
function amounts(items, expected, receipt, fee) {
  const result = calculate(items,receipt,fee);
  const {payment,refund,cost} = result;
  assert.deepEqual([payment,refund,cost],expected);
  return result;
}

test('price tag formats, empty and invalid inputs stay distinct',()=>{
  for (const text of ['¥5,500','５５００',' ￥５，５００ ']) assert.equal(parseAmount(text),5500);
  assert.equal(parseAmount('₩10,000','won'),10000);
  assert.equal(parseAmount('１．５％','percent'),1.5);
  assert.equal(parseAmount('  '),null);
  assert.equal(parseAmount('0'),0);
  for (const text of ['-1','−１','5,50','5,00,000','5.50','5 5 00','abc','1e4','¥','₩200','9'.repeat(20)]) {
    assert.ok(Number.isNaN(parseAmount(text)),text);
  }
});

test('inclusive and exclusive tags, thresholds and extra price at the same rate',()=>{
  amounts([item(11000)],[11000,1000,10000]);
  for (const [rate,tax] of [[10,500],[8,400]]) {
    for (const line of [item(5000+tax,rate),item(5000,rate,false)]) {
      const r = amounts([line],[5000+tax,tax,5000]);
      assert.equal(r.base,5000);
      assert.ok(r.qualified);
    }
    const below = amounts([item(4999,rate,false)],[4999+tax,0,4999+tax]);
    assert.equal(below.missing,1);
    assert.equal(calculate([item(4000,rate,false)]).missingGross,1000+tax/5);
    assert.equal(calculate([item(4999+tax,rate)]).missingGross,1);
  }
  amounts([item(5500055)],[5500055,500005,5000050]);
});

test('eligibility precedes rounding and uses only eligible lines',()=>{
  // Actual sum 4999.983... rounds to 5000 on screen.
  const near = amounts([item(3026),item(2429,8)],[5455,0,5455]);
  assert.equal(near.base,5000);
  assert.ok(!near.qualified && near.nearLimit);
  assert.equal(near.missingGross,null);
  amounts([item(4900,10,false),item(1100,10,true,false)],[6490,0,6490]);
  amounts([item(5000,10,false,false)],[5500,0,5500]);
  amounts(mixed,[5460,460,5000]);
  amounts(cart,[6560,460,6100]);
  amounts([item(3000,10,false),item(2160,8)],[5460,460,5000]);
});

test('apply one fee to eligible goods and never charge more than the refund',()=>{
  amounts(cart,[6560,360,6200],{},{kind:'fixed',value:100});
  amounts(cart,[6560,385,6175],{},{kind:'base',value:1.5});
  amounts(cart,[6560,414,6146],{},{kind:'tax',value:10});
  amounts(cart,[6560,0,6560],{},{kind:'fixed',value:800});
  amounts([item(3000)],[3000,0,3000],{},{kind:'fixed',value:100});
});

test('actual receipt overrides estimates while retaining excluded purchases',()=>{
  amounts(cart,[6560,0,6560],{base:4999});
  amounts(cart,[6560,0,6560],{tax:461});
  amounts(cart,[6562,462,6100],{base:5000,tax:462});
  amounts([item(5499)],[5499,499,5000],{base:5000});
  amounts([item(5000,10,false)],[5499,499,5000],{tax:499});
  amounts([],[5499,499,5000],{base:5000,tax:499});
  assert.throws(()=>calculate([item(1100)],{base:5000}),/영수증/);
});
