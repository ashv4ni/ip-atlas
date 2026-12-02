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
    const data = remaining <= mtu - headerLength ? remaining : capacity;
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
  return makeHeader({ttl,total,flagsOffset});
}
export const hex=value=>value.toString(16).padStart(2,'0').toUpperCase();

export function makeHeader({ttl=4,total=4000,ihl=5,flagsOffset=0,id=0x4a21,protocol=6,source='192.0.2.10',destination='203.0.113.8',dscp=0,ecn=0}={}) {
  if(!Number.isInteger(ihl)||ihl<5||ihl>15||!Number.isInteger(total)||total<ihl*4||total>65535||!Number.isInteger(ttl)||ttl<0||ttl>255) throw new Error('Header IPv4 không hợp lệ.');
  const bytes=new Uint8Array(ihl*4);
  bytes.set([0x40|ihl,(dscp<<2)|ecn,total>>8,total&255,id>>8,id&255,flagsOffset>>8,flagsOffset&255,ttl,protocol,0,0,...ipv4Octets(source),...ipv4Octets(destination)]);
  // Zero option bytes mean End of Option List followed by zero padding.
  return updateChecksum(bytes);
}
function ipv4Octets(address) {
  const values=address.split('.').map(Number);
  if(values.length!==4||values.some(v=>!Number.isInteger(v)||v<0||v>255)) throw new Error('Địa chỉ IPv4 không hợp lệ.');
  return values;
}
export function updateChecksum(header) {
  const bytes=Uint8Array.from(header);bytes[10]=bytes[11]=0;
  const checksum=internetChecksum(bytes);bytes[10]=checksum>>8;bytes[11]=checksum&255;return bytes;
}
export function inspectHeader(header) {
  return {dscp:header[1]>>2,ecn:header[1]&3,ihl:header[0]&15,total:(header[2]<<8)|header[3],id:(header[4]<<8)|header[5],ttl:header[8],protocol:header[9],df:(header[6]>>6)&1,mf:(header[6]>>5)&1,offset:((header[6]&31)<<8)|header[7],checksum:(header[10]<<8)|header[11],source:[...header.slice(12,16)].join('.'),destination:[...header.slice(16,20)].join('.')};
}
export const checksumLabel=header=>'0x'+[...header.slice(10,12)].map(hex).join('');

// Ordinary destination-based forwarding; the demo does not teach route learning.
export function selectRoute(destination,routes) {
  const value=ipv4Octets(destination).reduce((n,b)=>(n*256+b)>>>0,0);
  return routes.filter(route=>{
    const [network,lengthText]=route.prefix.split('/'),length=Number(lengthText);
    if(!Number.isInteger(length)||length<0||length>32) throw new Error('Prefix không hợp lệ.');
    const mask=length===0?0:(0xffffffff<<(32-length))>>>0;
    const base=ipv4Octets(network).reduce((n,b)=>(n*256+b)>>>0,0);
    return (value&mask)===(base&mask);
  }).sort((a,b)=>Number(b.prefix.split('/')[1])-Number(a.prefix.split('/')[1]))[0]??null;
}

// Used by the standalone buffer and the complete journey. Repeats never add bytes.
export function assemblyProgress(fragments,received) {
  const indices=[...new Set(received)].filter(i=>fragments[i]);
  const ranges=indices.map(i=>[fragments[i].offset*8,fragments[i].offset*8+fragments[i].data]).sort((a,b)=>a[0]-b[0]);
  const merged=[];
  for(const [start,end] of ranges) {
    const previous=merged.at(-1);
    if(previous&&start<=previous[1])previous[1]=Math.max(previous[1],end);else merged.push([start,end]);
  }
  const last=indices.map(i=>fragments[i]).find(f=>f.mf===0);
  const end=last?last.offset*8+last.data:null;
  const bytes=merged.reduce((sum,[start,finish])=>sum+finish-start,0);
  return {indices,bytes,end,complete:end!==null&&merged.length===1&&merged[0][0]===0&&merged[0][1]===end};
}

// Validation precedes forwarding. These examples have no options or re-fragmentation.
export function forwardHeader(header,mtu=9000) {
  const h=inspectHeader(header);
  if(internetChecksum(header)!==0)return {error:'checksum',headers:[],header:Uint8Array.from(header)};
  if(h.ttl<=1) return {error:'ttl',headers:[],header:Uint8Array.from(header)};
  const changed=Uint8Array.from(header);changed[8]--;const current=updateChecksum(changed);
  const result=fragmentDatagram(h.total,mtu,Boolean(h.df),h.ihl*4);
  if(result.blocked)return {error:'df',headers:[],header:current};
  if(result.fragments.length===1)return {error:null,headers:[current],header:current};
  if(h.offset||h.mf||h.ihl!==5)throw new Error('Mô phỏng tổng hợp không hỗ trợ options hoặc chia lại mảnh.');
  return {error:null,header:current,headers:result.fragments.map(f=>makeHeader({...h,ttl:h.ttl-1,total:f.total,flagsOffset:(f.mf<<13)|f.offset}))};
}

