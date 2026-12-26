const $ = (s) => document.querySelector(s);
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
const src = (i) => "assets/10009576" + photos[i][0] + ".jpg";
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
  $("#menu").setAttribute("aria-label", open ? "Close menu" : "Open menu");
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
  stage.setAttribute("aria-label", "Enlarge photo. Use arrow keys to browse.");
  (hero ? root : $("#rail")).append(stage);
  const image = new Image();
  stage.append(image);
  const n = hero ? 4 : photos.length;
  let target = hero ? 0 : 2,
    pointer,
    render;
  const wrap = (v) => ((v % n) + n) % n;
  const index = () => wrap(target);
  function move(d) {
    target += d;
    const i = index();
    image.src = src(i);
    image.alt = photos[i][1];
    $(hero ? "#count" : ".caption span").textContent = hero
      ? number(i) + " / 04"
      : number(i) + " / 10 — " + photos[i][1];
    render?.(target);
  }
  const open = () => {
    active = { index, move };
    full();
  };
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
viewer(false);

// A sliding row of textured planes. Only render while dragging, settling or resizing.
function carousel(T, stage, image, hero, start, wrap) {
  const gpu = new T.WebGLRenderer({ antialias: true });
  gpu.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  gpu.setClearColor(hero ? 0x242320 : 0xeeece6);
  const canvas = gpu.domElement;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.z = 1 / Math.tan(Math.PI / 8);
  const geometry = new T.PlaneGeometry(1, 1);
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
    planes.forEach((plane, k) => {
      const slot = center + k - 1,
        d = slot - position;
      const texture = load(wrap(slot));
      plane.visible = !!texture.image;
      if (!plane.visible) return;
      const ratio = texture.image.width / texture.image.height / (w / 2);
      texture.repeat.set(Math.min(1, 1 / ratio), Math.min(1, ratio));
      texture.offset.set(
        (1 - texture.repeat.x) / 2,
        (1 - texture.repeat.y) / 2,
      );
      plane.material.map = texture;
      plane.scale.set(w, 2, 1);
      const depth = Math.min(1, Math.abs(d));
      plane.rotation.y =
        (-Math.sign(d) * depth * (hero ? 0.12 : 0.36)) /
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
document.querySelectorAll("[data-photo]").forEach((panel) => {
  panel.ontoggle = () => {
    if (!panel.open) return;
    const i = Number(panel.dataset.photo);
    $("#spot").src = src(i);
    $("#spot").alt = photos[i][1];
    if (!reduce.matches)
      $("#spot").animate(
        [
          { opacity: 0.45, clipPath: "inset(0 10% 0 0)" },
          { opacity: 1, clipPath: "inset(0)" },
        ],
        { duration: 550, easing: "ease-out" },
      );
  };
});
if (!reduce.matches) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add("seen");
          observer.unobserve(e.target);
        }
    },
    { rootMargin: "0px 0px -4% 0px" },
  );
  document
    .querySelectorAll(
      ".story,figure,#spaces h2,.split,.top,#guide h2,article,#faq>div,footer h2",
    )
    .forEach((el) => {
      el.classList.add("rise");
      observer.observe(el);
    });
}

const deck = $("#deck"),
  hero = $(".hero"),
  landscape = $(".landscape");
const backgrounds = [1, 0, 3, 2].map((i) => {
  const img = new Image();
  img.alt = "";
  img.src = src(i);
  landscape.append(img);
  return img;
});
let scrollStep = 0,
  offset = 0,
  drag = 0,
  current = -1,
  paint,
  startX,
  tiltX = 0,
  tiltY = 0;
const cycle = (n) => ((n % 4) + 4) % 4;
function update() {
  const pos = scrollStep + offset + drag;
  const i = cycle(Math.round(pos));
  if (i !== current) {
    current = i;
    backgrounds.forEach((img, k) => img.classList.toggle("current", k === i));
    $("#deck img").src = src(i);
    $("#deck img").alt = photos[i][1];
    $("#count").textContent = number(i) + " / 04";
    $(".progress").style.transform = "scaleX(" + (i + 1) / 4 + ")";
  }
  paint?.(pos, tiltX, tiltY);
}
function advance(dir) {
  offset = Math.round(scrollStep + offset) + dir - scrollStep;
  update();
}
arrows(hero, advance);
function scrollTour() {
  const box = $("#home").getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight) return;
  const length = box.height - hero.offsetHeight;
  scrollStep = length > 1 ? Math.max(0, Math.min(1, -box.top / length)) * 3 : 0;
  landscape.style.transform =
    "translateY(" +
    scrollStep * 1.5 +
    "%) scale(" +
    (1 + scrollStep * 0.035) +
    ")";
  update();
}
scrollTour();
window.addEventListener("scroll", scrollTour, { passive: true });
window.addEventListener("resize", scrollTour);
deck.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  startX = e.clientX;
  deck.setPointerCapture(e.pointerId);
};
deck.onpointermove = (e) => {
  if (!e.isPrimary) return;
  if (startX != null)
    drag = Math.max(
      -1,
      Math.min(1, ((startX - e.clientX) / deck.clientWidth) * 2),
    );
  const b = deck.getBoundingClientRect();
  tiltX = (e.clientX - b.left) / b.width - 0.5;
  tiltY = (e.clientY - b.top) / b.height - 0.5;
  update();
};
deck.onpointerleave = () => {
  tiltX = tiltY = 0;
  update();
};
deck.onpointercancel = () => {
  startX = null;
  drag = 0;
  update();
};
deck.onpointerup = (e) => {
  if (startX == null || !e.isPrimary) return;
  const delta = startX - e.clientX;
  startX = null;
  drag = 0;
  advance(Math.abs(delta) > 18 ? Math.sign(delta) : 1);
};

