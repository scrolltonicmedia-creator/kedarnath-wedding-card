const qs=(s,r=document)=>r.querySelector(s);const qsa=(s,r=document)=>[...r.querySelectorAll(s)];

const roller = qs('#scrollRoller');
const pull = qs('#pullScroll');
const paper = qs('#scrollPaper');
let pullStart;
let pulled = false;

function setScroll(open) {
  pull.classList.toggle('open', open);
  paper.inert = !open;
  roller.setAttribute('aria-expanded', String(open));
  qs('.pull-label', roller).textContent = open ? 'Roll up invitation' : 'Pull or tap to open';
}

qs('.cover-button').addEventListener('click', () => setScroll(true));
roller.addEventListener('click', () => {
  if (!pulled) setScroll(!pull.classList.contains('open'));
  pulled = false;
});
roller.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  pulled = false;
  pullStart = event.clientY;
  roller.setPointerCapture(event.pointerId);
});
roller.addEventListener('pointerup', event => {
  if (pullStart === undefined) return;
  const distance = event.clientY - pullStart;
  pullStart = undefined;
  pulled = Math.abs(distance) > 24;
  if (pulled) setScroll(distance > 0);
});
roller.addEventListener('pointercancel', () => { pullStart = undefined; });

function calendarUrl(title,start,end){const params=new URLSearchParams({action:'TEMPLATE',text:title,dates:`${start}/${end}`,details:'Celebrate with Aarav and Kavya in Dehradun, Uttarakhand. Venue address to be confirmed.',location:'Dehradun, Uttarakhand'});return `https://calendar.google.com/calendar/render?${params}`}
qsa('.add-calendar').forEach(b=>b.addEventListener('click',()=>window.open(calendarUrl(b.dataset.title,b.dataset.start,b.dataset.end),'_blank','noopener')));
qsa('.add-event').forEach(b=>b.addEventListener('click',()=>{const c=b.closest('.event-card');window.open(calendarUrl(`${c.dataset.event} · Aarav & Kavya`,c.dataset.start,c.dataset.end),'_blank','noopener')}));

const carousel = qs('#eventCarousel');
const viewport = qs('.carousel-viewport', carousel);
const cards = qsa('.event-card', carousel);
const dots = qs('.carousel-dots', carousel);
const previous = qs('.prev', carousel);
const next = qs('.next', carousel);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let drag;
let updateFrame;

function cardDistance(card) {
  const bounds = card.getBoundingClientRect();
  const center = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
  return bounds.left + bounds.width / 2 - center;
}

function go(index) {
  const card = cards[Math.max(0, Math.min(index, cards.length - 1))];
  viewport.scrollBy({ left: cardDistance(card), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}

const dotButtons = cards.map((card, index) => {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', `Show ${card.dataset.event}`);
  dot.setAttribute('aria-controls', viewport.id);
  dot.addEventListener('click', () => go(index));
  dots.append(dot);
  return dot;
});

function updateCarousel() {
  updateFrame = undefined;
  const distances = cards.map(card => Math.abs(cardDistance(card)));
  current = distances.indexOf(Math.min(...distances));
  dotButtons.forEach((dot, index) => {
    dot.classList.toggle('active', index === current);
    dot.setAttribute('aria-current', String(index === current));
  });
  previous.disabled = current === 0;
  next.disabled = current === cards.length - 1;
}

viewport.addEventListener('scroll', () => {
  updateFrame ??= requestAnimationFrame(updateCarousel);
}, { passive: true });
previous.addEventListener('click', () => go(current - 1));
next.addEventListener('click', () => go(current + 1));
viewport.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  go(current + (event.key === 'ArrowRight' ? 1 : -1));
});
viewport.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 ||
      event.target.closest('a,button') || event.offsetY >= viewport.clientHeight && event.target === viewport) return;
  drag = { id: event.pointerId, x: event.clientX, scroll: viewport.scrollLeft };
});
viewport.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId || event.buttons !== 1) return;
  const distance = event.clientX - drag.x;
  if (Math.abs(distance) > 5 && !viewport.hasPointerCapture(event.pointerId)) {
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  }
  if (viewport.hasPointerCapture(event.pointerId)) viewport.scrollLeft = drag.scroll - distance;
});
function stopDrag() {
  drag = undefined;
  viewport.classList.remove('is-dragging');
}
viewport.addEventListener('pointerleave', () => {
  if (drag && !viewport.hasPointerCapture(drag.id)) stopDrag();
});
viewport.addEventListener('pointerup', stopDrag);
viewport.addEventListener('pointercancel', stopDrag);
viewport.addEventListener('lostpointercapture', stopDrag);
addEventListener('resize', updateCarousel);
updateCarousel();

