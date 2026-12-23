const knot = document.querySelector('#knot');

const chapters = [...document.querySelectorAll('article')];
const dialog = document.querySelector('dialog');
const pause = document.querySelector('#pause');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
let time = 0;
let last = 0;
let frame = 0;
const {sin, cos, PI} = Math;
const tau = 2 * PI;
const clamp = x => Math.min(1, Math.max(0, x));

for (const chapter of chapters) {
  chapter.querySelector('button').onclick = () => {
    dialog.querySelector('h2').innerText = chapter.querySelector('h2').innerText;
    dialog.querySelector('div').replaceChildren(chapter.querySelector('template').content.cloneNode(true));
    dialog.showModal();
  };
}
dialog.onclick = e => {
  if (e.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  }
};

function resize(canvas) {
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  const unit = Math.min(canvas.width, canvas.height) / 700;
  canvas.getContext('2d').setTransform(unit,0,0,unit,canvas.width/2,canvas.height/2);
}

// Sweep a circular bundle of strands along a closed trefoil.
const strands = [];
for (let i = 0; i < 520; i++) {
  const t = tau*i/520;
  const x = 76*(sin(t)+2*sin(2*t));
  const y = 76*(cos(t)-2*cos(2*t));
  const z = -100*sin(3*t);
  const dx = cos(t)+4*cos(2*t), dy = -sin(t)+4*sin(2*t);
  const angle = Math.atan2(dy,dx);
  const slope = Math.atan2(-300*cos(3*t),76*Math.hypot(dx,dy));
  const ring = [];
  for (let j = 0; j < 86; j++) {
    const a = tau*j/86 + t*2;
    const r = 73 + 4*cos(6*a-5*t);
    const lateral = r*cos(a), vertical = r*sin(a);
    ring.push([x-lateral*sin(angle)-vertical*cos(angle)*sin(slope),
               y+lateral*cos(angle)-vertical*sin(angle)*sin(slope),
               z+vertical*cos(slope)]);
  }
  strands.push(ring);
}

function drawKnot(t,scroll) {
  const ctx = knot.getContext('2d');
  ctx.clearRect(-1400,-1400,2800,2800);
  const tilt = .24*sin(t*.38) + .15 + scroll*.68;
  const turn = -.43 + .19*cos(.33*t) - scroll*.7;
  const scale = 1.04 + scroll*.28;
  ctx.save();
  ctx.rotate(turn);
  ctx.scale(scale,scale);
  const green = ctx.createLinearGradient(-220,-260,180,280);
  green.addColorStop(0,'#b2ffca');
  green.addColorStop(.44,'#4aee8a');
  green.addColorStop(1,'#119456');
  ctx.fillStyle = green;
  const c = cos(tilt), s = sin(tilt);
  for (const ring of strands) {
    for (const [x,y,z] of ring) {
      const depth = (z*c-y*s+200)/400;
      const size = 1.15+depth*1.65;
      ctx.globalAlpha = .18+.78*depth;
      ctx.fillRect(x, y*c+z*s+22, size,size);
    }
  }
  ctx.restore();
}

function render(now) {
  frame = 0;
  if (!paused && now-last<32) return schedule();
  if (!paused) time += Math.min(.08,(now-last)/1000);
  last = now;
  const hero = knot.getBoundingClientRect();

  if (hero.bottom>0) drawKnot(time,paused ? 0 : clamp(-hero.top/innerHeight));

  if (!paused && hero.bottom>0) schedule();
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
}
function setPaused(value) {
  paused = value;
  document.body.classList.toggle('paused',paused);
  pause.classList.toggle('play',paused);
  pause.setAttribute('aria-label',paused ? 'Play animation' : 'Pause animation');
  schedule();
}
pause.onclick = () => setPaused(!paused);
reduced.onchange = () => setPaused(reduced.matches);
function layout() {
  resize(knot);

  schedule();
}
addEventListener('resize',layout);
addEventListener('scroll',schedule,{passive:true});
setPaused(paused);
layout();

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('visible',entry.isIntersecting);
  }
}, {threshold:.12});
document.querySelectorAll('.evidence').forEach(panel => observer.observe(panel));

function toggleExample(id,activeAction,activeResult,update) {
  const demo = document.querySelector('#'+id+' .demo');
  const button = demo.querySelector('button');
  const result = demo.querySelector('.control output');
  const initialAction = button.textContent;
  const initialResult = result.textContent;
  button.onclick = () => {
    const active = demo.classList.toggle('active');
    button.textContent = active ? activeAction : initialAction;
    result.textContent = active ? activeResult : initialResult;
    update?.(demo,active);
  };
}

toggleExample('fastwire','Reset buffer','Frame complete',(demo,active) => {
  demo.querySelector('.demohead output').textContent = active ? '92 / 92 B' : '10 / 92 B';
});
toggleExample('eda','Undo fix','Nonblocking assignment',(demo,active) => {
  demo.querySelector('mark').textContent = active ? "count <= count + 4'd1;" : "count = count + 4'd1;";
});
toggleExample('tracking','Try read','Edit denied');
const tokens = document.querySelector('#tokens');
function estimateCache() {
  const count = Number(tokens.value);
  const bytes = 2 * 32 * 8 * 128 * count * 2 * 2;
  document.querySelector('#memflow label').textContent = count + ' tokens × 2 requests';
  document.querySelector('#memflow output').textContent = (bytes / 1048576) + ' MiB';
}
tokens.oninput = estimateCache;
estimateCache();
