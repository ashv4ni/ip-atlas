import {fragmentDatagram,internetChecksum,sampleHeader,makeHeader,inspectHeader,checksumLabel,forwardHeader,selectRoute,assemblyProgress,buildJourney,hex} from './ip-core.js';
import {headerFields} from './lab-data.js';

const $=(root,selector)=>root.querySelector(selector);
const $$=(root,selector)=>[...root.querySelectorAll(selector)];
const format=n=>new Intl.NumberFormat('vi-VN').format(n);
const icon=name=>`<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`;
function pressed(root,selector,value,key){$$(root,selector).forEach(b=>{const active=b.dataset[key]===value;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});}
function control(label,id){return `<button type="button" class="button button-quiet" id="${id}">${label}</button>`;}

export function initLabs(){
  const definitions={
    encapsulation:['Đóng gói từ ứng dụng đến liên kết',initEncapsulation],
    forwarding:['Router chọn next hop như thế nào?',initForwarding],
    ttl:['TTL, vòng lặp và frame ở mỗi chặng',initTtl],
    delivery:['Năm datagram độc lập',initDelivery],
    header:['Khám phá header tới từng bit',initHeader],
    checksum:['So sánh header trước và sau',initChecksum],
    fragment:['Phân mảnh và buffer ghép tại đích',initFragments],
    full:['Trọn hành trình datagram',initFullJourney]
  };
  const labs={};
  for(const [id,[title,initialize]] of Object.entries(definitions)){
    const root=document.querySelector(`[data-lab="${id}"]`);
    labs[id]={root,title,...initialize(root)};
  }
  const pauseAll=()=>Object.values(labs).forEach(lab=>lab.pause?.());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll()});
  return {labs,pauseAll};
}

