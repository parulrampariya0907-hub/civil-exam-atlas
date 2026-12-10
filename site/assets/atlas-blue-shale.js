(() => {
'use strict';
const colors = [
    ['#fff8f2','#f3e7e1','#ead7d0','#dfbfb3','#c99080','#f7e4d9','#b87a71','#e5bcaf','#d3a49b','#b98078','#a36b60','#fff8f0'],
    ['#21151e','#2a1b24','#36242e','#553944','#67434b','#503740','#75514f','#573d46','#63454b','#52333d','#a47a77','#53363e']
  ];
const sin = Math.sin;
const cos = Math.cos;

function paint(c, w, h, stops) {
  const gradient = c.createLinearGradient(0, 0, w, h);
  stops.forEach((color, index) => gradient.addColorStop(index / (stops.length - 1), color));
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
}

function glow(c, x, y, radius, color, stretch = 1) {
  c.save();
  c.translate(x, y);
  c.scale(stretch, 1);
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = gradient;
  c.fillRect(-radius, -radius, radius * 2, radius * 2);
  c.restore();
}

function path(c, points, pointAt, close = false) {
  c.beginPath();
  for (let step = 0; step <= points; step++) {
    const [x, y] = pointAt(step / points);
    if (step === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  if (close) c.closePath();
}

function earth(c, w, h, t, colors) {
  paint(c, w, h, colors.slice(0, 3));
  const strata = colors.slice(3, 10).map((color, i) => color + ['37','52','ac','50','6e','4d','42'][i]);
  for (let i = 0; i < strata.length; i++) {
    const base = h * (.26 + i * .123);
    path(c, 44, s => {
      const x = s * 1.1 - .05;
      const shift = (h * .13) * sin(x * 5.2 + i * .2 + t * .27);
      const detail = h * .035 * cos(x * 11.8 - i * .32 - t * .21);
      return [x * w, base + shift + detail + h * .20 * (x - .5)];
    });
    c.lineWidth = 1.05;
    c.strokeStyle = colors[10] + '59';
    c.stroke();
    c.lineTo(1.05 * w, 1.15 * h);
    c.lineTo(-.05 * w, 1.15 * h);
    c.closePath();
    c.fillStyle = strata[i];
    c.fill();
  }
  glow(c, (.42 + .32 * sin(t * .24)) * w, h * .39, .61 * h, colors[11] + 'ad', 1.35);
}


const canvas = document.createElement('canvas');
canvas.id = 'atlas-earth';
canvas.setAttribute('aria-hidden','true');
document.body.prepend(canvas);
const ctx = canvas.getContext('2d');
if (!ctx) { canvas.remove(); return; }
const lensCanvas = document.createElement('canvas');
lensCanvas.id = 'atlas-earth-lenses';
lensCanvas.setAttribute('aria-hidden', 'true');
canvas.after(lensCanvas);
const lens = lensCanvas.getContext('2d');

const art = document.querySelector('.hero-fig .subject-art');
const brand = document.querySelector('.top .brand');
if (art && brand?.firstElementChild) {
  const icon = art.cloneNode(true);
  icon.classList.add('atlas-subject-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.removeAttribute('role');
  brand.firstElementChild.replaceWith(icon);
}

const cards = new Set();
const cardObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) cards.add(entry.target);
    else cards.delete(entry.target);
  }
  refresh();
});
for (const card of document.querySelectorAll('#home .choices a, .hero, .topic, .topic .tier')) cardObserver.observe(card);

function drawRefraction(w,h,ratio) {
  if (!lens) return;
  if (lensCanvas.width !== canvas.width || lensCanvas.height !== canvas.height) {
    lensCanvas.width = canvas.width;
    lensCanvas.height = canvas.height;
  }
  lens.setTransform(ratio,0,0,ratio,0,0);
  lens.clearRect(0,0,w,h);

  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    const left = Math.max(0, Math.ceil(rect.left));
    const right = Math.min(w, Math.floor(rect.right));
    const top = Math.max(0, Math.ceil(rect.top));
    const bottom = Math.min(h, Math.floor(rect.bottom));
    if (right <= left || bottom <= top) continue;
    lens.save();
    lens.beginPath();
    const isBadge = card.classList.contains('tier');
    lens.roundRect(rect.x,rect.y,rect.width,rect.height,Math.min(isBadge ? 7 : 16, rect.height / 2));
    lens.clip();

    const rim = Math.min(34, rect.height / 3, rect.width / 3);
    const strength = isBadge ? .32 : 1;
    for (let y = top; y < bottom; y += 4) {
      const edgeY = Math.max(0, 1 - Math.min(y + 2 - rect.top, rect.bottom - y - 2) / rim);
      for (let x = left; x < right;) {
        const edgeX = Math.max(0, 1 - Math.min(x + 2 - rect.left, rect.right - x - 2) / rim);
        const middleEnd = Math.floor(rect.right - rim);
        const span = Math.min(right - x, x >= rect.left + rim && x < middleEnd ? middleEnd - x : 4);
        if (edgeX || edgeY) {
          const sampleY = y + strength * (23 * edgeY ** 2 * (y < rect.y + rect.height / 2 ? 1 : -1) + 11 * edgeX ** 2);
          const sampleX = x + strength * 19 * edgeX ** 2 * (x < rect.x + rect.width / 2 ? 1 : -1);
          const strip = Math.min(4,bottom-y);
          const sx = Math.max(0, Math.min(w-span,sampleX));
          const sy = Math.max(0, Math.min(h-strip,sampleY));
          lens.drawImage(canvas,sx*ratio,sy*ratio,span*ratio,strip*ratio,x,y,span,strip);
        }
        x += span;
      }
    }
    lens.restore();
  }
}

const still = matchMedia('(prefers-reduced-motion: reduce)');
let last = -100;
function render(now) {
  const {clientWidth:w,clientHeight:h}=canvas;
  if (!w || !h) return;
  const ratio=Math.min(devicePixelRatio || 1,1.5);
  const width=Math.round(w*ratio), height=Math.round(h*ratio);
  if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.setTransform(ratio,0,0,ratio,0,0);
  earth(ctx,w,h,still.matches ? 0 : now/1000,colors[document.documentElement.dataset.theme==='dark' ? 1 : 0]);
  drawRefraction(w,h,ratio);
}
let frame;
function tick(now){
  if(document.hidden || still.matches) {frame=0; return;}
  if(now-last>=32) {render(now);last=now;}
  frame=requestAnimationFrame(tick);
}
function refresh(){
  render(performance.now());
  if(!frame && !document.hidden && !still.matches) frame=requestAnimationFrame(tick);
}
new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
addEventListener('resize',refresh,{passive:true});
document.addEventListener('visibilitychange',refresh);
addEventListener('scroll', () => { if (still.matches) refresh(); }, {passive:true});
still.addEventListener('change',refresh);
refresh();
})();
