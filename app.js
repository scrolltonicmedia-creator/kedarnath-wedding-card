const qs=(s,r=document)=>r.querySelector(s);const qsa=(s,r=document)=>[...r.querySelectorAll(s)];

const roller = qs('#scrollRoller');
const pull = qs('#pullScroll');
const paper = qs('#scrollPaper');
const paperContent = qs('.paper-inner', paper);
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let pullGesture;
let invitationOpen = false;

function setPaperHeight(height) {
  paper.style.height = `${height}px`;
}

function setInvitation(open) {
  const opened = open && !invitationOpen;
  invitationOpen = open;
  pull.classList.remove('is-pulling');
  setPaperHeight(open ? paperContent.getBoundingClientRect().height : 0);
  paper.inert = !open;
  roller.setAttribute('aria-expanded', String(open));
  qs('.pull-label', roller).textContent = open ? 'Roll up invitation' : 'Pull down or tap to open';
  if (opened && !motionPreference.matches) celebrateUnroll();
}

function celebrateUnroll() {
  for (let i = 0; i < 12; i += 1) {
    const petal = document.createElement('span');
    petal.className = 'scroll-petal';
    petal.setAttribute('aria-hidden', 'true');
    if (i % 3 === 0) petal.classList.add('snow-crystal');
    pull.append(petal);
    const angle = i * Math.PI / 6;
    const radius = 52 + (i % 4) * 15;
    petal.animate([
      { transform: 'translate(0, 0) scale(.4)', opacity: 0 },
      { opacity: .95, offset: .25 },
      { transform: `translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius - 20}px) rotate(140deg)`, opacity: 0 },
    ], { duration: 780, easing: 'cubic-bezier(.18,.63,.39,1)' }).onfinish = () => petal.remove();
  }
}

paper.inert = true;
pull.dataset.ready = '';
new ResizeObserver(() => {
  if (invitationOpen && !pullGesture) setPaperHeight(paperContent.getBoundingClientRect().height);
}).observe(paperContent);

roller.addEventListener('click', event => {
  // Pointer taps settle on pointerup. Keyboard and assistive activation use click.
  if (event.detail === 0) setInvitation(!invitationOpen);
});
roller.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  pullGesture = {
    pointerId: event.pointerId,
    startY: event.clientY,
    startTime: event.timeStamp,
    startHeight: paper.getBoundingClientRect().height,
    maxHeight: paperContent.getBoundingClientRect().height,
    moved: false,
  };
  roller.setPointerCapture(event.pointerId);
});
roller.addEventListener('pointermove', event => {
  if (pullGesture?.pointerId !== event.pointerId) return;
  const distance = event.clientY - pullGesture.startY;
  if (!pullGesture.moved && Math.abs(distance) < 6) return;
  pullGesture.moved = true;
  if (motionPreference.matches) return;
  pull.classList.add('is-pulling');
  const height = pullGesture.startHeight + distance;
  setPaperHeight(Math.min(pullGesture.maxHeight, Math.max(0, height)));
});
roller.addEventListener('pointerup', event => {
  if (pullGesture?.pointerId !== event.pointerId) return;
  const { startY, startTime, moved } = pullGesture;
  pullGesture = undefined;
  const distance = event.clientY - startY;
  const travel = Math.abs(distance);
  if (!moved && travel < 6) {
    setInvitation(!invitationOpen);
  } else if (travel >= 24 || (travel >= 10 && event.timeStamp - startTime < 120)) {
    setInvitation(distance > 0);
  } else {
    setInvitation(invitationOpen);
  }
});
function cancelPull(event) {
  if (pullGesture?.pointerId !== event.pointerId) return;
  pullGesture = undefined;
  setInvitation(invitationOpen);
}
roller.addEventListener('pointercancel', cancelPull);
roller.addEventListener('lostpointercapture', cancelPull);

const weddingEvent = qs('#vivahEvent');
const weddingStart = qs('#ceremonyTime').dateTime;
weddingEvent.dataset.start = weddingStart;

function calendarTimestamp(date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, '');
}

function openCalendar(eventCard) {
  const start = new Date(eventCard.dataset.start);
  // Google Calendar requires an end time for timed events.
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${eventCard.dataset.event} · Bhavesh & Vishwa`,
    dates: `${calendarTimestamp(start)}/${calendarTimestamp(end)}`,
    details: 'Wedding celebration for Bhavesh and Vishwa. Only the start time is confirmed.',
    location: eventCard.dataset.location,
  });
  window.open(`https://calendar.google.com/calendar/render?${params}`, '_blank', 'noopener');
}

