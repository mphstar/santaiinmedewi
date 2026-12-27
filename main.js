const $ = (s) => document.querySelector(s);
const indonesian = document.documentElement.lang === "id";
const photos = [
  [33, "Poolside loungers"],
  [32, "Garden entrance"],
  [26, "Shaded veranda"],
  [34, "Along the terrace"],
  [29, "The lawn"],
  [30, "Outdoor pool"],
  [31, "Villa exterior"],
  [28, "Across the courtyard"],
  [27, "Garden trees"],
  [25, "Bathroom"],
];
if (indonesian) {
  const captions = ["Kursi berjemur","Pintu masuk","Teras teduh","Sepanjang teras","Halaman rumput","Kolam renang","Tampak luar vila","Halaman vila","Pepohonan","Kamar mandi"];
  photos.forEach((photo,i)=>photo[1]=captions[i]);
}
const src = (i) => "/assets/10009576" + photos[i][0] + ".jpg";
const number = (i) => String(i + 1).padStart(2, "0");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Makassar",
  hour: "2-digit",
  minute: "2-digit",
});
function tick() {
  $("time").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 15000);
function menu(open) {
  $("#links").classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", open);
  $("#menu").setAttribute("aria-label", indonesian ? (open ? "Tutup menu" : "Buka menu") : (open ? "Close menu" : "Open menu"));
}
$("#menu").onclick = () => menu(!$("#links").classList.contains("open"));
$("#links").onclick = () => menu(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu(false);
});

const dialog = $("dialog");
let active;
function full() {
  const i = active.index();
  dialog.querySelector("img").src = src(i);
  dialog.querySelector("img").alt = photos[i][1];
  dialog.querySelector("span").textContent = photos[i][1];
  if (!dialog.open) dialog.showModal();
}
function arrows(root, move) {
  root.querySelector(".prev").onclick = () => move(-1);
  root.querySelector(".next").onclick = () => move(1);
  root.onkeydown = (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  };
}
arrows(dialog, (d) => {
  active.move(d);
  full();
});
$(".close").onclick = () => dialog.close();

function viewer(hero) {
  const root = $(hero ? ".hero" : "#gallery");
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.tabIndex = 0;
  stage.setAttribute("role", "button");
  stage.setAttribute("aria-label", indonesian ? "Perbesar foto. Gunakan tombol panah untuk menelusuri." : "Enlarge photo. Use arrow keys to browse.");
  (hero ? $("#panorama") : $("#rail")).append(stage);
  const image = hero ? $("#cover") : new Image();
  stage.append(image);
  const n = hero ? 4 : photos.length;
  let target = hero ? 0 : 4,
    pointer,
    render;
  const wrap = (v) => ((v % n) + n) % n;
  const index = () => wrap(target);
  function move(d) {
    target += d;
    const i = index();
    image.src = src(i);
    image.alt = photos[i][1];
    if (hero) {
      $("#count").innerHTML =
        "<small>" +
        number(i) +
        " / 04</small><span>" +
        photos[i][1] +
        "</span>";
      $("#count").style.setProperty("--done", (i + 1) * 25 + "%");
      image.style.objectPosition = focus[i] * 100 + "% center";
    } else
      $(".caption span").textContent = number(i) + " / 10 — " + photos[i][1];
    render?.(target);
  }
  const open = () => {
    active = { index, move };
    full();
  };
  if (!hero) {
    $("#expand").onclick = open;
    document.querySelectorAll("[data-view]").forEach(
      (button) =>
        (button.onclick = () => {
          move(+button.dataset.view - index());
          open();
        }),
    );
  }
  arrows(root, move);
  stage.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  };
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = { x: e.clientX, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return;
    const delta = (pointer.x - e.clientX) / stage.clientWidth;
    render?.(target + Math.max(-1, Math.min(1, delta * 1.35)));
  };
  stage.onpointercancel = () => {
    pointer = null;
    move(0);
  };
  stage.onpointerup = (e) => {
    if (pointer?.id !== e.pointerId) return;
    const dx = pointer.x - e.clientX;
    pointer = null;
    if (Math.abs(dx) > 28) move(Math.sign(dx));
    else {
      move(0);
      if (Math.abs(dx) < 7) {
        const u =
          (e.clientX - stage.getBoundingClientRect().left) / stage.clientWidth;
        if (!hero && (u < 0.12 || u > 0.88)) move(u < 0.12 ? -1 : 1);
        else open();
      }
    }
  };
  move(0);
  if (reduce.matches) return;
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js")
        .then((T) => {
          render = carousel(T, stage, image, hero, target, wrap);
          render(target);
        })
        .catch(() => {
          image.hidden = false;
        });
    },
    { rootMargin: "250px" },
  );
  observer.observe(stage);
}
const focus = [0.48, 0.39, 0.63, 0.5];
let setGalleryDepth;
viewer(true);
viewer(false);