function initEncapsulation(root){
  const layers={
    app:['TẦNG ỨNG DỤNG','Dữ liệu này có ý nghĩa gì?','HTTP hay DNS quy định ý nghĩa dữ liệu ứng dụng. IP không cần đọc nội dung này để chuyển tiếp.'],
    transport:['TẦNG GIAO VẬN','Giao cho điểm cuối ứng dụng nào?','TCP/UDP header có port để nhận diện điểm cuối ứng dụng. Cả header tầng giao vận và dữ liệu ứng dụng đều nằm trong IP payload.'],
    ip:['TẦNG LIÊN MẠNG','Đưa packet về phía IP đích bằng cách nào?','IP thêm header chứa Source, Destination và thông tin xử lý. Datagram 4.000 B trong bài gồm IP header 20 B và payload 3.980 B.'],
    link:['TẦNG TRUY NHẬP MẠNG','Truyền qua liên kết hiện tại bằng cách nào?','Ethernet hoặc Wi-Fi đóng gói IP datagram trong frame. MTU giới hạn kích thước IP packet; L2 header và trailer phụ thuộc công nghệ liên kết.']
  };
  const select=id=>{
    const [label,title,text]=layers[id];
    $$(root,'[data-layer]').forEach(b=>{const active=b.dataset.layer===id;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});
    $(root,'.small-tag').textContent=label;$(root,'#layer-title').textContent=title;$(root,'#layer-detail').textContent=text;
  };
  $$(root,'[data-layer]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.layer)));
  select('ip');return {reset:()=>select('ip')};
}

function initForwarding(root){
  root.innerHTML=`<div class="lab-intro"><h3>Đích cuối và chặng kế là hai địa chỉ khác nhau.</h3><p>Trong ví dụ rẽ nhánh này, R1 dùng IP đích để tra bảng đã có sẵn.</p></div><div class="forwarding-controls"><label for="forward-destination">IP đích<select id="forward-destination"><option>203.0.113.8</option><option>198.51.100.8</option></select></label><label class="check-label"><input type="checkbox" id="forward-advanced">Thử prefix cụ thể hơn và tuyến mặc định</label></div><div class="forwarding-layout"><table class="technical-table"><caption>Bảng chuyển tiếp của R1</caption><thead><tr><th>Destination prefix</th><th>Next hop</th><th>Kết quả</th></tr></thead><tbody id="forward-rows"></tbody></table><div class="forward-branches" aria-label="Nhánh được router lựa chọn"><div class="forward-source">A <span>gửi tới R1</span></div><div class="forward-router">R1<span>tra IP đích</span></div><div id="forward-targets"></div></div></div><p class="experiment-result" id="forward-explanation" aria-live="polite"></p><details><summary>Đọc /24, /25 và /0 thế nào?</summary><p>/24 là 24 bit đầu của địa chỉ phải khớp prefix. Nếu nhiều dòng cùng khớp, chọn prefix dài nhất. /0 không yêu cầu bit nào nên làm tuyến mặc định. Đây là cách dùng bảng, không phải bài học xây dựng bảng hay subnetting.</p></details>`;
  const basic=[{prefix:'203.0.113.0/24',next:'R2'},{prefix:'198.51.100.0/24',next:'R3'}];
  function render(){
    const advanced=$(root,'#forward-advanced').checked;
    const routes=advanced?[...basic,{prefix:'203.0.113.128/25',next:'R4'},{prefix:'0.0.0.0/0',next:'R5'}]:basic;
    const destination=$(root,'#forward-destination').value,selected=selectRoute(destination,routes);
    $(root,'#forward-rows').innerHTML=routes.map(r=>`<tr class="${r===selected?'route-selected':''}" data-prefix="${r.prefix}"><td><code>${r.prefix}</code></td><td>${r.next}</td><td>${r===selected?'Được chọn':'Không chọn'}</td></tr>`).join('');
    $(root,'#forward-targets').innerHTML=routes.map(r=>`<div class="route-target ${r===selected?'active':''}"><b>${r.next}</b><span>${r.prefix}</span></div>`).join('');
    $(root,'#forward-explanation').innerHTML=`IP đích vẫn là <strong>${destination}</strong>. Dòng <code>${selected.prefix}</code> được chọn; R1 gửi frame tiếp theo đến <strong>${selected.next}</strong>. Next hop không thay thế địa chỉ đích trong IP header.`;
  }
  $(root,'#forward-destination').addEventListener('change',render);
  $(root,'#forward-advanced').addEventListener('change',()=>{
    const options=['203.0.113.8','198.51.100.8',...($(root,'#forward-advanced').checked?['203.0.113.200','192.0.2.200']:[])];
    $(root,'#forward-destination').innerHTML=options.map(ip=>`<option>${ip}</option>`).join('');render();
  });
  render();return {reset(){ $(root,'#forward-advanced').checked=false;$(root,'#forward-advanced').dispatchEvent(new Event('change'));}};
}

function initTtl(root){
  let mode='normal',index=0,states=[],timer=null;
  function pause(){clearInterval(timer);timer=null;$(root,'#journey-play').innerHTML=icon('player-play')+`<span>${index?'Tiếp tục':'Gửi gói tin'}</span>`;}
  function reset(){
    pause();index=0;
    const ttl=Number($(root,'#ttl-input').value);let header=sampleHeader(ttl);
    states=[{node:0,header,ttl,drop:false}];
    for(let i=0;i<(mode==='loop'?ttl:3);i++){
      const node=i%3+1,result=forwardHeader(header);
      if(result.error){states.push({node,header,ttl:0,drop:true});break;}
      header=result.headers[0];states.push({node,header,ttl:header[8],drop:false});
    }
    if(!states.at(-1).drop)states.push({node:4,header,ttl:header[8],drop:false});
    render();
  }
  function render(){
    const state=states[index],end=index===states.length-1;
    $(root,'#ttl-output').textContent=$(root,'#ttl-input').value;
    $(root,'#live-ttl').textContent=state.ttl;
    $(root,'#ttl-caption').textContent=state.drop?'TTL cạn tại router':index?`${Math.min(index,states.length-2)} lần chuyển tiếp`:'Chưa qua router';
    $(root,'#live-checksum').textContent=state.drop?'Gói bị loại':checksumLabel(state.header);
    $(root,'#travel-packet').setAttribute('transform',`translate(${90+state.node*205} 80)`);
    $(root,'#travel-packet').style.opacity=state.drop?'.2':'1';
    $(root,'#journey-trail').style.strokeDashoffset=100-state.node*25;
    $(root,'#journey-loop-wire').toggleAttribute('hidden',mode!=='loop');
    $$(root,'.journey-node').forEach((n,i)=>{n.classList.toggle('current',i===state.node);n.classList.toggle('visited',states.slice(0,index).some(s=>s.node===i))});
    $(root,'#journey-state').textContent=state.drop?'TTL CẠN / DATAGRAM BỊ HỦY':end?'ĐÃ ĐẾN ĐÍCH':index?'ĐANG CHUYỂN TIẾP':'SẴN SÀNG';
    $(root,'#journey-description').textContent=state.drop?`TTL đầu vào 1 tại R${state.node}; không có frame gửi sang hop kế. Minh họa phản hồi ICMP Time Exceeded (11/0) về A khi đủ điều kiện.`:end?`B nhận TTL còn ${state.ttl}; máy đích không giảm TTL chỉ vì nhận datagram.`:!index?'A tạo datagram. IP đích là B, nhưng frame đầu tiên được gửi đến router R1.':mode==='loop'?`R${state.node} giảm TTL xuống ${state.ttl}, cập nhật checksum rồi chuyển tiếp theo vòng R1 → R2 → R3 → R1. Bảng đường đi bị cấu hình vòng.`:`R${state.node} kiểm tra header, tra IP đích, giảm TTL xuống ${state.ttl}, cập nhật checksum và tạo frame cho liên kết kế tiếp.`;
    const from=state.node===0?'A':state.node===4?'R3':`R${state.node}`;
    const next=state.node===0?'R1':state.node===4?'B':mode==='loop'?`R${state.node%3+1}`:state.node===3?'B':`R${state.node+1}`;
    $(root,'#hop-frame').innerHTML=state.drop?`<strong>Không có frame được chuyển tiếp.</strong><p>ICMP 11/0 là phản hồi lỗi về nguồn, không phải truyền lại datagram gốc.</p>`:`<span class="datum-label">${state.node===4?'Frame vừa nhận':'Frame trên liên kết kế tiếp'} · giả sử Ethernet</span><dl><div><dt>Source MAC</dt><dd>MAC ${from}${from==='A'?'':' (ra)'}</dd></div><div><dt>Destination MAC</dt><dd>MAC ${next}${next==='B'?'':' (vào)'}</dd></div><div><dt>IP hai đầu</dt><dd>192.0.2.10 → 203.0.113.8</dd></div></dl><p>L2 giao từng chặng; địa chỉ L3 giữ nguyên trong ví dụ không NAT. Mỗi router bỏ lớp đóng khung cũ và tạo frame mới.</p>`;
    $(root,'#journey-step').disabled=end;
    if(end){pause();$(root,'#journey-play').innerHTML=icon('refresh')+'<span>Gửi lại</span>';}
    pressed(root,'[data-journey-mode]',mode,'journeyMode');
  }
  function next(){if(index<states.length-1){index++;render();}}
  $(root,'#journey-step').addEventListener('click',()=>{pause();next()});
  $(root,'#journey-reset').addEventListener('click',reset);
  $(root,'#ttl-input').addEventListener('input',reset);
  $$(root,'[data-journey-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.journeyMode;$(root,'#ttl-input').value=mode==='ttl'?2:4;reset()}));
  $(root,'#journey-play').addEventListener('click',()=>{if(timer){pause();return;}if(index===states.length-1)reset();timer=setInterval(next,1450);$(root,'#journey-play').innerHTML=icon('player-pause')+'<span>Tạm dừng</span>';next();});
  reset();return {reset,pause};
}

function initDelivery(root){
  root.innerHTML=`<div class="experiment-controls"><label for="delivery-mode">Tình huống<select id="delivery-mode"><option value="normal">Nhận đủ, đúng thứ tự</option><option value="reorder">Đến sai thứ tự</option><option value="loss">Mất datagram 4</option><option value="mixed">Sai thứ tự và mất gói</option></select></label><p>Số 1–5 là nhãn để theo dõi, không phải số thứ tự do IP cung cấp.</p></div><div class="delivery-view"><div><span>A đã gửi</span><div class="packet-trio">${[1,2,3,4,5].map(n=>`<b>${n}</b>`).join('')}</div></div><span class="delivery-medium">Năm datagram độc lập</span><div><span>B đã nhận</span><div id="received-packets" class="packet-trio"></div></div></div><div class="lab-inline-controls">${control('Nhận tiếp','delivery-next')}${control('Đặt lại','delivery-reset')}</div><p id="delivery-explanation" class="experiment-result" aria-live="polite"></p>`;
  let index=0;const orders={normal:[1,2,3,4,5],reorder:[1,3,2,4,5],loss:[1,2,3,5],mixed:[1,3,2,5]};
  function render(){
    const mode=$(root,'#delivery-mode').value,order=orders[mode],done=index===order.length;
    $(root,'#received-packets').innerHTML=index?order.slice(0,index).map(n=>`<b>${n}</b>`).join(''):'<span class="waiting-label">Chưa nhận</span>';
    $(root,'#delivery-next').disabled=done;
    $(root,'#delivery-explanation').textContent=!done?'Bấm Nhận tiếp để quan sát các datagram đến B. Mỗi gói được xử lý độc lập.':mode==='normal'?'Lần này nhận đủ, đúng thứ tự. Đó là kết quả có thể xảy ra, không phải cam kết của IP.':mode==='reorder'?'Datagram 3 tới trước 2. IP không tự sắp lại thứ tự giao hàng.':'Datagram 4 đã mất'+(mode==='mixed'?'; 3 tới trước 2':'')+'. IP không tự truyền lại gói 4. Nếu cần khôi phục, tầng trên phải cung cấp cơ chế phù hợp.';
  }
  const reset=()=>{index=0;render()};
  $(root,'#delivery-mode').addEventListener('change',reset);$(root,'#delivery-reset').addEventListener('click',reset);$(root,'#delivery-next').addEventListener('click',()=>{index++;render()});reset();return {reset};
}

function initFullJourney(root){
  root.innerHTML=`<div class="full-toolbar"><label for="full-scenario">Kịch bản<select id="full-scenario"><option value="success">Đến đích thành công</option><option value="ttl">TTL cạn tại R2</option><option value="loop">Vòng lặp R1–R2–R3</option><option value="df">DF=1: vượt MTU</option><option value="checksum">Header lỗi trên đường đến R1</option><option value="reorder">F3 tới trước F1 và F2</option><option value="loss">Mất F2 và hết thời hạn ghép</option></select></label><span class="mono" id="full-counter"></span></div><div class="full-topology" role="img" aria-label="A qua R1, R2, R3 tới B; MTU giữa R2 và R3 là 1500 byte"><div class="full-links"><span>9.000 B</span><span>9.000 B</span><span class="bottleneck">1.500 B</span><span>9.000 B</span></div><div class="full-nodes">${['A','R1','R2','R3','B'].map((n,i)=>`<div data-full-node="${i}"><b>${n}</b><small>${i===0?'Máy nguồn':i===4?'Máy đích':'Router'}</small></div>`).join('')}</div><div class="full-traveler" id="full-traveler" aria-hidden="true"><i></i></div></div><div class="full-event" aria-live="polite"><span id="full-stage" class="small-tag"></span><h3 id="full-event-title"></h3><p id="full-explanation"></p></div><div id="full-current" class="full-current"></div><div id="full-buffer"></div><details class="full-history"><summary>Nhật ký các bước đã đi</summary><ol id="full-log"></ol></details><div class="full-controls">${control('Bước trước','full-prev')}${control('Bước tiếp theo','full-next')}<button class="button button-primary" id="full-play">Tự động chạy</button>${control('Đặt lại','full-reset')}</div><p class="subtle-note">IPv4 unicast, header 20 B, không NAT/tunnel/options, không chia lại mảnh; mỗi router giảm TTL 1. IP dùng cho tài liệu minh họa. ICMP chỉ là phản hồi khi đủ điều kiện, không bảo đảm phản hồi luôn đến.</p>`;
  const inspection=document.createElement('div');inspection.className='full-inspection';
  root.insertBefore(inspection,$(root,'#full-current'));
  inspection.append($(root,'#full-current'),$(root,'#full-buffer'));
  const history=$(root,'.full-history');
  history.querySelector('summary').textContent='Nhật ký và giả định của mô phỏng';
  history.append($(root,':scope > .subtle-note'));
  $(root,'.full-event').append(history);
  let index=0,states=[],timer=null;
  function pause(){clearInterval(timer);timer=null;$(root,'#full-play').textContent='Tự động chạy';}
  function reset(){pause();index=0;states=buildJourney({scenario:$(root,'#full-scenario').value});render();}
  function render(){
    const state=states[index],previous=states[index-1],headers=state.headers.map(inspectHeader);
    const loop=$(root,'#full-scenario').value==='loop';
    $$(root,'.full-links span').forEach((span,i)=>{span.textContent=!loop&&i===2?'1.500 B':'9.000 B';span.classList.toggle('bottleneck',!loop&&i===2)});
    $(root,'.full-topology').setAttribute('aria-label',loop?'Vòng R1, R2, R3 quay về R1; các liên kết MTU 9000 byte để chỉ xét TTL.':'A qua R1, R2, R3 tới B; MTU giữa R2 và R3 là 1500 byte.');
    $(root,'#full-counter').textContent=`Bước ${index+1} / ${states.length}`;
    $$(root,'[data-full-node]').forEach((n,i)=>{n.classList.toggle('active',i===state.node);n.classList.toggle('failed',i===state.node&&Boolean(state.drop))});
    $(root,'#full-traveler').style.left=`${10+state.node*20}%`;
    $(root,'#full-traveler').classList.toggle('is-fragmented',headers.length>1);
    $(root,'#full-traveler').classList.toggle('is-dropped',Boolean(state.drop));
    const labels={application:'TẠO DỮ LIỆU',create:'ĐÓNG GÓI',forward:'TRA ĐƯỜNG VÀ CHUYỂN TIẾP',fragment:'MTU ĐẦU RA',receive:'BUFFER Ở ĐÍCH',deliver:'GIAO LÊN TẦNG TRÊN',drop:'DỪNG TẠI ĐÂY',timeout:'HỦY TRẠNG THÁI CHƯA ĐỦ'};
    $(root,'#full-stage').textContent=labels[state.stage];$(root,'#full-event-title').textContent=state.title;$(root,'#full-explanation').textContent=state.explanation;
    $(root,'#full-current').innerHTML=headers.length?`<div class="packet-identity"><span>Source <b>192.0.2.10</b></span><span>Destination <b>203.0.113.8</b></span><span>Protocol <b>6 · TCP</b></span><span>ID <b>0x4A21</b></span><span>DF <b>${headers[0].df}</b></span></div><div class="table-scroll"><table class="technical-table current-packets"><caption>${headers.length>1?'Các fragment hiện tại':'Datagram hiện tại'}</caption><thead><tr><th>Gói</th><th>Total (B)</th><th>TTL</th><th>Offset</th><th>MF</th><th>Checksum</th></tr></thead><tbody>${headers.map((h,i)=>{const old=previous?.headers[i]?inspectHeader(previous.headers[i]):null;return `<tr><th>${headers.length>1?'F'+(i+1):'D'}</th><td class="${old&&old.total!==h.total?'changed':''}">${format(h.total)}</td><td class="${old&&old.ttl!==h.ttl?'changed':''}">${state.error==='ttl'?'1 → 0':h.ttl}</td><td>${h.offset}</td><td>${h.mf}</td><td class="${old&&old.checksum!==h.checksum?'changed':''}">${checksumLabel(state.headers[i])}${state.error==='checksum'?' · lỗi':''}</td></tr>`}).join('')}</tbody></table></div>${state.drop?`<div class="feedback-message">${state.feedback}${state.error==='ttl'?' · TTL 0 là kết quả loại bỏ; không có packet TTL 0 được gửi tiếp.':''}</div>`:''}`:'<div class="application-data"><span>Dữ liệu ứng dụng</span><span>Header giao vận + dữ liệu = payload IP 3.980 B</span><strong>Chưa có IP header</strong></div>';
    const fragments=state.headers.map(h=>{const v=inspectHeader(h);return {offset:v.offset,data:v.total-v.ihl*4,mf:v.mf}});
    $(root,'#full-buffer').innerHTML=headers.length>1?bufferMarkup(fragments,state.received,state.expired):'';
    $(root,'#full-log').innerHTML=states.slice(0,index+1).map(s=>`<li>${s.title}</li>`).join('');
    $(root,'#full-prev').disabled=index===0;$(root,'#full-next').disabled=index===states.length-1;
    root.dataset.stage=state.stage;root.dataset.delivered=String(state.delivered);
    if(index===states.length-1)pause();
  }
  function next(){if(index<states.length-1){index++;render();}}
  $(root,'#full-scenario').addEventListener('change',reset);$(root,'#full-prev').addEventListener('click',()=>{pause();index--;render()});$(root,'#full-next').addEventListener('click',()=>{pause();next()});$(root,'#full-reset').addEventListener('click',reset);
  $(root,'#full-play').addEventListener('click',()=>{if(timer){pause();return;}if(index===states.length-1)reset();timer=setInterval(next,1900);$(root,'#full-play').textContent='Tạm dừng';next();});
  reset();return {reset,pause};
}

function bufferMarkup(fragments,received,expired=false){
  const progress=assemblyProgress(fragments,received),total=fragments.reduce((n,f)=>n+f.data,0);
  return `<div class="buffer-caption"><span>Buffer tại B</span><strong>${format(progress.bytes)} / ${format(total)} B${expired?' · đã hủy':progress.complete?' · đủ dữ liệu':''}</strong></div><div class="assembly-track">${fragments.map((f,i)=>`<div class="assembly-piece ${progress.indices.includes(i)?'received':'hole'} ${expired?'expired':''}" style="flex:${f.data}" data-buffer-fragment="${i}"><strong>F${i+1}</strong><span>${f.offset*8}…${f.offset*8+f.data-1}</span></div>`).join('')}</div>`;
}

function initHeader(root){
  const groups={format:['Định dạng','version','ihl','length','options'],address:['Địa chỉ','source','destination'],journey:['Hành trình','ttl','checksum'],processing:['Xử lý payload','tos','protocol'],fragment:['Phân mảnh','id','flags','offset']};
  const ranges={version:[0],ihl:[0],tos:[1],length:[2,3],id:[4,5],flags:[6,7],offset:[6,7],ttl:[8],protocol:[9],checksum:[10,11],source:[12,13,14,15],destination:[16,17,18,19]};
  let field='ttl',bitPart='dscp',group='journey';
  $(root,'#header-group-legend').innerHTML=Object.entries(groups).map(([key,[label]])=>`<button class="header-group" data-header-group="${key}">${label}</button>`).join('');
  $$(root,'[data-field]').forEach(b=>{b.dataset.group=Object.keys(groups).find(k=>groups[k].includes(b.dataset.field))??'format';});
  $(root,'#byte-inspector-root').innerHTML=`<div class="bit-inspector-heading"><h3>Một byte, hai trường khác nhau.</h3><p>Chọn Version hoặc IHL để nhìn ranh giới 4 bit. Trong Flags/Offset, hai trường cùng chiếm một từ 16 bit.</p></div><div class="bit-controls"><label for="inspector-sample">Header minh họa<select id="inspector-sample"><option value="original">Datagram 4.000 B</option><option value="fragment">Ví dụ F2: MF=1, Offset=185</option></select></label><label for="byte-format">Cách đọc byte<select id="byte-format"><option value="hex">Hexadecimal</option><option value="binary">Binary</option><option value="decimal">Decimal</option></select></label><label for="ihl-range">IHL <output id="ihl-number">5</output><input id="ihl-range" type="range" min="5" max="15" value="5"></label></div><div id="ihl-summary" class="bit-summary"></div><div class="bit-part-buttons" id="bit-parts"><button class="button button-quiet" data-bit-part="dscp">DSCP · 6 bit</button><button class="button button-quiet" data-bit-part="ecn">ECN · 2 bit</button></div><div id="bit-inspector" class="bit-inspector" aria-live="polite"></div><h4 class="byte-heading">Header trên đường truyền <span id="inspector-checksum"></span></h4><div id="header-bytes" class="header-bytes" aria-label="Các byte header IPv4"></div><p class="byte-formula" id="inspector-formula"></p><p class="subtle-note">Đây là bản header thí nghiệm riêng. Đổi IHL cập nhật cả độ dài, phần Options/Padding và checksum ở đây; các lab hành trình vẫn dùng header 20 B cố định. Các byte options 0 biểu diễn End of Option List và padding.</p>`;
  function header(){
    const fragment=$(root,'#inspector-sample').value==='fragment';
    return makeHeader({ihl:fragment?5:Number($(root,'#ihl-range').value),total:fragment?1500:4000,ttl:fragment?2:4,flagsOffset:fragment?(1<<13)|185:0});
  }
  function render(){
    const bytes=header(),h=inspectHeader(bytes),radix=$(root,'#byte-format').value;
    const number=n=>radix==='hex'?'0x'+hex(n):radix==='binary'?n.toString(2).padStart(8,'0'):String(n);
    const data={...headerFields[field]};
    if(field==='ihl')data.value=`${h.ihl} × 4`;
    if(field==='length')data.value=`${format(h.total)} B`;
    if(field==='checksum')data.value=checksumLabel(bytes);
    if(field==='ttl')data.value=String(h.ttl);
    for(const key of ['category','value','title','text','example','size'])$(root,`#field-${key}`).textContent=data[key];
    $(root,'#field-value').style.fontSize=data.value.length>9?'28px':'';
    $$(root,'[data-field]').forEach(b=>{const active=b.dataset.field===field;b.classList.toggle('active',active);b.classList.toggle('in-group',b.dataset.group===group);b.setAttribute('aria-pressed',String(active))});
    pressed(root,'[data-header-group]',group,'headerGroup');
    $(root,'#ihl-number').textContent=h.ihl;$(root,'#ihl-range').disabled=$(root,'#inspector-sample').value==='fragment';
    $(root,'#ihl-summary').textContent=`Header = ${h.ihl} × 4 = ${h.ihl*4} B · Options + Padding = ${h.ihl*4-20} B`;
    $(root,'#inspector-checksum').textContent=`Checksum ${checksumLabel(bytes)} · hợp lệ`;
    $(root,'#inspector-formula').textContent=`Total Length ${format(h.total)} B − header ${h.ihl*4} B = payload ${format(h.total-h.ihl*4)} B.`;
    const byteIndices=field==='options'?Array.from({length:bytes.length-20},(_,i)=>20+i):ranges[field]??[];
    $(root,'#header-bytes').dataset.format=radix;
    $(root,'#header-bytes').innerHTML=[...bytes].map((n,i)=>`<span class="${byteIndices.includes(i)?'byte-selected':''}" title="Byte ${i}"><small>${i}</small>${number(n)}</span>`).join('');
    $(root,'#bit-parts').hidden=field!=='tos';
    pressed(root,'[data-bit-part]',bitPart,'bitPart');
    let segments=[];
    if(field==='version'||field==='ihl')segments=[{name:'Version',bits:bytes[0].toString(2).padStart(8,'0').slice(0,4),selected:field==='version',note:'4'},{name:'IHL',bits:bytes[0].toString(2).padStart(8,'0').slice(4),selected:field==='ihl',note:String(h.ihl)}];
    else if(field==='tos')segments=[{name:'DSCP',bits:bytes[1].toString(2).padStart(8,'0').slice(0,6),selected:bitPart==='dscp',note:String(bytes[1]>>2)},{name:'ECN',bits:bytes[1].toString(2).padStart(8,'0').slice(6),selected:bitPart==='ecn',note:String(bytes[1]&3)}];
    else if(field==='flags'||field==='offset'){
      const bits=((bytes[6]<<8)|bytes[7]).toString(2).padStart(16,'0');
      segments=[{name:'Flags',bits:bits.slice(0,3),selected:field==='flags',note:`R=0 · DF=${h.df} · MF=${h.mf}`},{name:'Fragment Offset',bits:bits.slice(3),selected:field==='offset',note:`${h.offset} × 8 = ${h.offset*8} B`}];
    } else segments=byteIndices.map(i=>({name:`Byte ${i}`,bits:bytes[i].toString(2).padStart(8,'0'),selected:true,note:number(bytes[i])}));
    $(root,'#bit-inspector').innerHTML=segments.length?`<div class="bit-stream">${segments.map(s=>`<div class="bit-segment ${s.selected?'selected':''}"><span>${s.name}</span><div>${[...s.bits].map(bit=>`<b class="bit ${s.selected?'bit-selected':''}">${bit}</b>`).join('')}</div><strong>${s.note}</strong></div>`).join('')}</div>`:`<p>${field==='options'?'IHL=5: header không có Options/Padding. Tăng IHL để xem phần này.':'Payload nằm sau header; IPv4 Header Checksum không bao phủ vùng dữ liệu này.'}</p>`;
  }
  $$(root,'[data-field]').forEach(b=>b.addEventListener('click',()=>{field=b.dataset.field;group=b.dataset.group;render()}));
  $$(root,'[data-header-group]').forEach(b=>b.addEventListener('click',()=>{group=b.dataset.headerGroup;field=groups[group][1];render()}));
  $$(root,'[data-bit-part]').forEach(b=>b.addEventListener('click',()=>{bitPart=b.dataset.bitPart;render()}));
  for(const id of ['byte-format','inspector-sample'])$(root,'#'+id).addEventListener('change',render);
  $(root,'#ihl-range').addEventListener('input',render);
  function reset(){field='ttl';group='journey';bitPart='dscp';$(root,'#inspector-sample').value='original';$(root,'#byte-format').value='hex';$(root,'#ihl-range').value=5;render();}
  reset();return {reset};
}

function initChecksum(root){
  root.innerHTML=`<div class="segmented" aria-label="Thí nghiệm checksum"><button data-checksum="valid" class="active">Header gốc</button><button data-checksum="ttl">Giảm TTL, cập nhật</button><button data-checksum="header">Lật 1 bit header</button><button data-checksum="payload">Lật 1 bit payload</button></div><div class="checksum-pair"><section class="checksum-snapshot" aria-labelledby="checksum-before-title"><h3 id="checksum-before-title">Trước</h3><dl><div><dt>TTL</dt><dd>4</dd></div><div><dt>Checksum</dt><dd>${checksumLabel(sampleHeader())}</dd></div><div><dt>Byte 0 payload</dt><dd>0x48</dd></div></dl><div class="comparison-bytes" id="checksum-before"></div></section><section class="checksum-snapshot" aria-labelledby="checksum-after-title"><h3 id="checksum-after-title">Sau</h3><dl><div><dt>TTL</dt><dd id="checksum-ttl"></dd></div><div><dt>Checksum</dt><dd id="checksum-value"></dd></div><div><dt>Byte 0 payload</dt><dd id="checksum-payload"></dd></div></dl><div class="comparison-bytes" id="checksum-after"></div></section></div><div class="checksum-verdict"><span>IPv4 Header Checksum</span><strong id="checksum-result"></strong></div><p id="checksum-explanation" class="experiment-result" aria-live="polite"></p><details><summary>Xem chi tiết phép cộng bù một</summary><p>Ghép mỗi cặp byte thành từ 16 bit. Cộng các từ, gập phần carry về 16 bit thấp rồi đảo bit. Khi tạo checksum, trường checksum được đặt 0. Khi kiểm tra, tính cả checksum đang mang: bù của tổng hợp lệ bằng 0x0000.</p><p>Ví dụ tổng 0x1FFFF: 0xFFFF + 1 = 0x10000, gập tiếp thành 0x0001; đảo bit được 0xFFFE. Router có thể cập nhật tăng dần thay vì tính lại toàn header.</p><p id="checksum-numeric"></p></details>`;
  function render(mode='valid'){
    const before=sampleHeader(),after=sampleHeader(mode==='ttl'?3:4);
    if(mode==='header')after[8]^=1;
    const changed=[...after].map((b,i)=>b!==before[i]);
    for(const [id,bytes] of [['checksum-before',before],['checksum-after',after]])$(root,'#'+id).innerHTML=[...bytes].map((b,i)=>`<span class="${changed[i]?'changed':''}" title="Byte ${i}"><small>${i}</small>${hex(b)}</span>`).join('');
    $(root,'#checksum-ttl').textContent=after[8];$(root,'#checksum-value').textContent=checksumLabel(after);$(root,'#checksum-payload').textContent=mode==='payload'?'0x49':'0x48';$(root,'#checksum-payload').classList.toggle('changed',mode==='payload');
    const valid=internetChecksum(after)===0;
    $(root,'#checksum-result').textContent=valid?'Hợp lệ':'Không hợp lệ';$(root,'#checksum-result').classList.toggle('invalid',!valid);
    $(root,'#checksum-explanation').textContent=mode==='ttl'?'TTL 4 → 3. TTL và trường checksum được cập nhật; các ô tô sáng là những byte thực sự đổi. Header sau cập nhật vẫn hợp lệ.':mode==='header'?'Lật một bit TTL: 4 → 5, giữ checksum cũ. Phép kiểm tra phát hiện header không còn phù hợp.':mode==='payload'?'Chỉ payload đổi 0x48 → 0x49; toàn bộ header giữ nguyên nên IPv4 Header Checksum vẫn hợp lệ. Không suy ra checksum TCP/UDP cũng hợp lệ.':'Header và payload chưa đổi. Các số byte 0–19 cho phép đối chiếu cùng một header trước và sau.';
    $(root,'#checksum-numeric').textContent=`Bù của tổng khi kiểm tra header sau: 0x${internetChecksum(after).toString(16).padStart(4,'0').toUpperCase()}.`;
    pressed(root,'[data-checksum]',mode,'checksum');
  }
  $$(root,'[data-checksum]').forEach(b=>b.addEventListener('click',()=>render(b.dataset.checksum)));
  render();return {reset:()=>render()};
}

function initFragments(root){
  root.innerHTML=`<div class="fragment-controls"><label for="datagram-size"><span>Datagram <output id="datagram-output" for="datagram-size">4.000 byte</output></span><input id="datagram-size" type="range" min="200" max="8000" step="100" value="4000"></label><label for="mtu-select">MTU đầu ra<select id="mtu-select"><option value="576">576 byte</option><option value="1280">1.280 byte</option><option value="1500" selected>1.500 byte</option><option value="9000">9.000 byte</option></select></label></div><label class="switch-row"><input id="df-toggle" type="checkbox"><span class="switch" aria-hidden="true"></span><span>Bật DF <small>Don't Fragment</small></span></label><div class="payload-map-caption"><span id="original-payload">Payload 3.980 B</span><span>Header gốc 20 B · biểu diễn riêng</span></div><div id="payload-map" class="payload-map"></div><div class="fragment-divider"><span>MTU <b id="mtu-label">1.500</b> B</span>${icon('chevron-down')}</div><div id="fragments-visual" class="fragments-visual" aria-live="polite"></div><p class="fragment-equation" id="fragment-equation"></p><div class="fragment-accounting" id="fragment-accounting"></div><p class="subtle-note">Thanh payload gốc và các fragment dùng tỷ lệ byte thực. Phần header trong thanh IP cũng theo tỷ lệ; nhãn ở ngoài để không phải phóng đại mảnh nhỏ. Header cố định 20 B, không options hoặc chia lại mảnh.</p><details class="fragment-header-details"><summary>Header riêng của từng fragment</summary><p>Cùng Source 192.0.2.10, Destination 203.0.113.8, Protocol 6 và ID 0x4A21. TTL giả sử đã giảm xuống 2 như ở R2 trong hành trình tổng hợp.</p><div id="fragment-headers" class="table-scroll"></div></details><div class="reassembly"><div class="reassembly-heading"><h3>Nhận từng mảnh, lấp từng khoảng byte.</h3><p>Thử nhận F3 trước. MF=0 báo điểm cuối; vị trí trống vẫn cần được lấp trước khi giao payload.</p></div><div class="reassembly-controls">${control('Mẫu F3 → F1 → F2','assembly-preset')}${control('Mất F2','assembly-missing')}${control('Giả lập hết hạn chờ','assembly-timeout')}${control('Xóa buffer','assembly-reset')}</div><div id="assembly-receive" class="assembly-receive"></div><div class="assembly-step-controls">${control('Nhận mảnh kế trong mẫu','assembly-next')}<span id="assembly-arrivals"></span></div><div id="assembly-track" class="assembly-track"></div><p id="assembly-result" class="experiment-result" aria-live="polite"></p><p class="subtle-note">Đích liên hệ các mảnh bằng Source, Destination, Protocol và Identification. Ở đây các mảnh thuộc cùng một datagram, không chồng lấn. Tổng payload gốc được hiển thị để người học đối chiếu; đích biết điểm cuối khi nhận MF=0.</p></div>`;
  let fragments=[],arrivals=[],queue=[],expired=false,missing=false,blocked=false;
  function resetAssembly(){arrivals=[];queue=[];expired=false;missing=false;renderAssembly();}
  function renderAssembly(){
    const total=Number($(root,'#datagram-size').value)-20,progress=assemblyProgress(fragments,arrivals),multiple=fragments.length>1;
    $(root,'#assembly-preset').textContent=fragments.length===3?'Mẫu F3 → F1 → F2':'Mẫu: mảnh cuối tới trước';
    const nextIndex=queue[0];$(root,'#assembly-next').disabled=expired||blocked||nextIndex===undefined;
    for(const id of ['assembly-preset','assembly-missing','assembly-timeout'])$(root,'#'+id).disabled=!multiple||blocked||expired;
    $(root,'#assembly-receive').innerHTML=fragments.map((f,i)=>`<button class="button button-quiet" data-receive-fragment="${i}" ${expired||!multiple||missing&&i===1?'disabled':''}>${arrivals.includes(i)?'Nhận lại':'Nhận'} F${i+1}</button>`).join('');
    $(root,'#assembly-arrivals').textContent=arrivals.length?'Thứ tự đến: '+arrivals.map(i=>'F'+(i+1)).join(' → '):'Chưa nhận fragment';
    $(root,'#assembly-track').innerHTML=fragments.map((f,i)=>`<div class="assembly-piece ${progress.indices.includes(i)?'received':'hole'} ${expired?'expired':''} ${f.data/total<.07?'is-small':''}" style="flex:${f.data}" title="F${i+1}: byte ${f.offset*8} đến ${f.offset*8+f.data-1}"><strong>F${i+1}</strong><span>${f.offset*8}…${f.offset*8+f.data-1}</span></div>`).join('');
    $(root,'#assembly-result').textContent=blocked?'Không tạo mảnh vì DF=1 và gói vượt MTU. Không có dữ liệu để ghép.':!multiple?'Datagram vừa MTU. Không cần quá trình chờ ghép nhiều fragment.':expired?'Hết thời hạn chờ (sự kiện mô phỏng): buffer đã hủy, không giao payload thiếu lên trên. IP không tự yêu cầu truyền lại.':progress.complete?`Đã nhận ${format(progress.bytes)} / ${format(total)} B: đủ dữ liệu, có thể ghép và giao payload lên trên.`:`Đã nhận ${format(progress.bytes)} / ${format(total)} B. ${progress.end!==null?'Mảnh MF=0 đã tới nhưng vẫn còn khoảng byte trống.':'Chưa có đủ dữ liệu để giao lên trên.'}${arrivals.length>progress.indices.length?' Nhận trùng mảnh không tăng số byte đã có.':''}`;
    root.dataset.assemblyComplete=String(progress.complete&&!expired&&multiple);
  }
  function receive(index){if(expired||blocked||missing&&index===1)return;arrivals.push(index);renderAssembly();}
  root.addEventListener('click',e=>{const button=e.target.closest('[data-receive-fragment]');if(button&&!button.disabled){const index=Number(button.dataset.receiveFragment);receive(index);$(root,`[data-receive-fragment="${index}"]`)?.focus({preventScroll:true})}});
  function preset(lose){arrivals=[];expired=false;missing=lose;queue=[fragments.length-1,0,...Array.from({length:Math.max(0,fragments.length-2)},(_,i)=>i+1)].filter((i,index,list)=>list.indexOf(i)===index&&(!lose||i!==1));renderAssembly();}
  $(root,'#assembly-preset').addEventListener('click',()=>preset(false));$(root,'#assembly-missing').addEventListener('click',()=>preset(true));
  $(root,'#assembly-next').addEventListener('click',()=>receive(queue.shift()));$(root,'#assembly-reset').addEventListener('click',resetAssembly);
  $(root,'#assembly-timeout').addEventListener('click',()=>{expired=true;arrivals=[];queue=[];renderAssembly()});
  function render(){
    const total=Number($(root,'#datagram-size').value),mtu=Number($(root,'#mtu-select').value),df=$(root,'#df-toggle').checked;
    const result=fragmentDatagram(total,mtu,df);fragments=result.fragments;blocked=result.blocked;
    $(root,'#datagram-output').textContent=`${format(total)} byte`;$(root,'#original-payload').textContent=`Payload gốc ${format(total-20)} B`;$(root,'#mtu-label').textContent=format(mtu);
    $(root,'#payload-map').innerHTML=fragments.map((f,i)=>`<div class="fragment-color-${i%3}" style="flex:${f.data}" title="F${i+1}: ${f.offset*8}…${f.offset*8+f.data-1}"><b>F${i+1}</b></div>`).join('');
    $(root,'#fragments-visual').innerHTML=blocked?'<div class="fragment-blocked"><strong>DF=1: không được phân mảnh.</strong><p>Router loại bỏ datagram. Trong tình huống unicast đủ điều kiện, minh họa phản hồi ICMP Fragmentation Needed (Type 3 / Code 4), kèm next-hop MTU về nguồn. Đây không phải cơ chế tự truyền lại.</p></div>':fragments.map((f,i)=>`<div class="fragment-row"><span class="fragment-index">F${i+1}</span><div class="fragment-track"><div class="fragment-bar fragment-color-${i%3}" style="width:${f.total/Math.min(mtu,total)*100}%"><i style="width:${20/f.total*100}%" title="IP header 20 B"></i></div><small class="fragment-range">Byte ${f.offset*8}…${f.offset*8+f.data-1} · ${format(f.data)} B payload</small></div><span class="fragment-meta">Offset ${f.offset}<br>MF ${f.mf} / Total ${f.total} B</span></div>`).join('');
    const transmitted=fragments.reduce((n,f)=>n+f.total,0);
    $(root,'#fragment-accounting').innerHTML=blocked?'Không fragment nào được gửi qua liên kết.':`<span>Payload giữ nguyên<strong>${format(total-20)} B</strong></span><span>Tổng byte IP<strong>${format(transmitted)} B</strong></span><span>Header tăng thêm<strong>${format(transmitted-total)} B</strong></span>`;
    $(root,'#fragment-equation').textContent=blocked?`${total} B > MTU ${mtu} B, DF=1.`:fragments.length===1?`${total} B ≤ MTU ${mtu} B. Không cần phân mảnh; Offset=0, MF=0.`:`Payload tối đa mỗi mảnh trước mảnh cuối = ⌊(${mtu} − 20) / 8⌋ × 8 = ${Math.floor((mtu-20)/8)*8} B.`;
    $(root,'#fragment-headers').innerHTML=blocked?'Không có fragment.':`<table class="technical-table"><thead><tr><th>Mảnh</th><th>Header</th><th>Payload</th><th>Total</th><th>MF</th><th>Offset</th><th>Checksum</th></tr></thead><tbody>${fragments.map((f,i)=>`<tr><th>F${i+1}</th><td>20 B</td><td>${f.data} B</td><td>${f.total} B</td><td>${f.mf}</td><td>${f.offset}</td><td>${checksumLabel(sampleHeader(2,f.total,(Number(df)<<14)|(f.mf<<13)|f.offset))}</td></tr>`).join('')}</tbody></table>`;
    resetAssembly();
  }
  $(root,'#datagram-size').addEventListener('input',render);$(root,'#mtu-select').addEventListener('change',render);$(root,'#df-toggle').addEventListener('change',render);
  const reset=()=>{$(root,'#datagram-size').value=4000;$(root,'#mtu-select').value=1500;$(root,'#df-toggle').checked=false;render()};
  reset();return {reset};
}
