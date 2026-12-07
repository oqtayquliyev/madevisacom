// Interactive enhancements for the redesigned Job Posting page (Features 1–4):
// - Feature 1: Boarding pass tear-off stub micro-animation on Apply click
// - Feature 2: One-time visa sponsorship ink stamp reveal
// - Feature 3: Salary Orb Yearly / Monthly (before tax) toggle

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Feature 1: Boarding Pass Tear-Off Stub Animation
const stub = document.querySelector<HTMLElement>('[data-bp-stub]');
const tearTriggers = document.querySelectorAll<HTMLElement>('[data-tear-trigger]');
if (stub && tearTriggers.length && !reducedMotion) {
  let resetTimer: number | undefined;
  tearTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      stub.classList.remove('is-torn');
      void stub.offsetWidth;
      stub.classList.add('is-torn');
      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => stub.classList.remove('is-torn'), 2400);
    });
  });
}

// Feature 2: Ensure Visa Stamp lands cleanly once when visible
const stamp = document.querySelector<HTMLElement>('.jd-visa-stamp');
if (stamp) {
  if (reducedMotion) {
    stamp.classList.add('is-stamped');
  } else {
    requestAnimationFrame(() => {
      window.setTimeout(() => stamp.classList.add('is-stamped'), 220);
    });
  }
}

// Feature 3: Salary Orb Yearly / Monthly Toggle (Before Tax)
const salarySwitch = document.querySelector<HTMLElement>('[data-salary-switch]');
const salaryValue = document.querySelector<HTMLElement>('[data-salary-value]');
const salarySub = document.querySelector<HTMLElement>('[data-salary-sub]');

if (salarySwitch && salaryValue) {
  const buttons = salarySwitch.querySelectorAll<HTMLButtonElement>('[data-period]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const period = btn.dataset.period === 'monthly' ? 'monthly' : 'yearly';
      const nextText = period === 'monthly' ? salaryValue.dataset.monthly : salaryValue.dataset.yearly;
      if (!nextText) return;

      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('on', active);
        b.setAttribute('aria-pressed', String(active));
      });

      if (!reducedMotion) {
        salaryValue.classList.remove('is-swapping');
        void salaryValue.offsetWidth;
        salaryValue.classList.add('is-swapping');
      }
      salaryValue.textContent = nextText;

      if (salarySub) {
        const nextSub = period === 'monthly' ? salarySub.dataset.monthlySub : salarySub.dataset.yearlySub;
        if (nextSub) salarySub.textContent = nextSub;
      }
    });
  });
}
