/* ============================================================
   LOGIN PAGE — INTERACTIONS + SLIDESHOW ENGINE
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

  /* ==========================================================
     1. SLIDESHOW ENGINE
     ========================================================== */
  const SLIDE_DURATION = 6000;          // ms per slide
  const brandPanel     = document.getElementById("brandPanel");
  // Merge: hard-coded fallback slide first, then saved active slides
  const track = document.getElementById("slidesTrack");
  SlideStore.load().filter(s => s.active !== false).forEach(s => track.append(SlideStore.build(s)));
  const slides         = Array.from(document.querySelectorAll(".slide"));
  const dotsWrap       = document.getElementById("slideDots");
  const progressBar    = document.getElementById("slideProgressBar");
  const prevBtn        = document.getElementById("slidePrev");
  const nextBtn        = document.getElementById("slideNext");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let current       = 0;
  let elapsed       = 0;
  let tickTimer     = null;
  let isPaused      = false;

  /* Build dots */
  slides.forEach((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
    if (i === 0) dot.classList.add("is-active");
    dot.addEventListener("click", () => goTo(i, true));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  /* Apply accent + active classes */
  function render() {
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === current);
      slide.setAttribute("aria-hidden", i === current ? "false" : "true");
    });
    dots.forEach((dot, i) => dot.classList.toggle("is-active", i === current));

    const accent = slides[current].dataset.accent || "green";
    brandPanel.setAttribute("data-accent", accent);
  }

  function goTo(index, resetTimer = true) {
    if ((index + slides.length) % slides.length === current) return;
    slides[current].classList.add("is-leaving");
    setTimeout(() => slides[current].classList.remove("is-leaving"), 520);

    current = (index + slides.length) % slides.length;
    elapsed = 0;
    render();
    if (resetTimer) startProgress();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  /* Progress ticker (100ms) */
  function startProgress() {
    clearInterval(tickTimer);
    if (reducedMotion) {
      progressBar.style.width = "100%";
      return;
    }
    progressBar.style.width = "0%";
    tickTimer = setInterval(() => {
      if (isPaused) return;
      elapsed += 100;
      const pct = Math.min((elapsed / SLIDE_DURATION) * 100, 100);
      progressBar.style.width = pct + "%";
      if (elapsed >= SLIDE_DURATION) {
        elapsed = 0;
        next();
      }
    }, 100);
  }

  /* Pause on hover / focus */
  function pause()  { isPaused = true;  brandPanel.classList.add("is-paused"); }
  function resume() { isPaused = false; brandPanel.classList.remove("is-paused"); }

  brandPanel.addEventListener("mouseenter", pause);
  brandPanel.addEventListener("mouseleave", resume);
  brandPanel.addEventListener("focusin",  pause);
  brandPanel.addEventListener("focusout", resume);

  /* Manual controls */
  nextBtn.addEventListener("click", () => { elapsed = 0; next(); });
  prevBtn.addEventListener("click", () => { elapsed = 0; prev(); });

  /* Keyboard support */
  brandPanel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { elapsed = 0; next(); }
    if (e.key === "ArrowLeft")  { elapsed = 0; prev(); }
  });

  /* Respect tab visibility — pause when tab hidden */
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause(); else resume();
  });

  /* Initialise */
  render();
  startProgress();

  /* ==========================================================
     2. LOGIN FORM INTERACTIONS
     ========================================================== */
  const form       = document.getElementById("loginForm");
  const pwInput    = document.getElementById("password");
  const toggleBtn  = document.getElementById("togglePw");
  const submitBtn  = document.getElementById("loginBtn");
  const alertBox   = document.getElementById("loginAlert");
  const alertMsg   = document.getElementById("loginAlertMsg");
  const usernameEl = document.getElementById("username");

  /* Show / hide password */
  toggleBtn.addEventListener("click", () => {
    const isHidden = pwInput.type === "password";
    pwInput.type = isHidden ? "text" : "password";
    toggleBtn.textContent = isHidden ? "🙈" : "👁️";
    toggleBtn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    pwInput.focus();
  });

  /* Alert helpers */
  function showError(message) {
    alertMsg.textContent = message;
    alertBox.classList.add("show");
    alertBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function clearError() {
    alertBox.classList.remove("show");
    alertMsg.textContent = "";
  }

  form.querySelectorAll("input").forEach(input => {
    input.addEventListener("input", clearError);
  });

  /* Submit */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    clearError();

    const username = usernameEl.value.trim();
    const password = pwInput.value;

    if (!username) { showError("Please enter your username."); usernameEl.focus(); return; }
    if (!password) { showError("Please enter your password."); pwInput.focus(); return; }
    if (password.length < 4) { showError("Password must be at least 4 characters."); pwInput.focus(); return; }

    submitBtn.classList.add("loading");
    submitBtn.disabled = true;
    submitBtn.querySelector(".label").textContent = "Signing in…";

    setTimeout(() => {
      /* Replace with real API call */
      const SUCCESS = true;

      if (SUCCESS) {
        window.location.href = "index.html";
      } else {
        submitBtn.classList.remove("loading");
        submitBtn.disabled = false;
        submitBtn.querySelector(".label").textContent = "Sign In";
        showError("Invalid username or password. Please try again.");
        pwInput.value = "";
        pwInput.focus();
      }
    }, 900);
  });
  
  /* Forgot password: reuse the login alert */
document.querySelector(".forgot-link").addEventListener("click", (e) => {
  e.preventDefault();
  showError("Contact System Administrator at helpdesk@joyfull.org.uk for Account Management Concerns.");
});

  /* Autofocus username */
  usernameEl.focus();
});
