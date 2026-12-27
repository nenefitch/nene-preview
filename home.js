const menu = document.querySelector('#menu');
const links = document.querySelector('#links');
const mast = document.querySelector('.mast');
let lastY = Math.max(0, window.scrollY);
function trackHeader() {
  // Ignore elastic overscroll and small changes of direction on touchscreens.
  const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - innerHeight));
  const atTop = y < 24;
  mast.classList.toggle('solid', !atTop);
  if (atTop || menu.getAttribute('aria-expanded') === 'true' || y < lastY - 6) {
    mast.classList.remove('away');
  } else if (y > 110 && y > lastY + 6) {
    mast.classList.add('away');
  } else if (Math.abs(y - lastY) <= 6) {
    return;
  }
  lastY = y;
}
window.addEventListener('scroll', trackHeader, {passive:true});
window.addEventListener('pageshow', trackHeader);
mast.addEventListener('focusin', () => mast.classList.remove('away'));
trackHeader();

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (event.target !== menu && !links.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));

// Inset the white page as its bottom enters the viewport, without reflowing the text.
const paper = document.querySelector('.paper');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Leave the glass poster in place if playback is unavailable.
const ribbon = document.getElementById('ribbon');
const motion = document.getElementById('motion');
let wantsMotion = !reduced.matches;
let inView = ribbon.closest('.intro').getBoundingClientRect().bottom > 0;
function showPlayback() {
  motion.hidden = Boolean(ribbon.error);
  motion.classList.toggle('paused', ribbon.paused);
  motion.setAttribute('aria-label', ribbon.paused ? 'Play background video' : 'Pause background video');
  ribbon.parentElement.classList.toggle('playing', !ribbon.paused);
}
function updatePlayback() {
  ribbon.autoplay = wantsMotion && inView && !document.hidden;
  if (ribbon.autoplay) {
    ribbon.play().catch(showPlayback);
  } else {
    ribbon.pause();
  }
  showPlayback();
}
ribbon.autoplay = false; // Take over from native autoplay to honour reduced motion and pause.
ribbon.muted = true;
for (const type of ['play', 'pause', 'error']) ribbon.addEventListener(type, showPlayback);
motion.addEventListener('click', () => {
  wantsMotion = ribbon.paused;
  updatePlayback();
});
reduced.addEventListener('change', () => {
  wantsMotion = !reduced.matches;
  updatePlayback();
});
document.addEventListener('visibilitychange', updatePlayback);
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  updatePlayback();
}).observe(ribbon.closest('.intro'));
updatePlayback();
let previousPull = 0;
function revealContact() {
  const distance = innerHeight - paper.getBoundingClientRect().bottom;
  const t = reduced.matches ? 0 : Math.min(1, Math.max(0, distance / (innerHeight * .66)));
  const pull = t * t * (3 - 2 * t);
  if (pull !== previousPull) {
    paper.style.setProperty('--pull', pull);
    previousPull = pull;
  }
}
window.addEventListener('scroll', revealContact, {passive:true});
window.addEventListener('resize', revealContact);
window.addEventListener('pageshow', revealContact);
reduced.addEventListener('change', revealContact);
new ResizeObserver(revealContact).observe(paper);
revealContact();

// Local draft only: no submission endpoint, URL parameters, or storage.
const enquiry = document.querySelector('#enquiry');
const fields = enquiry.querySelector('.fields');
const draft = enquiry.querySelector('#draft');
const review = enquiry.querySelector('#review');
const edit = enquiry.querySelector('#edit');
const question = enquiry.querySelector('#question');
question.addEventListener('input', () => question.setCustomValidity(''));
enquiry.addEventListener('submit', event => {
  event.preventDefault();
  if (!question.value.trim()) {
    question.setCustomValidity('Please enter a short message.');
    question.reportValidity();
    return;
  }
  draft.querySelector('#draft-from').textContent = ['person','organisation','reply']
    .map(id => document.getElementById(id).value.trim()).filter(Boolean).join(' · ');
  draft.querySelector('#draft-message').textContent = question.value.trim();
  fields.hidden = review.hidden = true;
  draft.hidden = edit.hidden = false;
  draft.focus();
});
edit.addEventListener('click', () => {
  draft.hidden = edit.hidden = true;
  fields.hidden = review.hidden = false;
  question.focus();
});

const tabs = [...document.querySelectorAll('[role=tab]')];
function activate(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => activate(tab));
  tab.addEventListener('keydown', event => {
    const index = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    activate(tabs[index]);
    tabs[index].focus();
  });
});

// Set the destination state before the browser follows the footer anchor.
for (const link of document.querySelectorAll('.directory a')) {
  link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (target instanceof HTMLDetailsElement) target.open = true;
    if (link.dataset.view) activate(document.getElementById(link.dataset.view));
  });
}
for (const button of document.querySelectorAll('.foot-links [aria-controls]')) {
  const notice = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => notice.showModal());
}

// The visual pointer never intercepts clicks. CSS handles hover changes while scrolling.
const mouseMode = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
const pointer = document.createElement('span');
pointer.className = 'nene-pointer';
pointer.setAttribute('aria-hidden', 'true');
document.body.append(pointer);
function restorePointer() {
  document.body.classList.remove('dot-active');
}
function positionPointer(event) {
  if (!mouseMode.matches || event.pointerType !== 'mouse') return restorePointer();
  pointer.style.transform = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
  document.body.classList.add('dot-active');
}
document.addEventListener('pointermove', positionPointer, {passive:true});
document.addEventListener('pointerdown', positionPointer, {passive:true});
document.documentElement.addEventListener('pointerleave', restorePointer);
document.addEventListener('pointercancel', restorePointer);
document.addEventListener('visibilitychange', restorePointer);
document.addEventListener('keydown', restorePointer);
window.addEventListener('blur', restorePointer);
mouseMode.addEventListener('change', restorePointer);
