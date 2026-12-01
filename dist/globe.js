// Natural Earth public-domain land points. Canvas depicts actual network paths,
// not a screenshot: packets advance independently along great-circle arcs.
export async function initGlobe() {
  const canvas = document.querySelector('#globe');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let land = [];
  try {
    const response = await fetch('./assets/land-points.json');
    if (response.ok) land = await response.json();
  } catch { /* Graticule and routes still communicate the network without land. */ }
  let width = 650, height = 550, ratio = 1, radius = 205;
  let angle = -.95, active = true, frame = 0, lastTime = 0;
  const nodeLocations = [[105,20],[15,49],[-70,36],[56,25],[139,36],[151,-25],[8,-5]];
  const vector = ([lon,lat]) => {
    const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
    return [Math.cos(b)*Math.sin(a), -Math.sin(b), Math.cos(b)*Math.cos(a)];
  };
  const landVectors = land.map(vector);
  const nodeVectors = nodeLocations.map(vector);
  const connections = [[0,1],[1,2],[0,3],[0,4],[0,5],[1,6],[3,6],[4,5]];
  function project([x,y,z], altitude = 1) {
    const rx = x*Math.cos(angle)+z*Math.sin(angle);
    const rz = -x*Math.sin(angle)+z*Math.cos(angle);
    const tilt = -.2;
    const ry = y*Math.cos(tilt)-rz*Math.sin(tilt);
    const depth = y*Math.sin(tilt)+rz*Math.cos(tilt);
    return [width*.5+rx*radius*altitude,height*.48+ry*radius*altitude,depth];
  }
  function interpolate(a,b,t) {
    const dot=Math.max(-1,Math.min(1,a.reduce((sum,n,i)=>sum+n*b[i],0)));
    const omega=Math.acos(dot), sin=Math.sin(omega);
    if (sin<.001) return a;
    return a.map((n,i)=>(Math.sin((1-t)*omega)*n+Math.sin(t*omega)*b[i])/sin);
  }
  let colors;
  function setColors(){
    const light=document.documentElement.dataset.theme==='light';
    colors={mint:light?'36,107,70':'162,231,195',dot:light?'52,113,75':'139,180,153',grid:light?'80,120,86':'107,151,122',fill:light?'#e9f0e5':'#131f18',edge:light?'#cbdac6':'#2c4433'};
    if(reduced.matches) draw(0);
  }
  function draw(time) {
    if(!colors)return;
    context.setTransform(ratio,0,0,ratio,0,0);
    context.clearRect(0,0,width,height);
    const cx=width*.5,cy=height*.48;
    const sphere=context.createRadialGradient(cx-radius*.32,cy-radius*.45,0,cx,cy,radius);
    sphere.addColorStop(0,colors.fill);sphere.addColorStop(1,document.documentElement.dataset.theme==='light'?'#f0f4ed':'#101b14');
    context.fillStyle=sphere;context.beginPath();context.arc(cx,cy,radius,0,Math.PI*2);context.fill();
    // The oblique outer orbit connects the global-network nodes visually.
    context.save();context.translate(cx,cy);context.rotate(-.4);context.beginPath();context.ellipse(0,0,radius*1.22,radius*.56,0,0,Math.PI*2);context.strokeStyle=`rgba(${colors.grid},.18)`;context.lineWidth=.75;context.setLineDash([3,6]);context.stroke();context.restore();
    context.setLineDash([]);
    context.strokeStyle=`rgba(${colors.grid},.13)`;context.lineWidth=.65;
    for(let lat=-60;lat<=60;lat+=30){
      let drawing=false;context.beginPath();
      for(let lon=-180;lon<=180;lon+=3){const [x,y,z]=project(vector([lon,lat]));if(z>0){drawing?context.lineTo(x,y):context.moveTo(x,y);drawing=true}else drawing=false;}context.stroke();
    }
    for(let lon=-180;lon<180;lon+=30){
      let drawing=false;context.beginPath();
      for(let lat=-90;lat<=90;lat+=3){const [x,y,z]=project(vector([lon,lat]));if(z>0){drawing?context.lineTo(x,y):context.moveTo(x,y);drawing=true}else drawing=false;}context.stroke();
    }
    for(const v of landVectors){const[x,y,z]=project(v);if(z<.01)continue;context.beginPath();context.arc(x,y,(.65+z*.65)*radius/210,0,Math.PI*2);context.fillStyle=`rgba(${colors.dot},${.18+z*.62})`;context.fill();}
    context.beginPath();context.arc(cx,cy,radius,0,Math.PI*2);context.strokeStyle=colors.edge;context.lineWidth=.8;context.stroke();
    connections.forEach(([a,b],index)=>{
      let drawing=false;context.beginPath();
      for(let j=0;j<=56;j++){const t=j/56,v=interpolate(nodeVectors[a],nodeVectors[b],t);const[x,y,z]=project(v,1+Math.sin(t*Math.PI)*.17);if(z>-.03){drawing?context.lineTo(x,y):context.moveTo(x,y);drawing=true}else drawing=false;}
      context.strokeStyle=`rgba(${colors.mint},${index===0?.65:.28})`;context.lineWidth=index===0?1.3:.85;context.stroke();
      const t=reduced.matches?.38:(time*.000085+index*.173)%1;
      const[x,y,z]=project(interpolate(nodeVectors[a],nodeVectors[b],t),1+Math.sin(t*Math.PI)*.17);
      if(z>0){context.fillStyle=`rgba(${colors.mint},.95)`;context.fillRect(x-2,y-2,4,4);}
    });
    nodeVectors.forEach((v,index)=>{const[x,y,z]=project(v);if(z<0)return;context.strokeStyle=`rgba(${colors.mint},${.25+z*.3})`;context.lineWidth=.8;context.beginPath();context.arc(x,y,6,0,Math.PI*2);context.stroke();context.fillStyle=`rgba(${colors.mint},.95)`;context.beginPath();context.arc(x,y,2.6,0,Math.PI*2);context.fill();if(index===0){context.beginPath();context.arc(x,y,10,0,Math.PI*2);context.stroke();}});
  }
  function animate(time){if(!active||document.hidden)return;const dt=Math.min(time-lastTime,40);lastTime=time;if(!reduced.matches)angle+=dt*.000025;draw(time);if(!reduced.matches)frame=requestAnimationFrame(animate);}
  function restart(){cancelAnimationFrame(frame);lastTime=performance.now();if(active&&!document.hidden){draw(lastTime);if(!reduced.matches)frame=requestAnimationFrame(animate);}}
  function resize(){const rect=canvas.getBoundingClientRect();width=rect.width;height=rect.height;ratio=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);radius=Math.min(width*.36,height*.38);restart();}
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(setColors).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new IntersectionObserver(entries=>{active=entries[0].isIntersecting;restart();},{rootMargin:'100px'}).observe(canvas);
  document.addEventListener('visibilitychange',restart);reduced.addEventListener('change',restart);
  setColors();resize();
}
