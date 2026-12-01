// IPv4 fragmentation calculations shared by the lab and verification script.
export function fragmentDatagram(totalLength, mtu, df = false, headerLength = 20) {
  if (![totalLength, mtu, headerLength].every(Number.isInteger) || totalLength < headerLength || totalLength > 65535 || mtu < 68 || headerLength < 20 || headerLength > 60 || headerLength % 4) throw new Error('Kích thước datagram, MTU hoặc header không hợp lệ.');
  if (totalLength <= mtu) return {blocked: false, fragments: [{offset: 0, data: totalLength - headerLength, total: totalLength, mf: 0}]};
  if (df) return {blocked: true, fragments: []};
  const capacity = Math.floor((mtu - headerLength) / 8) * 8;
  if (capacity <= 0) throw new Error('MTU không đủ chứa header và dữ liệu.');
  const fragments = [];
  let remaining = totalLength - headerLength;
  let byteOffset = 0;
  while (remaining > 0) {
    const data = Math.min(remaining, capacity);
    remaining -= data;
    fragments.push({offset: byteOffset / 8, data, total: data + headerLength, mf: remaining ? 1 : 0});
    byteOffset += data;
  }
  return {blocked: false, fragments};
}

// RFC 1071: one's-complement sum of 16-bit words, with end-around carry.
export function internetChecksum(bytes) {
  let sum=0;
  for(let i=0;i<bytes.length;i+=2) sum+=(bytes[i]<<8)|(bytes[i+1]??0);
  while(sum>>>16) sum=(sum&65535)+(sum>>>16);
  return (~sum)&65535;
}
export function sampleHeader(ttl=4,total=4000,flagsOffset=0) {
  const bytes=Uint8Array.from([0x45,0,total>>8,total&255,0x4a,0x21,flagsOffset>>8,flagsOffset&255,ttl,6,0,0,192,0,2,10,203,0,113,8]);
  const checksum=internetChecksum(bytes);bytes[10]=checksum>>8;bytes[11]=checksum&255;
  return bytes;
}
export const hex=value=>value.toString(16).padStart(2,'0').toUpperCase();