// A sliding row of textured planes. Only render while dragging, settling or resizing.
function carousel(T, stage, image, hero, start, wrap) {
  const gpu = new T.WebGLRenderer({ antialias: true });
  gpu.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  gpu.setClearColor(hero ? 0xf8f5ee : 0xe3f4f9);
  const canvas = gpu.domElement;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 1 / Math.tan(Math.PI / 8);
  const geometry = new T.PlaneGeometry(1, 1, 48, 1);
  const planes = [-1, 0, 1].map(() => {
    const plane = new T.Mesh(geometry, new T.MeshBasicMaterial());
    scene.add(plane);
    return plane;
  });
  const textures = new Map();
  const loader = new T.TextureLoader();
  let position = start,
    goal = start,
    frame = 0,
    width,
    height;
  // Move the camera back when the gallery is near either edge of the viewport.
  if (!hero) {
    setGalleryDepth = amount => {
      const distance = 1 / Math.tan(Math.PI / 8) + amount * .74;
      if (Math.abs(camera.position.z-distance) < .001) return;
      camera.position.z = distance;
      camera.rotation.z = amount * .047;
      schedule();
    };
    scheduleScroll();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function load(i) {
    if (!textures.has(i)) {
      const texture = loader.load(src(i), schedule);
      texture.colorSpace = T.SRGBColorSpace;
      textures.set(i, texture);
    }
    return textures.get(i);
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    gpu.setSize(width, height, false);
    schedule();
  }
  function draw() {
    frame = 0;
    if (!width || !height || gpu.getContext().isContextLost()) return;
    position += (goal - position) * 0.19;
    if (Math.abs(goal - position) < 0.001) position = goal;
    else schedule();
    const center = Math.round(position);
    const w = 2 * camera.aspect * (hero ? 1 : 0.76);
    // Curve the image strip in depth during movement and flatten it at rest.
    const vertices = geometry.attributes.position;
    const bend = Math.sin(Math.PI * Math.abs(position - center)) * 0.36;
    for (let i = 0; i < vertices.count; i++) {
      vertices.setZ(i, -bend * 4 * vertices.getX(i) ** 2);
    }
    vertices.needsUpdate = true;
    planes.forEach((plane, k) => {
      const slot = center + k - 1,
        d = slot - position;
      const texture = load(wrap(slot));
      plane.visible = !!texture.image;
      if (!plane.visible) return;
      const ratio = texture.image.width / texture.image.height / (w / 2);
      texture.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
      texture.offset.set(
        (1 - texture.repeat.x) * (hero ? focus[wrap(slot)] : 0.5),
        (1 - texture.repeat.y) / 2,
      );
      if (!plane.material.map) plane.material.needsUpdate = true;
      plane.material.map = texture;
      plane.scale.set(w, 2, 1);
      const depth = Math.min(1, Math.abs(d));
      plane.rotation.y =
        (-Math.sign(d) * depth * (hero ? 0.43 : 0.36)) /
        Math.max(1, camera.aspect);
      plane.position.set(
        d * w * (hero ? 1.08 : 1.16),
        0,
        -depth * (hero ? 0.19 : 0.46),
      );
    });
    canvas.hidden = !planes[1].visible;
    image.hidden = !canvas.hidden;
    gpu.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () => {
    canvas.hidden = true;
    image.hidden = false;
  });
  canvas.addEventListener("webglcontextrestored", resize);
  canvas.hidden = true;
  stage.append(canvas);
  new ResizeObserver(resize).observe(stage);
  resize();
  return (value) => {
    goal = value;
    schedule();
  };
}

document.addEventListener("click", (e) => {
  if (!e.target.closest("header")) menu(false);
});
$("header").addEventListener("focusout", (e) => {
  if (e.relatedTarget && !$("header").contains(e.relatedTarget)) menu(false);
});

// Native view timelines run in both directions. Older browsers animate on entry.
function setupMotion() {
  if (reduce.matches) return () => {};
  const effects = [];
  const cleanup = [];
  const canScrub = typeof ViewTimeline === "function" &&
    CSS.supports("animation-range: entry 0% cover 25%");
  const fallback = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const item = fallback.get(entry.target);
      if (!item) continue;
      observer.unobserve(entry.target);
      effects.push(entry.target.animate(item.frames, {
        duration: 680, delay: item.delay, easing: "cubic-bezier(.2,.7,.2,1)", fill:"backwards"
      }));
    }
  });
  function enter(selector, frames, end=22, stagger=0) {
    document.querySelectorAll(selector).forEach((el,i) => {
      const delay = (i%5)*stagger;
      if (canScrub) {
        const timeline = new ViewTimeline({subject:el,axis:"block"});
        const animation = el.animate(frames,{
          timeline, rangeStart:"cover "+delay+"%", rangeEnd:"cover "+(end+delay)+"%",
          easing:"cubic-bezier(.22,.65,.3,1)",fill:"both"
        });
        effects.push(animation);
        // Keyboard navigation must never land on a partially revealed control.
        const finish = () => animation.cancel();
        el.addEventListener("focusin",finish);
        cleanup.push(()=>el.removeEventListener("focusin",finish));
      } else {
        fallback.set(el,{frames,delay:delay*24});
        observer.observe(el);
      }
    });
  }
  const rise = [{opacity:.26,translate:"0 26px"},{opacity:1,translate:"0 0"}];
  const title = [
    {opacity:.35,clipPath:"inset(-10% 0 85% -5%)",translate:"0 35px"},
    {opacity:1,clipPath:"inset(-10% -5% -25% -5%)",translate:"0 0"}
  ];
  const edge = [
    {opacity:.35,translate:"-18px 0",scale:".96 1"},
    {opacity:1,translate:"0 0",scale:"1 1"}
  ];
  const flip = [
    {transform:"perspective(600px) rotateX(-24deg) translateY(28px)",opacity:.32},
    {transform:"perspective(600px) rotateX(0) translateY(0)",opacity:1}
  ];
  const pop = [{scale:".65",rotate:"-13deg",opacity:.25},{scale:"1.05",rotate:"3deg",opacity:1,offset:.78},{scale:"1",rotate:"0deg",opacity:1}];

  // Intro and amenities
  enter(".hero .bar > *, .caption > *",rise,16,1.4);
  enter("h1, main h2:not(#gallery h2)",title,26);
  enter("#villa p, #villa a, #amenities p, .spacesCopy p, #guide > div:first-child p",rise,21);
  enter(".amenities button",flip,23,2);
  enter(".amenities svg :is(path,circle)",[{strokeDashoffset:"1"},{strokeDashoffset:"0"}],29);
  enter("#spaces figcaption, .room-visual small",edge,18);
  // Price controls, gallery and coast itinerary
  enter(".room-data > p, .room-data legend, .room-data > small, .room-data > .link",rise,19);
  enter(".room-data label, .duration, .cost, .room-data details",edge,18,1);
  enter("#gallery .bar button",pop,20,2);
  enter(".route article small, .route article h3, .route article p, .route a",edge,22);
  enter("#guestbook p, #guestbook small",rise);
  enter("#guestbook blockquote",[
    {rotate:"-3deg",translate:"0 45px",opacity:.35},
    {rotate:"0deg",translate:"0 0",opacity:1}
  ],31);
  // End motion early on form controls so taps and the virtual keyboard stay predictable.
  enter("#faq details",edge,16,1.2);
  enter("#contact p",rise,17);
  enter("#enquiry label, #enquiry button",[{opacity:.4,translate:"0 12px"},{opacity:1,translate:"0 0"}],12,.8);
  enter(".identity .brand img",pop,17);
  enter(".identity > a:last-child, .footlinks a, .footcontact > *",rise,11,.8);
  enter(".credit",[{opacity:.35},{opacity:1}],5);
  return () => {
    observer.disconnect();
    cleanup.forEach(fn=>fn());
    effects.forEach(effect=>effect.cancel());
  };
}
document.querySelectorAll(".amenities svg :is(path,circle)").forEach(path=>path.setAttribute("pathLength","1"));
let clearMotion = setupMotion();
reduce.addEventListener("change",()=>{clearMotion();clearMotion=setupMotion()});

