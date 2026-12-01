import assert from 'node:assert/strict';
import {fragmentDatagram,internetChecksum,sampleHeader} from './dist/ip-core.js';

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