const message=qs('#storyMessage');const words=message.textContent.trim().split(/\s+/);message.innerHTML=words.map(w=>`<span class="word">${w}</span>`).join(' ');
function fillMessage(){const r=message.getBoundingClientRect();const progress=Math.max(0,Math.min(1,(innerHeight*.85-r.top)/(innerHeight*.75+r.height)));const count=Math.floor(progress*words.length);qsa('.word',message).forEach((w,i)=>w.classList.toggle('filled',i<count))}
addEventListener('scroll',fillMessage,{passive:true});fillMessage();

const target=new Date('2027-01-22T20:00:00+05:30');function updateCountdown(){const diff=Math.max(0,target-Date.now());const days=Math.floor(diff/86400000);const hours=Math.floor(diff/3600000)%24;const mins=Math.floor(diff/60000)%60;const vals=[days,hours,mins].map(v=>String(v).padStart(2,'0'));qsa('#countdown strong').forEach((el,i)=>el.textContent=vals[i]);qs('#miniCountdown').textContent=`${days} days · ${hours} hrs · ${mins} min`};updateCountdown();setInterval(updateCountdown,30000);

// Set the confirmed WhatsApp number with country code and digits only.
const rsvpNumber = '';
const form = qs('#rsvpForm');
const rsvpButton = qs('#rsvpButton');
qs('#rsvpStatus').hidden = Boolean(rsvpNumber);

function rsvpDetails() {
  return {
    name: qs('#guestName').value.trim(),
    events: qsa('input[name="event"]:checked', form).map(event => event.value),
    count: qs('#guestCount').value,
  };
}

form.addEventListener('input', () => {
  const { name, events, count } = rsvpDetails();
  rsvpButton.disabled = !(rsvpNumber && name && events.length && count);
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const { name, events, count } = rsvpDetails();
  if (!rsvpNumber || !name || !events.length || !count) return;
  const message = `Hi! I'd like to RSVP.\nName: ${name}\nEvent(s): ${events.join(', ')}\nNumber of People: ${count}`;
  window.open(`https://wa.me/${rsvpNumber}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
});

const music=qs('#music');const musicControl=qs('#musicControl');musicControl.addEventListener('click',async()=>{if(music.paused){try{await music.play();musicControl.setAttribute('aria-pressed','true');musicControl.setAttribute('aria-label','Pause wedding music')}catch{}}else{music.pause();musicControl.setAttribute('aria-pressed','false');musicControl.setAttribute('aria-label','Play wedding music')}});

const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.12});qsa('.reveal').forEach(el=>observer.observe(el));

const canvas=qs('#snow');const ctx=canvas.getContext('2d');let flakes=[];function sizeSnow(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);flakes=Array.from({length:Math.min(180,Math.floor(innerWidth*innerHeight/6500))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*2.1+.6,v:Math.random()*.65+.25,drift:Math.random()*.5-.25}))}function snow(){ctx.clearRect(0,0,innerWidth,innerHeight);ctx.fillStyle='rgba(255,255,255,.78)';flakes.forEach(f=>{f.y+=f.v;f.x+=f.drift;if(f.y>innerHeight+5){f.y=-5;f.x=Math.random()*innerWidth}if(f.x>innerWidth+5)f.x=-5;if(f.x<-5)f.x=innerWidth+5;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill()});requestAnimationFrame(snow)}if(!matchMedia('(prefers-reduced-motion: reduce)').matches){sizeSnow();addEventListener('resize',sizeSnow);snow()}