// Use the property's calendar date, regardless of where the visitor lives.
const arrival = $("#arrival"), departure = $("#departure");
function setDates() {
  arrival.min = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Makassar" }).format(new Date());
  const first = new Date((arrival.value || arrival.min) + "T00:00:00Z");
  first.setUTCDate(first.getUTCDate() + 1);
  departure.min = first.toISOString().slice(0, 10);
  if (departure.value && departure.value < departure.min) departure.value = "";
}
setDates();
arrival.addEventListener("change", setDates);
const dateLabel = new Intl.DateTimeFormat(indonesian ? "id-ID" : "en-GB", { dateStyle:"medium", timeZone:"UTC" });
const guests = $("#guests");
function summarize(){
  const nights = (departure.valueAsNumber - arrival.valueAsNumber)/86400000;
  const count = guests.valueAsNumber;
  const valid = arrival.validity.valid && departure.validity.valid && guests.validity.valid && nights>0;
  const summary = !valid ? "" : indonesian
    ? nights + " malam · " + count + " tamu"
    : nights + (nights===1 ? " night" : " nights") + " · " + count + (count===1 ? " guest" : " guests");
  $("#summary").textContent=summary;
  return summary;
}
$("#enquiry").addEventListener("input",summarize);
$("#enquiry").addEventListener("change",summarize);
window.addEventListener("pageshow",()=>{setDates();summarize()});
$("#enquiry").onsubmit = e => {
  e.preventDefault();
  setDates();
  const stay=summarize();
  if (!e.target.reportValidity() || !stay) return;
  const dates = dateLabel.format(arrival.valueAsDate) + " – " + dateLabel.format(departure.valueAsDate);
  const extra = $("#questions").value.trim();
  const message = indonesian
    ? "Halo Santai Inn Medewi! Apakah vila tersedia pada " + dates + " (" + stay + ")? Mohon info total harga dan waktu check-in. Terima kasih!"
    : "Hello Santai Inn Medewi! Is the villa available on " + dates + " (" + stay + ")? Could you share the total price and check-in times? Thank you!";
  const whatsapp = new URL($(".footcontact a[href^='https://wa.me/']").href);
  whatsapp.searchParams.set("text",message + (extra ? "\n\n" + extra : ""));
  window.location.assign(whatsapp.href);
};

