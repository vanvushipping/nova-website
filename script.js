/* script.js
   Handles nav toggle, theme toggle, contact form validation + simulated submit,
   and some small UI niceties (save draft, set year).
*/

(() => {
  // Elements
  const navToggle = document.getElementById('nav-toggle');
  const navList = document.getElementById('nav-list');
  const themeToggle = document.getElementById('theme-toggle');
  const contactForm = document.getElementById('contact-form');
  const saveDraft = document.getElementById('save-draft');
  const formStatus = document.getElementById('form-status');
  const yearEl = document.getElementById('year');

  // Init
  yearEl.textContent = new Date().getFullYear();

  // accessible nav toggle
  navToggle.addEventListener('click', () => {
    const expanded = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!expanded));
    navList.classList.toggle('open');
  });

  // Close nav when clicking outside (mobile)
  document.addEventListener('click', (e) => {
    if (!navList.classList.contains('open')) return;
    const target = e.target;
    if (!navList.contains(target) && !navToggle.contains(target)) {
      navList.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Theme toggle (persisted in localStorage)
  const themeKey = 'nova-theme';
  function getSavedTheme(){
    try{
      return localStorage.getItem(themeKey);
    }catch(e){
      return null;
    }
  }
  function applyTheme(theme){
    const root = document.documentElement;
    if(theme === 'dark'){
      root.classList.add('dark');
      document.body.classList.add('dark');
      document.body.classList.remove('light');
      themeToggle.textContent = '☀️';
      themeToggle.setAttribute('aria-pressed','true');
    }else{
      root.classList.remove('dark');
      document.body.classList.remove('dark');
      document.body.classList.add('light');
      themeToggle.textContent = '🌙';
      themeToggle.setAttribute('aria-pressed','false');
    }
  }
  const saved = getSavedTheme();
  if(saved) applyTheme(saved);
  else {
    // default to system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  themeToggle.addEventListener('click', () => {
    const isDark = document.body.classList.contains('dark');
    const next = isDark ? 'light' : 'dark';
    try{ localStorage.setItem(themeKey, next); } catch(e){}
    applyTheme(next);
  });

  // Small animation kick for hero heading if not reduced motion
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    window.requestAnimationFrame(() => {
      const h = document.getElementById('hero-heading');
      if (h) h.classList.add('animate');
    });
  }

  /* ---------- Contact form logic ----------
     - Client-side validation (HTML5 + custom messages)
     - Save draft to localStorage
     - Simulated send (no external endpoint) — shows success/failure states
  */

  const draftKey = 'nova-contact-draft';

  // Restore draft if present
  (function restoreDraft(){
    try{
      const raw = localStorage.getItem(draftKey);
      if(!raw) return;
      const data = JSON.parse(raw);
      if(data.name) document.getElementById('name').value = data.name;
      if(data.email) document.getElementById('email').value = data.email;
      if(data.message) document.getElementById('message').value = data.message;
    }catch(e){
      // ignore parse errors
    }
  })();

  // Field validation helpers
  function setFieldError(input, msg){
    const row = input.closest('.row');
    const err = row.querySelector('.field-error');
    if(msg){
      err.textContent = msg;
      input.setAttribute('aria-invalid','true');
    }else{
      err.textContent = '';
      input.removeAttribute('aria-invalid');
    }
  }

  function validateField(input){
    const name = input.name;
    if(!input.checkValidity()){
      if(input.validity.valueMissing) return 'This field is required';
      if(input.validity.typeMismatch) return 'Please enter a valid value';
      if(input.validity.tooShort) return `Please use at least ${input.minLength} characters`;
      return 'Invalid value';
    }
    return '';
  }

  // On input, live-validate
  contactForm.addEventListener('input', (e) => {
    if(!e.target.matches('input, textarea')) return;
    const msg = validateField(e.target);
    setFieldError(e.target, msg);
  });

  // Save draft event
  saveDraft.addEventListener('click', () => {
    const data = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      message: document.getElementById('message').value.trim(),
      savedAt: new Date().toISOString()
    };
    try{
      localStorage.setItem(draftKey, JSON.stringify(data));
      showStatus('Draft saved locally ✔️', false, 3000);
    }catch(e){
      showStatus('Unable to save draft — storage unavailable', true, 4000);
    }
  });

  // Form submit — simulated
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validate all fields
    const inputs = contactForm.querySelectorAll('input,textarea');
    let ok = true;
    inputs.forEach(inp => {
      const msg = validateField(inp);
      setFieldError(inp, msg);
      if(msg) ok = false;
    });
    if(!ok){
      showStatus('Please fix the highlighted fields and try again', true, 4000);
      return;
    }

    // Build payload
    const payload = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      message: document.getElementById('message').value.trim(),
      timestamp: new Date().toISOString()
    };

    // Disable form
    const btn = contactForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending...';

    // Simulate network latency and response
    try{
      await fakeSend(payload); // returns after simulated delay
      showStatus('Message sent — we will be in touch soon. ✔️', false, 6000);
      contactForm.reset();
      try{ localStorage.removeItem(draftKey); } catch(e){}
    }catch(err){
      showStatus('Failed to send message. Please try again later.', true, 6000);
    }finally{
      btn.disabled = false;
      btn.textContent = 'Send message';
    }
  });

  // Simulates sending to a server — keeps everything local / private
  function fakeSend(payload){
    return new Promise((resolve, reject) => {
      // Simulate a network call with random success
      const delay = 900 + Math.floor(Math.random() * 1200);
      setTimeout(() => {
        const success = Math.random() > 0.08; // ~92% success
        if(success) resolve({status: 'ok', payload});
        else reject(new Error('simulated network error'));
      }, delay);
    });
  }

  // Show transient status in accessible region
  let statusTimer = null;
  function showStatus(msg, isError = false, timeout = 4000){
    if(statusTimer) clearTimeout(statusTimer);
    formStatus.hidden = false;
    formStatus.textContent = msg;
    formStatus.style.color = isError ? '#c92a2a' : 'var(--muted)';
    formStatus.style.fontWeight = '600';
    statusTimer = setTimeout(() => {
      formStatus.hidden = true;
      formStatus.textContent = '';
    }, timeout);
  }

  // Close mobile nav on anchored link click
  const navLinks = document.querySelectorAll('.nav-list a');
  navLinks.forEach(a => {
    a.addEventListener('click', () => {
      if(navList.classList.contains('open')){
        navList.classList.remove('open');
        navToggle.setAttribute('aria-expanded','false');
      }
    });
  });

})();