if (!reduce.matches)
  import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js")
    .then(initDeck)
    .catch(() => {
      $("#deck img").hidden = false;
    });

// Render four thick photo prints, reordering the stack as a print lifts away.
async function initDeck(T) {
  const prints = await Promise.all(
    photos.slice(0, 4).map(async ([id, name], i) => {
      const img = new Image();
      img.src = src(i);
      await img.decode();
      const paper = document.createElement("canvas");
      paper.width = 1080;
      paper.height = 860;
      const c = paper.getContext("2d");
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 1080, 860);
      const w = (img.height * 1020) / 690;
      c.drawImage(
        img,
        (img.width - w) / 2,
        0,
        w,
        img.height,
        30,
        30,
        1020,
        690,
      );
      c.fillStyle = "#282420";
      c.font = "italic 60px Georgia, serif";
      c.fillText(name, 42, 810);
      c.font = "32px Arial";
      c.fillText("Nº  " + number(i), 930, 800);
      const map = new T.CanvasTexture(paper);
      map.colorSpace = T.SRGBColorSpace;
      return map;
    }),
  );
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.1, 40);
  const geometry = new T.BoxGeometry(3.14, 2.5, 0.03);
  const edge = new T.MeshBasicMaterial({ color: 0xc6b7a2 });
  const stack = prints.map((map) => {
    const face = new T.MeshBasicMaterial({ map });
    const mesh = new T.Mesh(geometry, [edge, edge, edge, edge, face, edge]);
    scene.add(mesh);
    return mesh;
  });
  let frame,
    goal = scrollStep + offset,
    pos = goal - 0.65,
    x = 0,
    y = 0,
    tx = 0,
    ty = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    pos += (goal - pos) * 0.135;
    x += (tx - x) * 0.12;
    y += (ty - y) * 0.12;
    if (Math.abs(goal - pos) + Math.abs(tx - x) + Math.abs(ty - y) > 0.001)
      schedule();
    else {
      pos = goal;
      x = tx;
      y = ty;
    }
    const base = Math.floor(pos),
      t = pos - base;
    const lift = Math.sin(t * Math.PI);
    stack.forEach((mesh, i) => {
      const rank = cycle(i - base);
      const depth = rank === 0 ? 3 * t : rank - t;
      const fly = rank === 0 ? lift : 0;
      const angle = [-0.085, 0.13, -0.2, 0.04];
      const next = cycle(rank - 1);
      mesh.rotation.set(
        0.06 + y * 0.42 + fly * 0.35,
        -0.14 + x * 0.64 + fly * 1.55,
        angle[rank] * (1 - t) + angle[next] * t + fly * 0.36,
      );
      mesh.position.set(
        (depth - 1) * 0.085 - 1.22 * fly + x * 0.16,
        depth * 0.04 - 0.08 * fly - y * 0.12,
        -depth * 0.21 + 0.12 * fly,
      );
      mesh.scale.setScalar(1 - 0.04 * depth - 0.17 * fly);
    });
    renderer.render(scene, camera);
  }
  new ResizeObserver(() => {
    const w = deck.clientWidth,
      h = deck.clientHeight;
    camera.aspect = w / h;
    camera.position.z = Math.max(5.3, 6.4 / camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    schedule();
  }).observe(deck);
  renderer.domElement.addEventListener("webglcontextlost", () => {
    $("#deck img").hidden = false;
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    $("#deck img").hidden = true;
    schedule();
  });
  deck.append(renderer.domElement);
  $("#deck img").hidden = true;
  paint = (v, a, b) => {
    goal = v;
    tx = a;
    ty = b;
    schedule();
  };
  update();
}