// Keep the mobile shortcut away from the hero, reservation form and footer.
const quick=$("#quick");
function showShortcut(){
  const controls=$(".room-data").getBoundingClientRect();
  quick.hidden=(controls.top < innerHeight && controls.bottom > innerHeight-90) ||
    $(".hero").getBoundingClientRect().bottom>0 ||
    $("#contact").getBoundingClientRect().top <= window.innerHeight;
}

$(".language").addEventListener("click",()=>{
  const section=Array.from(document.querySelectorAll("main section[id]"))
    .find(el=>el.getBoundingClientRect().bottom>0 && el.getBoundingClientRect().top<innerHeight*.45);
  $(".language").hash=section?.id || "";
});

// The preview uses hypothetical rates only. Never include them in reservation messages.
const duration = $("#length");
const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
function updateEstimate(){
  const nights = duration.valueAsNumber;
  const rate = Number($('#rooms input[name="room"]:checked').value);
  const valid = duration.validity.valid;
  $("#less").disabled = valid && nights === Number(duration.min);
  $("#more").disabled = valid && nights === Number(duration.max);
  $("#estimate").textContent = valid ? "Rp" + rupiah.format(rate * nights)
    : (indonesian ? "Isi 1–365 malam" : "Enter 1–365 nights");
}
$("#rooms").addEventListener("input",updateEstimate);
$("#less").onclick = () => { duration.stepDown(); updateEstimate(); };
$("#more").onclick = () => { duration.stepUp(); updateEstimate(); };
window.addEventListener("pageshow",updateEstimate);
updateEstimate();

// Scroll sets positions directly. No wheel interception, scroll locking or idle loop.
const coast = $(".coast"), boat = $(".boat"), sun = $(".sunset");
const swell = $("#swell"), route = $(".route"), marker = $(".route-marker");
const stops = [...route.querySelectorAll("article")];
const spaces = $("#spaces");
const views = [...spaces.querySelectorAll("figure")];
const panorama = $("#panorama"), heroSurface = $("#panorama .stage");
const ribbon = document.createElement("div");
ribbon.className = "reading-wave";
ribbon.setAttribute("aria-hidden","true");
document.body.append(ribbon);
const badge = $("header .brand img");
const tail = $(".tide");
const photoRail = $("#rail");
const roomArt = $(".room-visual"), gallery = $("#gallery");
const clamp = v => Math.min(1, Math.max(0, v));
const progress = (rect,h) => clamp((h-rect.top)/(h+rect.height));
const onScreen = (rect,h) => rect.bottom >= -50 && rect.top <= h+50;

