import {fragmentDatagram, internetChecksum, sampleHeader, hex} from './ip-core.js';
import {references, reportSlides} from './lesson-data.js';

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`;
const format = number => new Intl.NumberFormat('vi-VN').format(number);
const storage = {
  get(key){try{return localStorage.getItem(key)}catch{return null}},
  set(key,value){try{localStorage.setItem(key,value);return true}catch{return false}}
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Theme and accessible navigation.
function updateThemeButton(){const dark=document.documentElement.dataset.theme==='dark';$('.theme-toggle').innerHTML=icon(dark?'sun':'moon');$('.theme-toggle').setAttribute('aria-label',dark?'Chuyển sang giao diện sáng':'Chuyển sang giao diện tối');}
$('.theme-toggle').addEventListener('click',()=>{const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;storage.set('ip-atlas-editorial-theme',next);updateThemeButton()});
updateThemeButton();
$('.menu-toggle').addEventListener('click',()=>{const expanded=$('.menu-toggle').getAttribute('aria-expanded')==='true';$('.menu-toggle').setAttribute('aria-expanded',String(!expanded));$('#mobile-menu').hidden=expanded;$('.menu-toggle').innerHTML=icon(expanded?'menu-2':'x')});
$$('#mobile-menu a').forEach(a=>a.addEventListener('click',()=>{$('#mobile-menu').hidden=true;$('.menu-toggle').setAttribute('aria-expanded','false');$('.menu-toggle').innerHTML=icon('menu-2')}));
$$('[data-open]').forEach(button=>button.addEventListener('click',()=>$(`#${button.dataset.open}`).showModal()));
$$('.dialog-close').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
$$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()}));
$$('.contents-list a').forEach(a=>a.addEventListener('click',()=>$('#contents-dialog').close()));
const revealObserver = new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');revealObserver.unobserve(entry.target)}})},{threshold:.075});
document.documentElement.classList.add('motion-ready');
$$('.reveal').forEach(el=>revealObserver.observe(el));
const navObserver = new IntersectionObserver(entries=>{
  for(const entry of entries){if(!entry.isIntersecting)continue;const id=entry.target.id;$$('.desktop-nav a,.reading-rail a').forEach(a=>{const current=a.hash===`#${id}`;a.classList.toggle('current',current);if(current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
},{rootMargin:'-10% 0px -65% 0px'});
$$('main section[id]').forEach(el=>navObserver.observe(el));
new IntersectionObserver(entries=>{$('.site-header').classList.toggle('over-cover',entries[0].isIntersecting);},{rootMargin:'-110px 0px 0px 0px'}).observe($('.hero'));
$('#hero-checksum').textContent='0x'+[...sampleHeader().slice(10,12)].map(hex).join('');

// Encapsulation, with actual layer-specific teaching content.
const layers={
  app:['TẦNG ỨNG DỤNG','Tạo ra dữ liệu cần trao đổi.','Dữ liệu do ứng dụng tạo ra được chuyển xuống các tầng dưới. IP nhận dữ liệu cần vận chuyển từ tầng ngay trên nó.'],
  transport:['TẦNG GIAO VẬN','Đưa dữ liệu đến đúng tiến trình.','Một TCP segment hoặc UDP datagram có thể nằm trong payload của IP. Trường Protocol cho máy nhận biết dữ liệu đó thuộc giao thức nào.'],
  ip:['TẦNG LIÊN MẠNG','Đưa dữ liệu qua nhiều mạng.','IP bọc segment trong một datagram, thêm địa chỉ nguồn, địa chỉ đích và thông tin giúp router chuyển tiếp.'],
  link:['TẦNG TRUY NHẬP MẠNG','Giao dữ liệu trong một liên kết.','Datagram IP được đặt trong khung của tầng dưới để đi qua một liên kết. MTU của liên kết giới hạn kích thước datagram có thể đi qua.']
};
$$('[data-layer]').forEach(button=>button.addEventListener('click',()=>{const [label,title,text]=layers[button.dataset.layer];$$('[data-layer]').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button))});$('.layer-explanation .small-tag').textContent=label;$('#layer-title').textContent=title;$('#layer-detail').textContent=text}));