qs('.add-calendar').addEventListener('click', () => openCalendar(weddingEvent));
qsa('.add-event').forEach(button => {
  button.addEventListener('click', () => openCalendar(button.closest('.event-card')));
});

const carousel = qs('#eventCarousel');
const viewport = qs('.carousel-viewport', carousel);
const cards = qsa('.event-card', carousel);
const dots = qs('.carousel-dots', carousel);
const previous = qs('.prev', carousel);
const next = qs('.next', carousel);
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
  viewport.scrollBy({ left: cardDistance(card), behavior: motionPreference.matches ? 'instant' : 'smooth' });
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

const message = qs('#storyMessage');
const messageWords = message.textContent.trim().split(/\s+/).map(word => {
  const span = document.createElement('span');
  span.className = 'word';
  span.textContent = word;
  return span;
});
message.replaceChildren(...messageWords.flatMap(word => [word, ' ']));
let messageFrame;
let highlightedWords = 0;
function fillMessage() {
  messageFrame = undefined;
  const bounds = message.getBoundingClientRect();
  const progress = Math.max(0, Math.min(1, (innerHeight * .9 - bounds.top) / (innerHeight * .58 + bounds.height)));
  const count = motionPreference.matches ? messageWords.length : Math.floor(progress * messageWords.length);
  for (let i = Math.min(count, highlightedWords); i < Math.max(count, highlightedWords); i += 1) {
    messageWords[i].classList.toggle('filled', i < count);
  }
  highlightedWords = count;
}
function scheduleMessage() {
  messageFrame ??= requestAnimationFrame(fillMessage);
}
addEventListener('scroll', scheduleMessage, { passive: true });
addEventListener('resize', scheduleMessage);
motionPreference.addEventListener('change', scheduleMessage);
fillMessage();

const target=new Date(weddingStart);function updateCountdown(){const diff=Math.max(0,target-Date.now());const days=Math.floor(diff/86400000);const hours=Math.floor(diff/3600000)%24;const mins=Math.floor(diff/60000)%60;const vals=[days,hours,mins].map(v=>String(v).padStart(2,'0'));qsa('#countdown strong').forEach((el,i)=>el.textContent=vals[i]);qs('#miniCountdown').textContent=`${days} days · ${hours} hrs · ${mins} min`};updateCountdown();setInterval(updateCountdown,30000);

// Set the confirmed WhatsApp number with country code and digits only.
const rsvpNumber = '917383335024';
const form = qs('#rsvpForm');
const rsvpButton = qs('#rsvpButton');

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

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (!motionPreference.matches) entry.target.classList.add('visible');
    observer.unobserve(entry.target);
  }
}, { threshold: .1 });
qsa('.reveal').forEach(element => observer.observe(element));

const canvas = qs('#snow');
const ctx = canvas.getContext('2d');
let flakes = [];
let snowFrame;
let previousFrame;

function sizeSnow() {
  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  ctx.setTransform(density, 0, 0, density, 0, 0);
  flakes = Array.from({ length: Math.min(140, Math.floor(innerWidth * innerHeight / 8500)) }, () => ({
    x: Math.random() * innerWidth,
    y: Math.random() * innerHeight,
    radius: Math.random() * 1.6 + .45,
    speed: Math.random() * 34 + 10,
    drift: Math.random() * 18 - 9,
  }));
}

function snow(time) {
  const seconds = previousFrame === undefined ? 0 : Math.min((time - previousFrame) / 1000, .05);
  previousFrame = time;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.fillStyle = 'rgba(255,255,255,.68)';
  ctx.beginPath();
  for (const flake of flakes) {
    flake.y += flake.speed * seconds;
    flake.x += flake.drift * seconds;
    if (flake.y > innerHeight + 4) {
      flake.y = -4;
      flake.x = Math.random() * innerWidth;
    }
    if (flake.x > innerWidth + 4) flake.x = -4;
    if (flake.x < -4) flake.x = innerWidth + 4;
    ctx.moveTo(flake.x + flake.radius, flake.y);
    ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
  }
  ctx.fill();
  snowFrame = requestAnimationFrame(snow);
}

function syncSnow() {
  cancelAnimationFrame(snowFrame);
  previousFrame = undefined;
  if (document.hidden || motionPreference.matches) return;
  sizeSnow();
  snowFrame = requestAnimationFrame(snow);
}
if (ctx) {
  addEventListener('resize', syncSnow);
  document.addEventListener('visibilitychange', syncSnow);
  motionPreference.addEventListener('change', syncSnow);
  syncSnow();
}