// Sample the curve once. Scale its tangent with the responsive viewBox.
const pathLength = swell.getTotalLength();
const points = Array.from({length:201},(_,i)=>swell.getPointAtLength(i*pathLength/200));
function sail(t,box){
  const step = 200*(.14+.72*t);
  const i = Math.floor(step), a = points[i], b = points[i+1];
  const dx = b.x-a.x, dy = b.y-a.y;
  const sx = box.width/1000, sy = box.height/160;
  const x = (a.x+dx*(step-i))*sx, y = (a.y+dy*(step-i))*sy;
  const angle = Math.atan2(dy*sy,dx*sx)*.65;
  boat.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-92%) rotate(${angle}rad)`;
  sun.style.transform = `translate3d(${(t-.5)*-28}%,${(t-.5)*-25}%,0)`;
}
let scrollFrame = 0;
function updateScroll(){
  scrollFrame = 0;
  const h = window.innerHeight;
  const seaBox = coast.getBoundingClientRect();
  if(reduce.matches){
    sail(.25,seaBox);
    heroSurface.style.transform = "";
    marker.style.transform = "";
    setGalleryDepth?.(0);
    badge.style.rotate = "";
    tail.style.removeProperty("--surge");
    stops.forEach(stop=>stop.classList.remove("here","passed"));
    showShortcut();
    return;
  }
  const topBox = panorama.getBoundingClientRect();
  // Read layout coordinates before transforms so parallax never feeds back into itself.
  const origin = spaces.getBoundingClientRect().top;
  const frames = views.map(view=>{
    const top = origin + view.offsetTop, height = view.offsetHeight;
    return {top, height, bottom:top+height};
  });
  const room = roomArt.getBoundingClientRect();
  const rail = gallery.getBoundingClientRect();
  const railBox = photoRail.getBoundingClientRect();
  const tailBox = tail.getBoundingClientRect();
  const pageFraction = clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h));
  const track = route.getBoundingClientRect();
  const anchors = stops.map(stop=>stop.offsetTop+12);
  showShortcut();

  ribbon.style.transform = "scaleX("+pageFraction+")";
  if (scrollY < 350) badge.style.rotate = Math.min(32,scrollY*.19)+"deg";
  if (onScreen(tailBox,h)) tail.style.setProperty("--surge",progress(tailBox,h)*-22+"%");
  if (onScreen(railBox,h)){
    const distance = Math.abs(progress(railBox,h)-.5);
    setGalleryDepth?.(clamp((distance-.14)/.36)**2);
  }
  if(onScreen(topBox,h)){
    const p = clamp((h*.18-topBox.top)/(topBox.height+h*.18));
    heroSurface.style.transform = `translate3d(0,${p*14}%,0) scale(${1+p*.16})`;
  }
  if(onScreen(seaBox,h)) sail(progress(seaBox,h),seaBox);
  frames.forEach((box,i)=>{
    if(!onScreen(box,h)) return;
    const p = progress(box,h)-.5;
    const direction = i===0 ? 1 : -1;
    views[i].style.setProperty("--lift", (p*direction*Math.min(72,innerWidth*.08))+"px");
    views[i].style.setProperty("--drift", (p*direction*15)+"%");
  });
  if(onScreen(room,h)){
    const p = clamp((h-room.top)/Math.min(room.height,h*.5));
    roomArt.style.setProperty("--inset", (1-p)**2*65+"%");
  }
  if(onScreen(rail,h)){
    gallery.style.setProperty("--slide", -Math.min(innerWidth*.035,48)*(1-clamp((h-rail.top)/(h*.45)))+"px");
  }
  if(onScreen(track,h)){
    const y = Math.min(anchors.at(-1),Math.max(0,h*.46-track.top));
    marker.style.transform = `scaleY(${y/track.height})`;
    const current = anchors.filter(a=>a<=y).length-1;
    stops.forEach((stop,i)=>{
      stop.classList.toggle("passed",i<current);
      stop.classList.toggle("here",i===current);
    });
  }
}
function scheduleScroll(){
  if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);
}
window.addEventListener("scroll",scheduleScroll,{passive:true});
window.addEventListener("resize",scheduleScroll);
window.addEventListener("pageshow",scheduleScroll);
reduce.addEventListener("change",scheduleScroll);
new ResizeObserver(scheduleScroll).observe(document.body);
updateScroll();
