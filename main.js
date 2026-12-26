const $ = s => document.querySelector(s);
const photos = [
  [33,'Poolside loungers'],[32,'Garden entrance'],[26,'Shaded veranda'],
  [34,'Along the terrace'],[29,'The lawn'],[30,'Outdoor pool'],
  [31,'Villa exterior'],[28,'Across the courtyard'],[27,'Garden trees'],[25,'Bathroom']
];
const src = i => 'assets/10009576' + photos[i][0] + '.jpg';
const number = i => String(i+1).padStart(2,'0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Makassar',hour:'2-digit',minute:'2-digit'});
function tick(){ $('time').textContent = clock.format(new Date()); }
tick();
setInterval(tick,15000);
function menu(open){
  $('#links').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
  $('#menu').textContent = open ? 'Close' : 'Menu';
}
$('#menu').onclick = () => menu(!$('#links').classList.contains('open'));
$('#links').onclick = () => menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape') menu(false)});

const dialog = $('dialog');
let active;
function full(){
  const i = active.index();
  dialog.querySelector('img').src = src(i);
  dialog.querySelector('img').alt = photos[i][1];
  dialog.querySelector('span').textContent = photos[i][1];
  if(!dialog.open) dialog.showModal();
}
function arrows(root,move){
  root.querySelector('.prev').onclick = () => move(-1);
  root.querySelector('.next').onclick = () => move(1);
  root.onkeydown = e => {
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      move(e.key==='ArrowLeft' ? -1 : 1);
    }
  };
}
arrows(dialog,d=>{active.move(d);full()});
$('.close').onclick = () => dialog.close();

function viewer(hero){
  const root = $(hero ? '.hero' : '#gallery');
  const stage = document.createElement('div');
  stage.className = 'stage';
  stage.tabIndex = 0;
  stage.setAttribute('role','button');
  stage.setAttribute('aria-label','Enlarge photo. Use arrow keys to browse.');
  (hero ? root : $('#rail')).append(stage);
  const image = new Image();
  stage.append(image);
  const n = hero ? 4 : photos.length;
  let target = hero ? 0 : 2, pointer, render;
  const wrap = v => (v%n+n)%n;
  const index = () => wrap(target);
  function move(d){
    target += d;
    const i = index();
    image.src = src(i);
    image.alt = photos[i][1];
    $(hero ? '#count' : '.caption span').textContent = hero ?
      number(i)+' / 04' : number(i)+' / 10 — '+photos[i][1];
    render?.(target);
  }
  const open = () => {active={index,move};full()};
  arrows(root,move);
  stage.onkeydown = e => {
    if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}
  };
  stage.onpointerdown = e => {
    if(!e.isPrimary || e.button!==0) return;
    pointer = {x:e.clientX,id:e.pointerId};
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = e => {
    if(pointer?.id!==e.pointerId) return;
    const delta = (pointer.x-e.clientX)/stage.clientWidth;
    render?.(target+Math.max(-1,Math.min(1,delta*1.35)));
  };
  stage.onpointercancel = () => {pointer=null;move(0)};
  stage.onpointerup = e => {
    if(pointer?.id!==e.pointerId) return;
    const dx = pointer.x-e.clientX;
    pointer = null;
    if(Math.abs(dx)>28) move(Math.sign(dx));
    else {
      move(0);
      if(Math.abs(dx)<7){
        const u=(e.clientX-stage.getBoundingClientRect().left)/stage.clientWidth;
        if(!hero && (u<.12 || u>.88)) move(u<.12?-1:1);
        else open();
      }
    }
  };
  move(0);
  if(reduce.matches) return;
  const observer = new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting) return;
    observer.disconnect();
    import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')
      .then(T=>{
        render = carousel(T,stage,image,hero,target,wrap);
        render(target);
      }).catch(()=>{image.hidden=false});
  },{rootMargin:'250px'});
  observer.observe(stage);
}
viewer(true);
viewer(false);

// A sliding row of textured planes. Only render while dragging, settling or resizing.
function carousel(T,stage,image,hero,start,wrap){
  const gpu = new T.WebGLRenderer({antialias:true});
  gpu.setPixelRatio(Math.min(devicePixelRatio,1.6));
  gpu.setClearColor(hero ? 0x242320 : 0xeeece6);
  const canvas = gpu.domElement;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45,1,.1,100);
  camera.position.z = 1/Math.tan(Math.PI/8);
  const geometry = new T.PlaneGeometry(1,1);
  const planes = [-1,0,1].map(()=>{
    const plane = new T.Mesh(geometry,new T.MeshBasicMaterial());
    scene.add(plane);
    return plane;
  });
  const textures = new Map();
  const loader = new T.TextureLoader();
  let position=start, goal=start, frame=0, width, height;
  function schedule(){if(!frame) frame=requestAnimationFrame(draw)}
  function load(i){
    if(!textures.has(i)){
      const texture=loader.load(src(i),schedule);
      texture.colorSpace=T.SRGBColorSpace;
      textures.set(i,texture);
    }
    return textures.get(i);
  }
  function resize(){
    width=stage.clientWidth;
    height=stage.clientHeight;
    if(!width||!height) return;
    camera.aspect=width/height;
    camera.updateProjectionMatrix();
    gpu.setSize(width,height,false);
    schedule();
  }
  function draw(){
    frame=0;
    if(!width||!height||gpu.getContext().isContextLost()) return;
    position+=(goal-position)*.19;
    if(Math.abs(goal-position)<.001) position=goal;
    else schedule();
    const center=Math.round(position);
    const w=2*camera.aspect*(hero?1:.76);
    planes.forEach((plane,k)=>{
      const slot=center+k-1, d=slot-position;
      const texture=load(wrap(slot));
      plane.visible=!!texture.image;
      if(!plane.visible) return;
      const ratio=texture.image.width/texture.image.height/(w/2);
      texture.repeat.set(Math.min(1,1/ratio),Math.min(1,ratio));
      texture.offset.set((1-texture.repeat.x)/2,(1-texture.repeat.y)/2);
      plane.material.map=texture;
      plane.scale.set(w,2,1);
      const depth=Math.min(1,Math.abs(d));
      plane.rotation.y=-Math.sign(d)*depth*(hero ? .12 : .36)/Math.max(1,camera.aspect);
      plane.position.set(d*w*(hero ? 1.08 : 1.16),0,-depth*(hero ? .19 : .46));
    });
    canvas.hidden=!planes[1].visible;
    image.hidden=!canvas.hidden;
    gpu.render(scene,camera);
  }
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;image.hidden=false});
  canvas.addEventListener('webglcontextrestored',resize);
  canvas.hidden=true;
  stage.append(canvas);
  new ResizeObserver(resize).observe(stage);
  resize();
  return value=>{goal=value;schedule()};
}
