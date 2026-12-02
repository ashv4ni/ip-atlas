import assert from 'node:assert/strict';
import {fragmentDatagram,internetChecksum,sampleHeader,makeHeader,inspectHeader,forwardHeader,assemblyProgress,selectRoute,buildJourney} from './dist/ip-core.js';

assert.deepEqual(fragmentDatagram(4000,1500).fragments,[
  {offset:0,data:1480,total:1500,mf:1},
  {offset:185,data:1480,total:1500,mf:1},
  {offset:370,data:1020,total:1040,mf:0}
]);
let combinations=0;
for(const header of [20,24,60]) {
  for(const total of [header,header+1,68,200,576,1500,4000,8000,65535]) {
    if(total<header) continue;
    for(const mtu of [68,576,1280,1500,9000]) {
      const result=fragmentDatagram(total,mtu,false,header);
      assert.equal(result.fragments.reduce((sum,f)=>sum+f.data,0),total-header);
      let bytePosition=0;
      for(const [index,fragment] of result.fragments.entries()) {
        assert.equal(fragment.offset*8,bytePosition);
        assert.equal(fragment.total,fragment.data+header);
        assert.ok(fragment.total<=mtu);
        assert.equal(fragment.mf,index===result.fragments.length-1?0:1);
        if(fragment.mf) assert.equal(fragment.data%8,0);
        bytePosition+=fragment.data;
      }
      assert.equal(fragmentDatagram(total,mtu,true,header).blocked,total>mtu);
      combinations++;
    }
  }
}
for(const args of [[19,1500],[65536,1500],[4000,67],[4000,1500,false,22]]) {
  assert.throws(()=>fragmentDatagram(...args));
}
console.log(`IPv4 checks passed: report example, ${combinations} size/MTU/header combinations, payload conservation, offset alignment, MF, DF and invalid inputs.`);

assert.equal(internetChecksum(Uint8Array.from([0,1,0xf2,3,0xf4,0xf5,0xf6,0xf7])),0x220d);
for(let ttl=1;ttl<=255;ttl++) {
  const h=sampleHeader(ttl);
  assert.equal(internetChecksum(h),0);
  const damaged=h.slice();damaged[8]^=1;
  assert.notEqual(internetChecksum(damaged),0);
}
for(const f of fragmentDatagram(4000,1500).fragments) {
  const h=sampleHeader(3,f.total,(f.mf<<13)|f.offset);
  assert.equal(internetChecksum(h),0);
  assert.equal((h[2]<<8)|h[3],f.total);
}
console.log('Checksum verified: RFC 1071 vector, 255 TTL values, corrupt-header detection and fragment header lengths.');

// The last fragment may use the full MTU; only earlier payloads must align to 8.
assert.deepEqual(fragmentDatagram(1125,576).fragments.map(f=>f.data),[552,553]);
const fragments=fragmentDatagram(4000,1500).fragments;
assert.equal(assemblyProgress(fragments,[2,2]).bytes,1020);
assert.equal(assemblyProgress(fragments,[2,0]).bytes,2500);
assert.equal(assemblyProgress(fragments,[2,0]).complete,false);
assert.equal(assemblyProgress(fragments,[2,0,1]).complete,true);
assert.equal(assemblyProgress(fragments,[2,0,1,1]).bytes,3980);
assert.equal(assemblyProgress(fragments,[]).end,null);
for(let ihl=5;ihl<=15;ihl++){
  const header=makeHeader({ihl});assert.equal(header.length,ihl*4);assert.equal(header[0],0x40|ihl);assert.equal(internetChecksum(header),0);
}
const routes=[{prefix:'203.0.113.0/24',next:'R2'},{prefix:'198.51.100.0/24',next:'R3'},{prefix:'203.0.113.128/25',next:'R4'},{prefix:'0.0.0.0/0',next:'R5'}];
assert.equal(selectRoute('203.0.113.8',routes).next,'R2');
assert.equal(selectRoute('198.51.100.8',routes).next,'R3');
assert.equal(selectRoute('203.0.113.200',routes).next,'R4');
assert.equal(selectRoute('192.0.2.200',routes).next,'R5');
assert.equal(selectRoute('192.0.2.200',routes.slice(0,3)),null);
assert.equal(forwardHeader(sampleHeader(1)).headers.length,0);
assert.equal(forwardHeader(sampleHeader(1)).error,'ttl');
const marked=makeHeader({dscp:10,ecn:2});
assert.ok(forwardHeader(marked,1500).headers.every(h=>h[1]===marked[1]));
for(const scenario of ['success','ttl','loop','df','checksum','reorder','loss']){
  const states=buildJourney({scenario});
  for(const state of states){
    for(const bytes of state.headers){
      const h=inspectHeader(bytes);
      assert.equal(h.source,'192.0.2.10');assert.equal(h.destination,'203.0.113.8');
      assert.equal(h.protocol,6);assert.equal(h.id,0x4a21);
      if(scenario!=='checksum'||!state.error)assert.equal(internetChecksum(bytes),0);
      if(state.node===3&&scenario!=='loop')assert.ok(h.total<=1500);
    }
    if(state.delivered){assert.equal(assemblyProgress(fragments,state.received).complete,true);assert.equal(state.stage,'deliver');}
  }
  const end=states.at(-1);
  assert.equal(end.delivered,['success','reorder'].includes(scenario));
  if(['ttl','loop','df','checksum'].includes(scenario))assert.equal(states.some(s=>s.node===4),false);
  if(scenario==='df'){assert.equal(end.error,'df');assert.equal(states.some(s=>s.headers.length>1),false);}
  if(scenario==='ttl'){assert.equal(end.node,2);assert.equal(end.error,'ttl');}
  if(scenario==='checksum'){assert.equal(end.node,1);assert.equal(end.feedback,'Loại bỏ im lặng');assert.notEqual(internetChecksum(end.headers[0]),0);}
  if(scenario==='loss'){assert.equal(end.stage,'timeout');assert.deepEqual(end.received,[]);}
}
for(let ttl=1;ttl<=10;ttl++){
  const states=buildJourney({scenario:'loop',initialTtl:ttl});
  assert.equal(states.at(-1).error,'ttl');assert.equal(states.at(-1).node,(ttl-1)%3+1);
  assert.equal(states.filter(s=>s.stage==='forward').length,ttl-1);
}
const complete=buildJourney();
assert.deepEqual(complete.find(s=>s.stage==='fragment').headers.map(h=>inspectHeader(h).total),[1500,1500,1040]);
assert.deepEqual(complete.find(s=>s.node===3).headers.map(h=>inspectHeader(h).ttl),[1,1,1]);
console.log('Learning simulation verified: route branches and longest match, 11 IHL values, duplicate-safe reassembly, 7 complete-journey scenarios and 10 routing-loop TTL values.');