export function buildJourney({scenario='success',initialTtl=4}={}) {
  const states=[];
  const add=(stage,node,title,explanation,headers=[],extra={})=>states.push({stage,node,title,explanation,headers:headers.map(h=>[...h]),received:[],delivered:false,...extra});
  const ttl=scenario==='ttl'?2:initialTtl;
  const first=makeHeader({ttl,flagsOffset:scenario==='df'?0x4000:0});
  add('application',0,'Máy A có dữ liệu cần gửi','Tầng giao vận đóng gói dữ liệu ứng dụng. Payload IP 3.980 B của ví dụ bao gồm cả header tầng giao vận.');
  add('create',0,'A thêm IP header','20 B header + 3.980 B payload = datagram 4.000 B. Protocol 6 chỉ TCP; IP không cần đọc nội dung ứng dụng.',[first]);
  let headers=[first];
  const count=scenario==='loop'?ttl:3;
  for(let i=0;i<count;i++) {
    const node=(i%3)+1,mtu=scenario==='loop'?9000:node===2?1500:9000;
    if(scenario==='checksum'&&i===0){headers=[Uint8Array.from(headers[0])];headers[0][8]^=1;}
    const result=headers.map(h=>forwardHeader(h,mtu)),failed=result.find(r=>r.error);
    if(failed) {
      const messages={
        checksum:['Header lỗi: loại bỏ im lặng','R1 phát hiện checksum header không hợp lệ trước khi chuyển tiếp. Không gửi ICMP cho lỗi header này.'],
        ttl:[`TTL cạn tại R${node}`,`TTL đầu vào là 1: R${node} không chuyển tiếp packet sang hop kế. Minh họa ICMP Time Exceeded, Type 11 / Code 0 về A khi đủ điều kiện.`],
        df:[`R${node}: DF=1, không được chia`,`Datagram 4.000 B vượt MTU ${mtu} B. Router loại bỏ; minh họa ICMP Type 3 / Code 4, next-hop MTU ${mtu} B về A khi đủ điều kiện.`]
      };
      const [title,text]=messages[failed.error];
      add('drop',node,title,text,[failed.header],{error:failed.error,drop:true,displayTtl:failed.error==='ttl'?0:inspectHeader(failed.header).ttl,feedback:failed.error==='ttl'?'ICMP 11 / 0':failed.error==='df'?'ICMP 3 / 4':'Loại bỏ im lặng'});
      return states;
    }
    headers=result.flatMap(r=>r.headers);
    const fragmented=headers.length>1;
    add(fragmented&&node===2?'fragment':'forward',node,`R${node}: ${fragmented&&node===2?'chia thành ba fragment':'chuyển tiếp'}`,scenario==='loop'?`Bảng chuyển tiếp bị cấu hình vòng R1 → R2 → R3 → R1. R${node} giảm TTL xuống ${inspectHeader(headers[0]).ttl}; đích IP vẫn là B.`:node===2?`R2 kiểm tra header, tra đường tới B, giảm TTL xuống 2. MTU đầu ra 1.500 B; DF=0 nên chia payload thành 1.480 + 1.480 + 1.020 B.`:node===1?'R1 kiểm tra header, chọn next hop R2, giảm TTL xuống 3 và cập nhật checksum. IP nguồn và đích giữ nguyên.':'R3 kiểm tra và chuyển từng fragment độc lập. TTL mỗi fragment giảm xuống 1; không ghép ở router.',headers);
  }
  const fragments=headers.map(h=>{const v=inspectHeader(h);return {offset:v.offset,data:v.total-v.ihl*4,mf:v.mf,total:v.total}});
  const order=scenario==='reorder'?[2,0,1]:scenario==='loss'?[2,0]:[0,1,2];
  const received=[];
  for(const index of order) {
    received.push(index);const progress=assemblyProgress(fragments,received);
    add('receive',4,`B nhận F${index+1}`,progress.complete?'Đã phủ kín 3.980 B từ byte 0 đến 3.979. Đích có đủ các phần để ghép datagram.':`Offset đặt F${index+1} vào byte ${fragments[index].offset*8}…${fragments[index].offset*8+fragments[index].data-1}. Đã có ${progress.bytes} / 3.980 B; chưa giao payload thiếu lên trên.`,headers,{received:[...received]});
  }
  if(scenario==='loss') add('timeout',4,'Hết thời hạn ghép: hủy buffer','F2 không đến. Đích bỏ dữ liệu đang giữ khi hết hạn chờ; IP không tự yêu cầu truyền lại. Đây là sự kiện mô phỏng, không phải đồng hồ cố định của hệ điều hành.',headers,{received:[],expired:true});
  else add('deliver',4,'Giao đủ payload cho TCP','Đích giao 3.980 B cho giao thức Protocol 6. TTL=1 là giá trị của từng fragment nhận; không suy diễn TTL của header nội bộ sau ghép.',headers,{received:[0,1,2],delivered:true});
  return states;
}
