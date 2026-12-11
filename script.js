// =========================================
// Dolce Drip — small interactions
// =========================================

// 1) Marquee: copy each band's text so it loops without a gap.
//    The CSS moves the track by -50%, so it needs an even number of copies.
document.querySelectorAll('.track').forEach((track) => {
  const chunk = track.querySelector('.chunk');
  for (let i = 0; i < 3; i++) {
    const copy = chunk.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.appendChild(copy);
  }
});

// 1b) Scroll scoop: split the cone apart, then rebuild it while scrolling.
//     progress 0 → 1 across the section; spread = 0 (whole) → 1 (apart) → 0 (whole).
const scoopSection = document.getElementById('scoopScroll');
const scoopStage = document.getElementById('scoopStage');
const scoopBar = document.getElementById('scoopBar');
let scoopTicking = false;

function updateScoop() {
  const rect = scoopSection.getBoundingClientRect();
  const travel = scoopSection.offsetHeight - window.innerHeight;
  const progress = Math.min(1, Math.max(0, -rect.top / travel));
  // hold the cone whole for the first and last 12% of the scroll
  const t = Math.min(1, Math.max(0, (progress - 0.12) / 0.76));
  const spread = Math.sin(Math.PI * t);
  const eased = spread * spread * (3 - 2 * spread); // smoothstep
  scoopStage.style.setProperty('--s', eased.toFixed(4));
  scoopBar.style.width = (progress * 100).toFixed(1) + '%';
  scoopTicking = false;
}
window.addEventListener('scroll', () => {
  if (!scoopTicking) { scoopTicking = true; requestAnimationFrame(updateScoop); }
}, { passive: true });
window.addEventListener('resize', updateScoop);
updateScoop();

// 1c) Flavor wheel: cones sit on a big circle that turns as you scroll.
//     The cone at the top of the circle is the "active" one.
const wheelSection = document.getElementById('wheelSection');
const wheelStage = document.getElementById('wheelStage');
const wheelDisc = document.getElementById('wheelDisc');
const wheelCta = document.getElementById('wheelCta');
const wheelCaption = wheelStage.querySelector('.wheel-caption');
const wheelName = document.getElementById('wheelName');
const wheelDesc = document.getElementById('wheelDesc');
const wheelPrice = document.getElementById('wheelPrice');
const cones = [...document.querySelectorAll('#pints .pint')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let wheelTarget = 0;   // where the scroll says the wheel should be (0 … cones-1)
let wheelPos = 0;      // where it is now (eases toward the target)
let activeIndex = -1;

function wheelScrollTarget() {
  const rect = wheelSection.getBoundingClientRect();
  const travel = wheelSection.offsetHeight - window.innerHeight;
  const progress = Math.min(1, Math.max(0, -rect.top / travel));
  wheelTarget = progress * (cones.length - 1);
}

function renderWheel(time) {
  const W = wheelStage.clientWidth;
  const H = wheelStage.clientHeight;
  const R = Math.max(W * 0.62, H * 0.95);          // wheel radius
  const cx = W / 2;
  const cy = H * 0.47 + R;                         // circle center, far below the screen
  const spacing = Math.min(Math.max(W * 0.3, 170), 460);
  const step = spacing / R;                        // angle between cones (radians)

  wheelPos += (wheelTarget - wheelPos) * (reduceMotion ? 1 : 0.09);

  // big disc under the cones
  const discSize = R * 1.56;
  wheelDisc.style.width = discSize + 'px';
  wheelDisc.style.transform =
    `translate(-50%, 0) translateY(${cy - discSize / 2}px) rotate(${-wheelPos * step * 57.3 * 1.4}deg)`;

  cones.forEach((cone, i) => {
    const a = (i - wheelPos) * step;               // this cone's angle from the top
    const dist = Math.abs(i - wheelPos);           // 0 = active
    const x = cx + R * Math.sin(a);
    const y = cy - R * Math.cos(a);
    const scale = 1 - Math.min(dist, 1.5) * 0.18;
    const bob = reduceMotion ? 0 : Math.sin(time / 700 + i * 1.7) * 8;
    const tilt = a * 57.3 + (reduceMotion ? 0 : Math.sin(time / 900 + i) * 2);
    cone.style.transform =
      `translate(${x}px, ${y + bob}px) translate(-50%, -50%) rotate(${tilt}deg) scale(${scale})`;
    cone.style.opacity = dist > 2.2 ? 0 : 1;
    cone.style.zIndex = String(10 - Math.round(dist * 2));
  });

  // active cone → caption + "discover" pill
  const nearest = Math.round(wheelPos);
  const settle = 1 - Math.min(1, Math.abs(wheelPos - nearest) * 3);
  if (nearest !== activeIndex) {
    activeIndex = nearest;
    wheelCaption.classList.add('swap');
    setTimeout(() => {
      wheelName.textContent = cones[nearest].dataset.name;
      wheelDesc.textContent = cones[nearest].dataset.desc;
      wheelPrice.textContent = cones[nearest].dataset.price;
      wheelCaption.classList.remove('swap');
    }, 180);
  }
  const coneH = cones[0].offsetHeight || 400;
  if (W < 640) {
    // phones: center the pill just under the active cone
    wheelCta.style.transform = `translate(${cx - wheelCta.offsetWidth / 2}px, ${H * 0.47 + coneH * 0.5 + 16}px)`;
  } else {
    wheelCta.style.transform = `translate(${cx + coneH * 0.12}px, ${H * 0.47 - coneH * 0.28}px)`;
  }
  wheelCta.style.left = '0';
  wheelCta.style.opacity = settle;
  wheelCta.style.pointerEvents = settle > 0.5 ? 'auto' : 'none';

  requestAnimationFrame(renderWheel);
}

window.addEventListener('scroll', wheelScrollTarget, { passive: true });
window.addEventListener('resize', wheelScrollTarget);
wheelScrollTarget();
requestAnimationFrame(renderWheel);

// 2) Toast message helper
const toast = document.getElementById('toast');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

// 3) "Add scoop" buttons + cart counter in the header
const cartCount = document.getElementById('cartCount');
let scoops = 0;
document.querySelectorAll('.add-scoop').forEach((button) => {
  button.addEventListener('click', () => {
    const flavor = button.closest('.card').querySelector('h3').textContent;
    scoops++;
    cartCount.textContent = scoops;
    cartCount.hidden = false;
    showToast(`${flavor} added! 🍦`);
  });
});

// 4) Newsletter form (front-end only — connect it to your backend later)
const form = document.getElementById('newsletter');
const formMsg = document.getElementById('formMsg');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const email = form.email.value.trim();
  formMsg.textContent = `Thanks! We'll send new flavors to ${email}.`;
  form.reset();
});