// Datagram journey. TTL is decremented by routers, never by endpoints.
let journeyStep=0, journeyRunning=false, journeyTimer=null, journeyExpired=false;
const journeyMessages=[
  'Máy A tạo IPv4 datagram với địa chỉ nguồn, địa chỉ đích, payload và TTL ban đầu.',
  'R1 đọc địa chỉ đích, giảm TTL, cập nhật header checksum và chuyển datagram đến R2.',
  'R2 chuyển tiếp datagram về phía đích. IP hai đầu vẫn giữ nguyên; TTL và header checksum tiếp tục thay đổi.',
  'R3 giảm TTL, cập nhật header checksum rồi chuyển datagram đến máy B trong mạng đích.',
  'Máy B nhận datagram và chuyển payload đến giao thức tầng trên. Hành trình hoàn tất.'
];
function stopJourney(){clearInterval(journeyTimer);journeyTimer=null;journeyRunning=false;$('#journey-play').innerHTML=`${icon('player-play')}<span>${journeyStep?'Tiếp tục':'Gửi gói tin'}</span>`;}
function renderJourney(){
  const initial=Number($('#ttl-input').value), ttl=Math.max(0,initial-Math.min(journeyStep,3));
  journeyExpired=journeyStep>0&&ttl===0;
  $('#live-ttl').textContent=ttl;
  $('#ttl-caption').textContent=journeyStep===0?'Chưa qua router':journeyExpired?'Hết TTL tại router':`Qua ${Math.min(journeyStep,3)} router`;
  $('#live-checksum').textContent=journeyExpired?'Gói bị loại':'0x'+[...sampleHeader(ttl).slice(10,12)].map(hex).join('');
  $('#travel-packet').setAttribute('transform',`translate(${90+journeyStep*205} 80)`);
  $('#travel-packet').style.opacity=journeyExpired?'.25':'1';
  $('#journey-trail').style.strokeDashoffset=100-journeyStep*25;
  $$('.journey-node').forEach((node,index)=>{node.classList.toggle('visited',index<journeyStep);node.classList.toggle('current',index===journeyStep)});
  const complete=journeyStep===4;
  $('#journey-state').textContent=journeyExpired?'TTL CẠN / DATAGRAM BỊ HỦY':complete?'ĐÃ ĐẾN ĐÍCH':journeyStep?'ĐANG CHUYỂN TIẾP':'SẴN SÀNG';
  $('#journey-description').textContent=journeyExpired?`TTL về 0 tại R${journeyStep}. Router hủy datagram để gói không tiếp tục chạy vòng trong mạng. Bản thân IP không tự truyền lại.`:journeyMessages[journeyStep];
  $('#journey-step').disabled=journeyExpired||complete;
  if(journeyExpired||complete){stopJourney();$('#journey-play').innerHTML=`${icon('refresh')}<span>Gửi lại</span>`;}
}
function resetJourney(){stopJourney();journeyStep=0;journeyExpired=false;renderJourney();$('#journey-play').innerHTML=`${icon('player-play')}<span>Gửi gói tin</span>`;}
function nextJourneyStep(){if(journeyStep>=4||journeyExpired)return;journeyStep++;renderJourney();}
$('#journey-step').addEventListener('click',()=>{stopJourney();nextJourneyStep()});
$('#journey-reset').addEventListener('click',resetJourney);
$('#ttl-input').addEventListener('input',()=>{$('#ttl-output').textContent=$('#ttl-input').value;$$('[data-journey-mode]').forEach(b=>{const active=b.dataset.journeyMode===(Number($('#ttl-input').value)<=3?'ttl':'normal');b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});resetJourney()});
$$('[data-journey-mode]').forEach(button=>button.addEventListener('click',()=>{$('#ttl-input').value=button.dataset.journeyMode==='ttl'?'2':'4';$('#ttl-input').dispatchEvent(new Event('input'))}));
$('#journey-play').addEventListener('click',()=>{
  if(journeyRunning){stopJourney();return;}
  if(journeyExpired||journeyStep===4)resetJourney();
  journeyRunning=true;$('#journey-play').innerHTML=`${icon('player-pause')}<span>Tạm dừng</span>`;nextJourneyStep();
  if(journeyRunning)journeyTimer=setInterval(nextJourneyStep,1450);
});
renderJourney();

