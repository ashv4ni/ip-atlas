import {initLabs} from './labs.js';
import {fragmentDatagram, sampleHeader, checksumLabel, inspectHeader, assemblyProgress, buildJourney, hex} from './ip-core.js';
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

const labRegistry=initLabs();
$('#references-list').innerHTML=references.map(r=>`<article id="ref-${r.id}"><h3><a href="${r.url}" target="_blank" rel="noopener">${r.title}</a></h3><p>${r.detail}</p></article>`).join('');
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

// One shared lab node is moved into an overlay, then restored to the article.
const slides=reportSlides;
let slideIndex=0,slideReveal=0,activeLab=null;
const maxReveal=()=>slides[slideIndex].points.length;
const routeGraphic=(active=-1)=>`<div class="slide-route">${['A','R1','R2','R3','B'].map((name,i)=>`<div class="${i===active?'snapshot-active':''}"><span>${name}</span><b>${i===0?'Nguồn':i===4?'Đích':'Router'}</b></div>`).join('')}</div>`;
function slideGraphic(kind,step){
  const fragments=fragmentDatagram(4000,1500).fragments;
  if(kind==='why')return `<div class="slide-why">${[['Máy tính','Wi-Fi'],['Router','mạng nhà'],['Mạng ISP','đường truyền'],['Internet','nhiều mạng'],['Máy chủ','mạng đích']].map(([name,note])=>`<div><b>${name}</b><span>${note}</span></div>`).join('')}</div><p class="diagram-caption">Các mạng khác nhau cùng xử lý định dạng IP.</p>`;
  if(kind==='terms')return `<dl class="slide-terms"><div><dt>IP Protocol</dt><dd>Bộ quy tắc</dd></div><div><dt>IP Address</dt><dd>Thông tin địa chỉ</dd></div><div><dt>IP Datagram</dt><dd>Header + payload</dd></div></dl>`;
  if(kind==='layers')return `<div class="slide-layers"><div>Ứng dụng <small>Dữ liệu có ý nghĩa gì?</small></div><div>TCP / UDP <small>Giao cho điểm cuối nào?</small></div><div class="emphasis">IPv4 <small>Đi về phía IP đích ra sao?</small></div><div>Ethernet / Wi-Fi <small>Đi qua liên kết này thế nào?</small></div></div>`;
  if(kind==='packet')return `<div class="slide-packet"><div><b>IP header</b><span>20 B</span></div><div><b>Payload</b><span>3.980 B</span></div></div><p class="diagram-caption mono">20 + 3980 = 4000 B</p><p class="diagram-caption">Quan hệ bao chứa, không vẽ theo tỷ lệ byte.</p>`;
  if(kind==='forwarding')return `<div class="slide-forward"><span>Destination IP</span><strong>203.0.113.8</strong><table class="technical-table"><thead><tr><th>Prefix ở R1</th><th>Next hop</th></tr></thead><tbody><tr class="${step?'route-selected':''}"><td>203.0.113.0/24</td><td>R2</td></tr><tr><td>198.51.100.0/24</td><td>R3</td></tr></tbody></table><p class="diagram-caption">${step?'Chọn R2; đích cuối vẫn là 203.0.113.8.':'Dòng nào khớp địa chỉ đích?'}</p></div>`;
  if(kind==='ttl')return `<div class="slide-loop"><div><b>R1</b><span>TTL 3</span></div><div><b>R2</b><span>TTL 2</span></div><div><b>R3</b><span>TTL 1</span></div></div><div class="loop-return">R3 chuyển ngược về R1</div><p class="diagram-caption">${step>=2?'R1 nhận TTL 1: loại bỏ, không chuyển tiếp packet TTL 0.':'Nếu bảng chuyển tiếp tạo vòng lặp thì sao?'}</p>`;
  if(kind==='delivery')return `<div class="slide-delivery"><span>A gửi</span><div class="packet-trio">${[1,2,3,4,5].map(n=>`<b>${n}</b>`).join('')}</div><span>B có thể nhận</span><div class="packet-trio">${step?[1,3,2,5].map(n=>`<b>${n}</b>`).join(''):'<span>?</span>'}</div></div><p class="diagram-caption">${step?'4 bị mất; 3 tới trước 2. IP không tự khôi phục.':'Mỗi ô là một datagram độc lập.'}</p>`;
  if(kind==='header')return `<div class="mini-header">${[['Version',4,'format'],['IHL',4,'format'],['DSCP / ECN',8,'processing'],['Total Length',16,'format'],['Identification',16,'fragment'],['Flags',3,'fragment'],['Offset',13,'fragment'],['TTL',8,'journey'],['Protocol',8,'processing'],['Checksum',16,'journey'],['Source Address',32,'address'],['Destination Address',32,'address']].map(([name,bits,group])=>`<div data-group="${group}" style="grid-column:span ${bits}">${name}</div>`).join('')}</div><p class="diagram-caption">Mỗi hàng 32 bit; vị trí trường giữ đúng định dạng IPv4.</p>`;
  if(kind==='bits')return `<div class="slide-byte"><strong>0x45</strong><div class="slide-nibbles"><div class="${step>=1?'selected':''}"><b>0 1 0 0</b><span>Version = 4</span></div><div class="${step>=2?'selected':''}"><b>0 1 0 1</b><span>IHL = 5</span></div></div><p class="diagram-caption">${step>=2?'Header Length = 5 × 4 = 20 byte':'Một byte gồm hai nhóm 4 bit.'}</p></div>`;
  if(kind==='checksum')return `<div class="checksum-compare"><div><span>Trước · TTL 4</span><strong>${checksumLabel(sampleHeader(4))}</strong></div><div><span>${step?'Sau · TTL 3':'Router cần chuyển tiếp'}</span><strong>${step?checksumLabel(sampleHeader(3)):'?'}</strong></div></div><p class="diagram-caption">${step?'TTL đổi; checksum cập nhật và vẫn hợp lệ.':'Header checksum sẽ thay đổi thế nào?'}</p>`;
  if(kind==='mtu')return `<div class="mtu-diagram"><div><b>Datagram</b><span>4.000 B</span></div><div><b>MTU đầu ra</b><span>1.500 B</span></div></div><p class="diagram-caption">${step>=2?'DF=0: có thể chia. DF=1: phải loại bỏ.':'Gói này có đi nguyên vẹn được không?'}</p>`;
  if(kind==='fragments'){
    if(step<2)return `<div class="slide-packet"><div><b>Header</b><span>20 B</span></div><div><b>Payload</b><span>3.980 B</span></div></div><p class="diagram-caption">${step?'MTU 1.500 B: mỗi mảnh cần chừa chỗ cho header.':'Datagram 4.000 B trước khi gặp liên kết nhỏ.'}</p>`;
    if(step===2)return `<div class="slide-fragment-bars">${fragments.map((f,i)=>`<div><b>F${i+1}</b><span class="fragment-color-${i}" style="width:${f.data/1480*100}%">${f.data} B payload</span></div>`).join('')}</div><p class="diagram-caption">Mỗi phần có thêm IP header 20 B.</p>`;
    return `<table class="slide-table"><thead><tr><th>Mảnh</th><th>Payload B</th><th>Total B</th><th>Offset</th><th>MF</th></tr></thead><tbody>${fragments.map((f,i)=>`<tr><th>F${i+1}</th><td>${f.data}</td><td>${f.total}</td><td>${f.offset}</td><td>${f.mf}</td></tr>`).join('')}</tbody></table><p class="diagram-caption">3 header thay 1 header: tăng thêm 40 B.</p>`;
  }
  if(kind==='reassembly'){
    const received=[2,0,1].slice(0,step),progress=assemblyProgress(fragments,received);
    return `<div class="slide-assembly">${fragments.map((f,i)=>`<div class="${received.includes(i)?'received':'hole'}" style="flex:${f.data}"><b>F${i+1}</b><small>${f.offset*8}…${f.offset*8+f.data-1}</small></div>`).join('')}</div><p class="buffer-total">${format(progress.bytes)} / 3.980 B</p><p class="diagram-caption">${progress.complete?'Đủ mọi khoảng byte: có thể giao payload.':step?'MF=0 không lấp được các khoảng byte còn thiếu.':'Thử cho F3 đến trước.'}</p>`;
  }
  if(kind==='full'){
    const state=buildJourney()[[1,2,3,4,8][step]],headers=state.headers.map(inspectHeader);
    return `${routeGraphic(state.node)}<div class="slide-snapshot"><strong>${state.title}</strong><span>${headers.length>1?'3 fragment':'1 datagram'} · TTL ${headers[0].ttl}</span></div><p class="diagram-caption">Mở thí nghiệm để điều khiển đầy đủ từng lần xử lý.</p>`;
  }
  return `<div class="summary-diagram"><div><b>Máy nguồn</b><span>Tạo header + payload</span></div><div><b>Router</b><span>Kiểm tra, tra đường, giảm TTL; chia khi được phép</span></div><div><b>Máy đích</b><span>Ghép đủ, giao lên trên</span></div></div>`;
}
function renderSlide(){
  const s=slides[slideIndex];slideReveal=Math.min(slideReveal,s.points.length);
  $('#slide-content').innerHTML=`<div class="slide-topic">${s.topic}</div><h2 id="slide-title">${s.title}</h2><div class="slide-body"><div class="slide-argument"><p>${s.claim}</p><ul>${s.points.map((point,i)=>`<li class="reveal-point" aria-hidden="${i>=slideReveal}" style="visibility:${i<slideReveal?'visible':'hidden'}">${point}</li>`).join('')}</ul></div><div class="slide-graphic">${slideGraphic(s.kind,slideReveal)}</div></div><div class="slide-sources">${s.refs.map(id=>{const r=references.find(r=>r.id===id);return `<a href="${r.url}" target="_blank" rel="noopener">${r.title}</a>`}).join('')}</div>`;
  $('#speaker-notes').innerHTML=`<h3>Ghi chú thuyết trình</h3>${s.notes.split('\n').map(p=>`<p>${p}</p>`).join('')}`;
  $('#slide-counter').textContent=`${slideIndex+1} / ${slides.length}`;$('#slide-step').textContent=`Bước ${slideReveal+1}/${s.points.length+1}`;
  $('#slide-prev').disabled=slideIndex===0&&slideReveal===0;$('#slide-next').disabled=slideIndex===slides.length-1&&slideReveal===maxReveal();
  $('#slide-prev').setAttribute('aria-label','Bước trước');$('#slide-next').setAttribute('aria-label','Bước tiếp theo');
  $('#slide-reveal-all').disabled=slideReveal===maxReveal();
  $('#slide-dots').innerHTML=slides.map((s,i)=>`<button class="${i===slideIndex?'active':''}" aria-label="Slide ${i+1}: ${s.topic}" ${i===slideIndex?'aria-current="step"':''} data-slide="${i}"></button>`).join('');
  $$('[data-slide]').forEach(b=>b.addEventListener('click',()=>{slideIndex=Number(b.dataset.slide);slideReveal=0;renderSlide()}));
  // Replacing a focused dot or disabling a button must not send keyboard focus
  // outside the modal, otherwise the next arrow/PageDown is lost to the page.
  if($('#slides-dialog').open&&(!$('#slides-dialog').contains(document.activeElement)||document.activeElement.disabled)){
    $('#slide-content').tabIndex=-1;$('#slide-content').focus({preventScroll:true});
  }
}
function changeSlide(delta){slideIndex=Math.min(slides.length-1,Math.max(0,slideIndex+delta));slideReveal=0;renderSlide();}
function nextSlideStep(){if(slideReveal<maxReveal())slideReveal++;else if(slideIndex<slides.length-1){slideIndex++;slideReveal=0;}renderSlide();}
function previousSlideStep(){if(slideReveal>0)slideReveal--;else if(slideIndex>0){slideIndex--;slideReveal=maxReveal();}renderSlide();}
function toggleNotes(){const panel=$('#speaker-notes');panel.hidden=!panel.hidden;$('#notes-toggle').setAttribute('aria-expanded',String(!panel.hidden));}
$('#notes-toggle').addEventListener('click',toggleNotes);
$('#slide-reveal-all').addEventListener('click',()=>{slideReveal=maxReveal();renderSlide()});
$('#slide-lab').addEventListener('click',()=>{
  const lab=labRegistry.labs[slides[slideIndex].lab];
  labRegistry.pauseAll();const marker=document.createComment('Lab returns here after presentation');lab.root.before(marker);activeLab={lab,marker};
  lab.root.classList.add('visible');$('#lab-dialog-content').append(lab.root);$('#lab-dialog-title').textContent=lab.title;$('#lab-dialog').dataset.activeLab=slides[slideIndex].lab;$('#lab-dialog').showModal();
});
$('#lab-dialog-reset').addEventListener('click',()=>activeLab?.lab.reset());
$('#lab-dialog').addEventListener('cancel',event=>event.stopPropagation());
$('#lab-dialog').addEventListener('close',()=>{if(activeLab){labRegistry.pauseAll();activeLab.marker.replaceWith(activeLab.lab.root);activeLab=null;$('#slide-lab').focus();}});
$$('.slide-open').forEach(b=>b.addEventListener('click',()=>{labRegistry.pauseAll();renderSlide();$('#slides-dialog').showModal()}));
$('#slide-prev').addEventListener('click',previousSlideStep);$('#slide-next').addEventListener('click',nextSlideStep);
$('#slides-dialog').addEventListener('keydown',event=>{
  if(event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
  if(event.key==='ArrowRight'){event.preventDefault();nextSlideStep();}
  else if(event.key==='ArrowLeft'){event.preventDefault();previousSlideStep();}
  else if(event.key==='PageDown'){event.preventDefault();changeSlide(1);}
  else if(event.key==='PageUp'){event.preventDefault();changeSlide(-1);}
  else if(event.key==='Home'){event.preventDefault();slideIndex=slideReveal=0;renderSlide();}
  else if(event.key==='End'){event.preventDefault();slideIndex=slides.length-1;slideReveal=0;renderSlide();}
  else if(event.key.toLowerCase()==='n'){event.preventDefault();toggleNotes();}
});
$('#slides-dialog .brand').addEventListener('click',event=>{event.preventDefault();$('#slides-dialog').close()});