// All IPv4 fields in their original wire-format positions.
const fields={
  version:{category:'NHẬN DIỆN GÓI TIN',value:'4',title:'Version',text:'Version có 4 bit. Giá trị 4 xác định cách diễn giải phần còn lại theo cấu trúc IPv4; đây không phải độ dài địa chỉ.',example:'Router cần diễn giải đúng định dạng trước khi đọc các trường tiếp theo.',size:'4 bit / IPv4 = 4'},
  ihl:{category:'KÍCH THƯỚC HEADER',value:'5 × 4',title:'Internet Header Length',text:'IHL đo độ dài header theo từ 32 bit, tức 4 byte. Giá trị nhỏ nhất 5 tương ứng header 20 byte; lớn nhất 15 tương ứng 60 byte.',example:'Có options thì header dài hơn. Payload bắt đầu tại vị trí IHL × 4 byte.',size:'4 bit / Giá trị hợp lệ 5-15'},
  tos:{category:'KIỂU DỊCH VỤ',value:'8 bit',title:'Type of Service (ToS)',text:'Mô tả kiểu xử lý mong muốn cho datagram. Slide trình bày 3 bit ưu tiên và các bit kiểu dịch vụ theo định dạng ToS trước đây.',example:'Cách diễn giải hiện nay của byte này là DSCP 6 bit và ECN 2 bit. Việc đánh dấu không bảo đảm giao hàng.',size:'8 bit / Type of Service trong slide 30'},
  length:{category:'KÍCH THƯỚC DATAGRAM',value:'4.000 B',title:'Total Length',text:'Tổng độ dài của cả IP header và payload, tính bằng byte. Khi phân mảnh, mỗi fragment có Total Length của chính nó.',example:'Datagram 1.500 byte với header 20 byte mang 1.480 byte payload.',size:'16 bit / Tối đa 65.535 byte'},
  id:{category:'GHÉP LẠI CÁC MẢNH',value:'0x4A21',title:'Identification',text:'Nhận dạng nhóm mảnh, kết hợp với Source, Destination và Protocol. Trong ví dụ phân mảnh, ID giữ bằng 0x4A21; nó không phải số thứ tự giao hàng.',example:'Máy đích dùng Source, Destination, Protocol và Identification để xác định nhóm mảnh.',size:'16 bit / RFC 6864 cập nhật ý nghĩa ID'},
  flags:{category:'ĐIỀU KHIỂN PHÂN MẢNH',value:'DF / MF',title:'Flags',text:'Có 3 bit: 1 bit dự trữ, DF (Don’t Fragment) và MF (More Fragments). DF = 1 cấm phân mảnh; MF = 1 báo còn mảnh phía sau.',example:'Mảnh cuối có MF = 0. Gói không phân mảnh cũng có MF = 0 và Offset = 0.',size:'3 bit / Reserved, DF, MF'},
  offset:{category:'VỊ TRÍ MẢNH DỮ LIỆU',value:'× 8 B',title:'Fragment Offset',text:'Vị trí dữ liệu của mảnh trong payload gốc, tính theo đơn vị 8 byte. Không tính phần header lặp lại ở mỗi mảnh.',example:'Mảnh đầu mang 1.480 byte dữ liệu, nên mảnh tiếp theo có Offset = 1480 / 8 = 185.',size:'13 bit / Đơn vị 8 byte'},
  ttl:{category:'KIỂM SOÁT HÀNH TRÌNH',value:'4',title:'Time to Live (TTL)',text:'Giới hạn số chặng gói tin có thể đi. Khi chuyển tiếp, router giảm TTL ít nhất 1; nếu cạn TTL thì không chuyển tiếp gói nữa.',example:'Ví dụ đang dùng: TTL 4 qua 3 router còn 1. Chỉ giảm khi chuyển tiếp, không giảm tại máy B chỉ vì nhận gói.',size:'8 bit / RFC 1812 §5.3.1'},
  protocol:{category:'CHUYỂN PAYLOAD LÊN TẦNG TRÊN',value:'1 / 6 / 17',title:'Protocol',text:'Cho máy nhận biết giao thức nào được chứa trong payload IP. ICMP = 1, TCP = 6 và UDP = 17.',example:'Protocol nói loại giao thức. Port trong TCP/UDP mới xác định ứng dụng nhận dữ liệu.',size:'8 bit / Khác port và EtherType'},
  checksum:{category:'PHÁT HIỆN LỖI HEADER',value:'0x'+[...sampleHeader().slice(10,12)].map(hex).join(''),title:'Header Checksum',text:'Chỉ kiểm tra phần header IPv4, không bao phủ payload. Router cần tính lại hoặc cập nhật checksum khi thay đổi TTL hay phân mảnh.',example:'Checksum hợp lệ không bảo đảm dữ liệu đến đích, đúng thứ tự hoặc payload không lỗi.',size:'16 bit / Không phải cơ chế bảo mật'},
  source:{category:'HAI ĐẦU GIAO TIẾP',value:'32 bit',title:'Source Address',text:'Địa chỉ IPv4 của bên gửi. Khi chuyển tiếp thông thường, router không thay đổi IP nguồn; NAT là một cơ chế riêng có thể sửa địa chỉ.',example:'Trong lab hành trình: 192.0.2.10 giữ nguyên suốt các chặng vì không có NAT.',size:'32 bit / 4 octet'},
  destination:{category:'ĐỊA CHỈ ĐỂ TRA ĐƯỜNG',value:'32 bit',title:'Destination Address',text:'Địa chỉ IPv4 của bên nhận cuối cùng, gồm 32 bit hay 4 octet. Router đọc địa chỉ đích này để chuyển datagram về phía mạng đích.',example:'Trong ví dụ: 203.0.113.8 là đích cuối cùng, không phải địa chỉ của từng router trung gian.',size:'32 bit / 4 octet'},
  options:{category:'THÔNG TIN TÙY CHỌN',value:'0-40 B',title:'Options + Padding',text:'Options bổ sung thông tin tùy chọn như ghi lại đường đi hoặc timestamp. Padding làm header có độ dài là bội số của 4 byte.',example:'Header thông thường có IHL = 5 và không có Options. Header tối đa dài 60 byte.',size:'Tối đa 40 byte cùng padding'},
  payload:{category:'DỮ LIỆU ĐƯỢC CHUYÊN CHỞ',value:'TCP / UDP',title:'Payload',text:'Phần dữ liệu IP mang theo từ tầng trên, ví dụ TCP segment hoặc UDP datagram. Header chỉ dẫn cách xử lý; payload chứa dữ liệu cần vận chuyển.',example:'Độ dài payload = Total Length - IHL × 4. Khi phân mảnh, payload được chia và mỗi mảnh có IP header riêng.',size:'Độ dài thay đổi / Nằm sau IP header'}
};
$$('[data-field]').forEach(button=>button.addEventListener('click',()=>{
  const f=fields[button.dataset.field];renderBytes(button.dataset.field);$$('[data-field]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))});
  for(const key of ['category','value','title','text','example','size'])$(`#field-${key}`).textContent=f[key];
  $('#field-value').style.fontSize=f.value.length>9?'30px':f.value.length>6?'38px':'';
}));


const byteRanges={version:[0],ihl:[0],tos:[1],length:[2,3],id:[4,5],flags:[6],offset:[6,7],ttl:[8],protocol:[9],checksum:[10,11],source:[12,13,14,15],destination:[16,17,18,19],options:[],payload:[]};
function renderBytes(field='ttl'){const bytes=sampleHeader();$('#header-bytes').innerHTML=[...bytes].map((v,i)=>`<span class="${byteRanges[field].includes(i)?'byte-selected':''}" title="Byte ${i}"><small>${i}</small>${hex(v)}</span>`).join('');}
renderBytes();
$('#field-value').textContent='4';$('#field-example').textContent='TTL 4 qua ba router còn 1 tại máy B. Khi nhận tại đích, không giảm thêm một chặng.';
$('#delivery-mode').addEventListener('change',renderDelivery);
function renderDelivery(){const mode=$('#delivery-mode').value;const received=mode==='reorder'?[1,3,2]:mode==='loss'?[1,3]:[1,2,3];$('#received-packets').innerHTML=received.map(n=>`<b>${n}</b>`).join('');$('#delivery-explanation').textContent=mode==='reorder'?'Cả ba datagram đều đến, nhưng 3 đến trước 2. IP không có cơ chế sắp lại thứ tự giao hàng.':mode==='loss'?'Datagram 2 bị mất trên đường. Không có hành động tự truyền lại từ IP; máy nhận cũng không có số thứ tự IP chung để tự phát hiện mọi gói bị thiếu.':'Nhận đủ và đúng thứ tự là một kết quả có thể xảy ra, không phải cam kết của dịch vụ IP.';}
renderDelivery();
function renderChecksum(mode='valid'){
 let bytes=sampleHeader(mode==='ttl'?3:4);if(mode==='header')bytes[8]^=1;const payloadByte=mode==='payload'?(0x48^1):0x48;$('#checksum-payload').textContent='0x'+hex(payloadByte);
 const check=internetChecksum(bytes), carried='0x'+[...bytes.slice(10,12)].map(hex).join('');
 $('#checksum-ttl').textContent=bytes[8];$('#checksum-value').textContent=carried;$('#checksum-result').textContent=check===0?'Hợp lệ':'Không hợp lệ';$('#checksum-result').classList.toggle('invalid',check!==0);
 $('#checksum-explanation').textContent=mode==='ttl'?'TTL giảm từ 4 xuống 3, header được tính lại checksum. Cả nội dung lẫn checksum đã cập nhật nên phép kiểm tra vẫn hợp lệ.':mode==='header'?'Lật một bit của byte TTL, nhưng cố ý giữ checksum cũ. Phép kiểm tra phát hiện header không còn phù hợp.':mode==='payload'?'Lật bit cuối của byte payload mẫu: 0x48 thành 0x49. Toàn bộ 20 byte header giữ nguyên. Checksum IPv4 vẫn hợp lệ vì không bao phủ payload.':'Đây là header mẫu hợp lệ. Cộng toàn header, tính cả checksum đang mang, cho kết quả kiểm tra 0x0000.';
 $$('[data-checksum]').forEach(b=>{const active=b.dataset.checksum===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
}
$$('[data-checksum]').forEach(b=>b.addEventListener('click',()=>renderChecksum(b.dataset.checksum)));renderChecksum();
function renderAssembly(mode='complete'){
 const total=Number($('#datagram-size').value),mtu=Number($('#mtu-select').value),r=fragmentDatagram(total,mtu,$('#df-toggle').checked),multiple=r.fragments.length>1;
 $$('[data-assembly]').forEach(b=>{b.disabled=!multiple;b.setAttribute('aria-pressed',String(b.dataset.assembly===mode))});
 if(r.blocked){$('#assembly-track').innerHTML='';$('#assembly-result').textContent='Không tạo mảnh vì DF=1 và gói quá MTU. Không có dữ liệu để ghép.';return;}
 const missing=mode==='missing'||mode==='timeout';
 $('#assembly-track').innerHTML=r.fragments.map((f,i)=>`<div style="flex:${f.data||1}" class="assembly-piece ${missing&&i===1?'hole':''} ${mode==='timeout'?'expired':''}"><strong>${missing&&i===1?'Chưa có':'F'+(i+1)}</strong><span>${f.offset*8}…${f.offset*8+f.data-1} B</span></div>`).join('');
 $('#assembly-result').textContent=!multiple?'Datagram vừa MTU và không bị phân mảnh. Không cần quá trình đợi ghép mảnh.':mode==='timeout'?'Giả lập hết thời hạn chờ: đích bỏ phần datagram chưa ghép xong để giải phóng trạng thái. Đây là sự kiện mô phỏng, không phải thời gian cố định của mọi hệ thống.':missing?'F2 chưa đến: khoảng dữ liệu của nó còn trống. Dù đã có mảnh cuối MF=0, đích vẫn chưa có một datagram hoàn chỉnh để giao lên trên.':`Ví dụ đến theo thứ tự ${r.fragments.map((_,i)=>'F'+(r.fragments.length-i)).join(', ')}. Offset đưa từng phần về đúng vị trí; nhận đủ ${format(total-20)} B dữ liệu mới hoàn tất.`;
}
$$('[data-assembly]').forEach(b=>b.addEventListener('click',()=>renderAssembly(b.dataset.assembly)));
$('#references-list').innerHTML=references.map(r=>`<article id="ref-${r.id}"><h3><a href="${r.url}" target="_blank" rel="noopener">${r.title}</a></h3><p>${r.detail}</p></article>`).join('');

// Fragment lab, including DF failure and the no-fragment case.
function renderFragments(){
  const total=Number($('#datagram-size').value),mtu=Number($('#mtu-select').value),df=$('#df-toggle').checked;
  $('#datagram-output').textContent=`${format(total)} byte`;$('#original-payload').textContent=`Payload ${format(total-20)} B`;$('#mtu-label').textContent=format(mtu);
  const result=fragmentDatagram(total,mtu,df);
  if(result.blocked){$('#fragment-accounting').textContent='DF cấm phân mảnh: không có fragment nào được tạo.';renderAssembly('blocked');$('#fragments-visual').innerHTML='<div class="fragment-blocked"><strong>Không thể đi qua liên kết này.</strong><p>DF = 1 cấm phân mảnh, nhưng datagram lớn hơn MTU. Router không được chia gói và phải loại bỏ datagram ở liên kết này.</p></div>';$('#fragment-equation').textContent=`${total} B > MTU ${mtu} B, DF = 1. Máy nguồn cần gửi gói nhỏ hơn.`;return;}
  $('#fragments-visual').innerHTML=result.fragments.map((f,i)=>`<div class="fragment-row" style="animation-delay:${i*.035}s"><span class="fragment-index">F${i+1}</span><div class="fragment-bar" style="--width:${Math.max(26,f.total/Math.min(mtu,total)*100)}%"><i aria-hidden="true"></i><span>${format(f.data)} B</span></div><span class="fragment-meta">Offset ${f.offset}<br>MF ${f.mf} / Total ${f.total} B</span></div>`).join('');
  const transmitted=result.fragments.reduce((sum,f)=>sum+f.total,0);$('#fragment-accounting').innerHTML=`<span>Payload được giữ <strong>${format(total-20)} B</strong></span><span>Tổng byte IP truyền <strong>${format(transmitted)} B</strong></span><span>Header thêm do chia mảnh <strong>${format(transmitted-total)} B</strong></span>`;renderAssembly('complete');
  $('#fragment-equation').textContent=result.fragments.length===1?`${total} B ≤ MTU ${mtu} B. Không cần phân mảnh; Offset = 0, MF = 0.`:`Mỗi mảnh đầy: ⌊(${mtu} - 20) / 8⌋ × 8 = ${Math.floor((mtu-20)/8)*8} B dữ liệu. ${result.fragments.length} mảnh, cùng Identification.`;
}
$('#datagram-size').addEventListener('input',renderFragments);$('#mtu-select').addEventListener('change',renderFragments);$('#df-toggle').addEventListener('change',renderFragments);renderFragments();

// Quiz remembers a bounded validated selection array in browser-local storage.
const questions=[
  {
    "category": "HÀNH TRÌNH DATAGRAM",
    "question": "Một IPv4 datagram đi qua ba router, không có NAT. Thông tin nào được giữ nguyên?",
    "answers": [
      "Giá trị TTL",
      "Địa chỉ IP nguồn và IP đích",
      "Header checksum",
      "Kích thước luôn giữ nguyên dù bị phân mảnh"
    ],
    "correct": 1,
    "explanation": "Trong chuyển tiếp thông thường, IP hai đầu giữ nguyên. Router giảm TTL, cập nhật header checksum; kích thước có thể thay đổi nếu datagram bị phân mảnh."
  },
  {
    "category": "ĐỘ DÀI HEADER",
    "question": "Trường IHL có giá trị 6. Header IPv4 dài bao nhiêu byte?",
    "answers": [
      "6 byte",
      "20 byte",
      "24 byte",
      "60 byte"
    ],
    "correct": 2,
    "explanation": "IHL tính theo đơn vị 4 byte. IHL = 6 nên header dài 6 × 4 = 24 byte. Header cơ bản có IHL = 5, tương ứng 20 byte."
  },
  {
    "category": "TIME TO LIVE",
    "question": "Datagram có TTL = 2 và cần qua ba router. Điều gì xảy ra?",
    "answers": [
      "Đến đích với TTL = 0",
      "Bị hủy tại router thứ hai",
      "IP tự tăng TTL rồi gửi lại",
      "Chỉ giảm TTL khi đến máy đích"
    ],
    "correct": 1,
    "explanation": "Router thứ nhất giảm TTL từ 2 xuống 1. Router thứ hai giảm xuống 0 và hủy datagram. TTL giới hạn hành trình để gói không chạy vòng vô hạn."
  },
  {
    "category": "HEADER VÀ PAYLOAD",
    "question": "Total Length = 1.500 byte, IHL = 5. Payload dài bao nhiêu byte?",
    "answers": [
      "1.500 byte",
      "1.520 byte",
      "1.480 byte",
      "20 byte"
    ],
    "correct": 2,
    "explanation": "Header dài IHL × 4 = 20 byte. Total Length gồm cả header và payload, nên payload dài 1500 - 20 = 1480 byte."
  },
  {
    "category": "FRAGMENT OFFSET",
    "question": "Datagram 4.000 B, header 20 B, MTU 1.500 B, DF = 0. Offset mảnh thứ hai là bao nhiêu?",
    "answers": [
      "1.500",
      "1.480",
      "185",
      "20"
    ],
    "correct": 2,
    "explanation": "Mảnh đầu chứa 1480 byte dữ liệu. Offset tính theo đơn vị 8 byte, nên mảnh tiếp theo có Offset = 1480 / 8 = 185. Phần header không được tính vào offset."
  },
  {
    "category": "FLAGS VÀ GHÉP MẢNH",
    "question": "Với một datagram đã bị chia thành nhiều mảnh, phát biểu nào đúng?",
    "answers": [
      "Mọi mảnh đều có MF = 0",
      "Mảnh đầu luôn có MF = 0",
      "Mảnh cuối có MF = 0; các mảnh trước có MF = 1",
      "Mọi mảnh đều có Offset = 0"
    ],
    "correct": 2,
    "explanation": "MF = 1 báo còn mảnh phía sau; mảnh cuối có MF = 0. Các mảnh giữ chung Identification và được tập hợp lại tại máy đích dựa thêm vào địa chỉ nguồn, đích, Protocol và Offset."
  },
  {
    "category": "HEADER CHECKSUM",
    "question": "IPv4 header checksum hợp lệ cho phép kết luận điều gì?",
    "answers": [
      "Payload chắc chắn không lỗi",
      "Datagram chắc chắn tới đích",
      "Không phát hiện lỗi header theo phép kiểm tra này",
      "Datagram sẽ đến đúng thứ tự"
    ],
    "correct": 2,
    "explanation": "Checksum chỉ bao phủ header IPv4 và không phát hiện được mọi kiểu lỗi. Nó không bảo đảm giao hàng, thứ tự hoặc toàn vẹn payload."
  },
  {
    "category": "MTU VÀ CỜ DF",
    "question": "Datagram lớn hơn MTU của liên kết nhưng DF = 1. Router xử lý thế nào?",
    "answers": [
      "Vẫn chia gói để gửi tiếp",
      "Không được phân mảnh, phải loại bỏ datagram",
      "Xóa DF rồi tự chia gói",
      "Ghép thêm dữ liệu để vừa MTU"
    ],
    "correct": 1,
    "explanation": "DF là Don’t Fragment. Khi DF = 1, router không được phân mảnh. Nếu datagram không vừa MTU, nó không thể đi qua liên kết đó; bản thân IP không tự truyền lại gói."
  }
];
let quizAnswers=Array(questions.length).fill(null),quizIndex=0;
try{const saved=JSON.parse(storage.get('ip-atlas-ip-quiz-v3'));if(Array.isArray(saved)&&saved.length===questions.length&&saved.every(v=>v===null||(Number.isInteger(v)&&v>=0&&v<4)))quizAnswers=saved;}catch{/* A corrupt or older save does not block learning. */}
quizIndex=Math.max(0,quizAnswers.findIndex(v=>v===null));
function saveQuiz(){const saved=storage.set('ip-atlas-ip-quiz-v3',JSON.stringify(quizAnswers));$('#quiz-saved').textContent=saved?'Tiến độ lưu trên trình duyệt này.':'Tiến độ chỉ giữ trong phiên này.';}
function renderQuiz(){
  const q=questions[quizIndex],answer=quizAnswers[quizIndex],answered=answer!==null;
  $('#quiz-category').textContent=q.category;$('#quiz-counter').textContent=`${quizIndex+1} / ${questions.length}`;$('#quiz-question').textContent=q.question;
  $('#quiz-score').textContent=quizAnswers.filter((v,i)=>v===questions[i].correct).length;
  $('#quiz-answers').innerHTML=q.answers.map((text,index)=>`<button class="quiz-answer ${answered&&index===q.correct?'correct':''} ${answered&&index===answer&&answer!==q.correct?'incorrect':''}" data-answer="${index}" ${answered?'disabled':''}><span class="answer-letter">${'ABCD'[index]}</span><span>${text}</span></button>`).join('');
  $('#quiz-feedback').hidden=!answered;
  if(answered){$('#quiz-feedback').classList.toggle('incorrect',answer!==q.correct);$('#quiz-feedback').innerHTML=`<strong>${answer===q.correct?'Đáp án phù hợp.':'Điểm cần phân biệt.'}</strong>${q.explanation}`;}
  const complete=quizAnswers.every(v=>v!==null);
  $('#quiz-next').disabled=!answered;
  $('#quiz-next').innerHTML=quizIndex===questions.length-1?`${complete?'Xem kết quả':'Về câu đầu'}${icon('circle-check')}`:`Câu tiếp theo${icon('chevron-right')}`;
  $$('[data-answer]').forEach(button=>button.addEventListener('click',()=>{if(quizAnswers[quizIndex]!==null)return;quizAnswers[quizIndex]=Number(button.dataset.answer);saveQuiz();renderQuiz()}));
}
$('#quiz-next').addEventListener('click',()=>{if(quizIndex===questions.length-1&&quizAnswers.every(v=>v!==null)){const score=quizAnswers.filter((v,i)=>v===questions[i].correct).length;$('#quiz-question').textContent=`Bạn đã hoàn thành: ${score}/${questions.length} câu đúng.`;$('#quiz-category').textContent='HÀNH TRÌNH ĐÃ HOÀN TẤT';$('#quiz-answers').innerHTML=`<div class="quiz-complete"><p>${score===questions.length?'Bạn đã kết nối được các mảnh ghép quan trọng của IP.':'Xem lại giải thích và thử các phòng lab để củng cố những phần còn nhầm lẫn.'}</p><button class="button button-primary" id="quiz-review">Xem lại từng câu</button></div>`;$('#quiz-feedback').hidden=true;$('#quiz-next').disabled=true;$('#quiz-review').addEventListener('click',()=>{quizIndex=0;renderQuiz()});return;}quizIndex=(quizIndex+1)%questions.length;renderQuiz()});
$('#quiz-reset').addEventListener('click',()=>{quizAnswers=Array(questions.length).fill(null);quizIndex=0;saveQuiz();renderQuiz()});renderQuiz();

// Report mode shares evidence and examples with the long-form analysis.
const slides=reportSlides;
let slideIndex=0;
const packetGraphic=()=>`<div class="slide-packet"><div><b>Header</b><span>20 B</span></div><div><b>Payload</b><span>3.980 B</span></div></div><div class="diagram-caption mono">Total Length = 4.000 B</div>`;
const routeGraphic=(ttl=false)=>`<div class="slide-route">${['A','R1','R2','R3','B'].map((name,i)=>`<div><span>${name}</span><b>${ttl?[4,3,2,1,1][i]:i===0?'Nguồn':i===4?'Đích':'Router'}</b></div>`).join('')}</div><p class="diagram-caption">${ttl?'B nhận TTL 1; không có thêm chặng chuyển tiếp.':'Source 192.0.2.10 / Destination 203.0.113.8'}</p>`;
function slideGraphic(kind){
 const frag=fragmentDatagram(4000,1500).fragments;
 if(kind==='layers')return `<div class="slide-layers"><div>Ứng dụng <small>Dữ liệu có ý nghĩa với ứng dụng</small></div><div>TCP / UDP <small>Payload được giao cho IP</small></div><div class="emphasis">IPv4 <small>Định dạng datagram chung</small></div><div>Liên kết A / Liên kết B <small>Mỗi liên kết có cách đóng khung riêng</small></div></div>`;
 if(kind==='packet')return packetGraphic();
 if(kind==='delivery')return `<div class="slide-delivery"><span>Gửi</span><div class="packet-trio"><b>1</b><b>2</b><b>3</b></div><span>Nhận có thể là</span><div class="packet-trio"><b>1</b><b>3</b><b>2</b></div></div><p class="diagram-caption">Không có cam kết thứ tự ở tầng IP.</p>`;
 if(kind==='route'||kind==='ttl')return routeGraphic(kind==='ttl');
 if(kind==='header')return `<div class="mini-header">${[['Version',4],['IHL',4],['DS / ECN',8],['Total Length',16],['Identification',16],['Flags',3],['Offset',13],['TTL',8],['Protocol',8],['Checksum',16],['Source Address',32],['Destination Address',32]].map(([n,b])=>`<div style="grid-column:span ${b}">${n}</div>`).join('')}</div><p class="diagram-caption">Mỗi hàng 32 bit / Header cơ bản 20 byte</p>`;
 if(kind==='fields')return `<dl class="slide-fields"><div><dt>Gửi từ đâu?</dt><dd>Source / 32 bit</dd></div><div><dt>Gửi đến đâu?</dt><dd>Destination / 32 bit</dd></div><div><dt>Payload thuộc loại gì?</dt><dd>Protocol / 8 bit</dd></div><div><dt>Xử lý lưu lượng thế nào?</dt><dd>DSCP 6 + ECN 2 bit</dd></div></dl>`;
 if(kind==='checksum')return `<div class="checksum-compare"><div><span>TTL 4</span><strong>0x${[...sampleHeader(4).slice(10,12)].map(hex).join('')}</strong></div><div><span>TTL 3</span><strong>0x${[...sampleHeader(3).slice(10,12)].map(hex).join('')}</strong></div></div><p class="diagram-caption">Cùng header mẫu; đổi TTL rồi tính lại checksum.</p>`;
 if(kind==='mtu')return `<div class="mtu-diagram"><div><b>Datagram</b><span>4.000 B</span></div><div><b>Giới hạn liên kết</b><span>1.500 B</span></div></div><p class="diagram-caption">Kích thước vượt MTU; cần xử lý trước khi gửi.</p>`;
 if(kind==='fragments'||kind==='fragment-table')return `<table class="slide-table"><thead><tr><th>Mảnh</th><th>Data (B)</th><th>Offset</th><th>MF</th><th>Total (B)</th></tr></thead><tbody>${frag.map((f,i)=>`<tr><th>F${i+1}</th><td>${f.data}</td><td>${f.offset}</td><td>${f.mf}</td><td>${f.total}</td></tr>`).join('')}</tbody></table><p class="diagram-caption mono">⌊(1500 − 20) / 8⌋ × 8 = 1480 B</p>`;
 if(kind==='reassembly'||kind==='loss')return `<div class="slide-assembly">${frag.map((f,i)=>`<div class="${kind==='loss'&&i===1?'hole':''}" style="flex:${f.data}"><b>${kind==='loss'&&i===1?'Thiếu F2':'F'+(i+1)}</b><small>${f.offset*8}…${f.offset*8+f.data-1}</small></div>`).join('')}</div><p class="diagram-caption">${kind==='loss'?'Thiếu byte 1480…2959: chưa thể giao payload đầy đủ.':'Thứ tự đến có thể là F3, F1, F2. Vị trí ghép vẫn là F1, F2, F3.'}</p>`;
 if(kind==='pmtu')return `<div class="pmtu-diagram"><div>Liên kết A<strong>9.000 B</strong></div><div>Liên kết B<strong>1.500 B</strong></div><div>Liên kết C<strong>1.500 B</strong></div></div><p class="diagram-caption mono">Path MTU = min(9000, 1500, 1500) = 1500 B</p>`;
 return `<div class="summary-diagram"><div><b>Máy nguồn</b><span>Tạo header + payload</span></div><div><b>Router</b><span>Chuyển tiếp; chia khi cần và được phép</span></div><div><b>Máy đích</b><span>Ghép đủ; giao payload lên trên</span></div></div>`;
}
function renderSlide(){
 const s=slides[slideIndex];
 $('#slide-content').innerHTML=`<div class="slide-topic">${s.topic}</div><h2>${s.title}</h2><div class="slide-body"><div class="slide-argument"><p>${s.claim}</p><ul>${s.points.map(p=>`<li>${p}</li>`).join('')}</ul></div><div class="slide-graphic">${slideGraphic(s.kind)}</div></div><div class="slide-sources">${s.refs.map(id=>{const r=references.find(r=>r.id===id);return `<a href="${r.url}" target="_blank" rel="noopener">${r.title}</a>`}).join('')}</div>`;
 $('#speaker-notes').innerHTML=`<h3>Ghi chú thuyết trình</h3>${s.notes.split('\n').map(p=>`<p>${p}</p>`).join('')}`;
 $('#slide-counter').textContent=`${slideIndex+1} / ${slides.length}`;$('#slide-prev').disabled=slideIndex===0;$('#slide-next').disabled=slideIndex===slides.length-1;
 $('#slide-dots').innerHTML=slides.map((s,index)=>`<button class="${index===slideIndex?'active':''}" aria-label="Slide ${index+1}: ${s.topic}" ${index===slideIndex?'aria-current="step"':''} data-slide="${index}"></button>`).join('');
 $$('[data-slide]').forEach(button=>button.addEventListener('click',()=>{slideIndex=Number(button.dataset.slide);renderSlide()}));
}
function toggleNotes(){const panel=$('#speaker-notes');panel.hidden=!panel.hidden;$('#notes-toggle').setAttribute('aria-expanded',String(!panel.hidden));}
$('#notes-toggle').addEventListener('click',toggleNotes);
$('#slide-lab').addEventListener('click',()=>{$('#slides-dialog').close();document.getElementById(slides[slideIndex].kind==='checksum'?'checksum':slides[slideIndex].kind==='delivery'?'dich-vu':slides[slideIndex].kind==='pmtu'?'phan-bien':slides[slideIndex].refs.includes('host')?'phan-manh':slides[slideIndex].kind==='fields'?'goi-tin':slides[slideIndex].kind==='packet'?'goi-tin':slides[slideIndex].kind==='ttl'||slides[slideIndex].kind==='route'?'hanh-trinh':slides[slideIndex].kind.includes('frag')||slides[slideIndex].kind==='mtu'?'phan-manh':'ban-chat').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});});
$$('.slide-open').forEach(button=>button.addEventListener('click',()=>{stopJourney();renderSlide();$('#slides-dialog').showModal()}));
$('#slide-prev').addEventListener('click',()=>{if(slideIndex>0){slideIndex--;renderSlide()}});$('#slide-next').addEventListener('click',()=>{if(slideIndex<slides.length-1){slideIndex++;renderSlide()}});
$('#slides-dialog').addEventListener('keydown',event=>{if(event.key==='ArrowRight'){event.preventDefault();$('#slide-next').click()}else if(event.key==='ArrowLeft'){event.preventDefault();$('#slide-prev').click()}else if(event.key==='Home'){event.preventDefault();slideIndex=0;renderSlide()}else if(event.key==='End'){event.preventDefault();slideIndex=slides.length-1;renderSlide()}else if(event.key.toLowerCase()==='n'){event.preventDefault();toggleNotes()}});
$('#slides-dialog .brand').addEventListener('click',event=>{event.preventDefault();$('#slides-dialog').close()});

// Pausing in background prevents timers from continuing an unseen lesson.
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopJourney();});
