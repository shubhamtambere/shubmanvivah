// ===== Edit these to customize =====
const CONFIG = {
  weddingDate: "2027-02-02T18:00:00+05:30", // Main wedding, IST
  // Photos for "Glimpses of Us" — put files in a photos/ folder, e.g. ["photos/1.jpg", "photos/2.jpg"].
  // The section stays hidden while this list is empty.
  photos: [],
  // Google Apps Script web-app URL (ends in /exec). RSVPs are saved as rows in your Google Sheet.
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbxHA2l4crHcXYZv-RrKL6wEjzoW4n_eoLAbbGHfZiOeDR0m86jMHMCm75V7Oud5sbKjhA/exec",
  // After saving, guests get an optional "Send wishes on WhatsApp" button to this number.
  rsvpWhatsApp: "918793476680",
};
// ===================================

const $ = (id) => document.getElementById(id);

// ---------- Opening gate + music ----------
const gate = $("gate");
const audio = $("bgm");
const musicBtn = $("music-toggle");
let audioOk = true;
audio.addEventListener("error", () => { audioOk = false; musicBtn.hidden = true; });

function setPlaying(on) {
  musicBtn.classList.toggle("playing", on);
  musicBtn.setAttribute("aria-label", on ? "Pause music" : "Play music");
}
function openGate() {
  if (gate.classList.contains("open")) return;
  gate.classList.add("open");
  document.body.classList.remove("locked");
  if (audioOk) {
    audio.play().then(() => { musicBtn.hidden = false; setPlaying(true); }).catch(() => {});
  }
  petals(40);
}
gate.addEventListener("click", openGate);
gate.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openGate(); }
});
musicBtn.addEventListener("click", () => {
  if (audio.paused) audio.play().then(() => setPlaying(true)).catch(() => {});
  else { audio.pause(); setPlaying(false); }
});

// ---------- Petal shower ----------
const PETAL_COLORS = ["#f0a020", "#e3611c", "#f6c445", "#d9415e", "#f7a1b5"];
function petals(n) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("span");
    p.className = "petal";
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = PETAL_COLORS[i % PETAL_COLORS.length];
    p.style.setProperty("--drift", (Math.random() * 200 - 100) + "px");
    p.style.setProperty("--spin", (Math.random() * 720 - 360) + "deg");
    p.style.animationDuration = 3 + Math.random() * 3 + "s";
    p.style.animationDelay = Math.random() * 1.5 + "s";
    p.addEventListener("animationend", () => p.remove());
    document.body.appendChild(p);
  }
}

// ---------- Surprise ----------
const messages = [
  "Two hearts, one journey 💛",
  "Shubh Vivah! 🪔",
  "Can't wait to celebrate with you!",
  "Bring your dancing shoes for the Sangeet 💃",
];
let msgIdx = 0;
$("surprise").addEventListener("click", () => {
  petals(60);
  $("surprise-msg").textContent = messages[msgIdx++ % messages.length];
});

// ---------- Countdown ----------
const target = new Date(CONFIG.weddingDate).getTime();
const cd = ["days", "hours", "mins", "secs"].map((k) => $("cd-" + k));
function tick() {
  const diff = Math.max(0, target - Date.now());
  [
    Math.floor(diff / 86400000),
    Math.floor(diff / 3600000) % 24,
    Math.floor(diff / 60000) % 60,
    Math.floor(diff / 1000) % 60,
  ].forEach((v, i) => (cd[i].textContent = i ? String(v).padStart(2, "0") : v));
  if (diff === 0) {
    $("countdown").innerHTML = '<p class="surprise-msg">Today is the day! 🎉</p>';
    clearInterval(timer);
  }
}
const timer = setInterval(tick, 1000);
tick();

// ---------- Gallery ----------
if (CONFIG.photos.length) {
  $("gallery-section").hidden = false;
  const slides = $("slides"), dots = $("dots");
  CONFIG.photos.forEach((src, i) => {
    const img = document.createElement("img");
    img.src = src; img.alt = `Shubham and Manvi, photo ${i + 1}`; img.loading = "lazy";
    slides.appendChild(img);
    const d = document.createElement("button");
    d.setAttribute("aria-label", `Go to photo ${i + 1}`);
    d.addEventListener("click", () => go(i));
    dots.appendChild(d);
  });
  const current = () => Math.round(slides.scrollLeft / slides.clientWidth);
  const go = (i) => {
    const n = CONFIG.photos.length;
    slides.scrollTo({ left: ((i + n) % n) * slides.clientWidth, behavior: "smooth" });
  };
  const mark = () => [...dots.children].forEach((d, i) => d.classList.toggle("active", i === current()));
  slides.addEventListener("scroll", () => requestAnimationFrame(mark));
  document.querySelector(".prev").addEventListener("click", () => go(current() - 1));
  document.querySelector(".next").addEventListener("click", () => go(current() + 1));
  mark();
  setInterval(() => { if (!document.hidden) go(current() + 1); }, 5000);
}

// ---------- Scroll reveal ----------
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  }),
  { threshold: 0.15 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// ---------- RSVP ----------
const form = $("rsvp-form");
const err = $("rsvp-error");
let attending = null;
let guests = 1;

form.querySelectorAll(".choice-btn").forEach((b) =>
  b.addEventListener("click", () => {
    attending = b.dataset.value;
    form.querySelectorAll(".choice-btn").forEach((x) => x.classList.toggle("selected", x === b));
    $("guests-row").classList.toggle("hidden", attending === "no");
    err.textContent = "";
  })
);
const setGuests = (n) => { guests = Math.min(10, Math.max(1, n)); $("guest-count").textContent = guests; };
$("minus").addEventListener("click", () => setGuests(guests - 1));
$("plus").addEventListener("click", () => setGuests(guests + 1));

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = form.elements.name.value.trim().slice(0, 100);
  if (!attending) return (err.textContent = "Please choose whether you'll attend.");
  if (!name) return (err.textContent = "Please enter your name.");
  err.textContent = "";

  const data = {
    name,
    attending,
    guests: attending === "yes" ? guests : 0,
    website: form.elements.website.value, // spam trap; real guests leave it empty
  };
  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = "Sending…";

  try {
    if (CONFIG.rsvpEndpoint) {
      // text/plain avoids a CORS preflight, which Apps Script doesn't support
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000); // don't hang forever on slow networks
      const res = await fetch(CONFIG.rsvpEndpoint, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data),
        signal: ctrl.signal,
      }).finally(() => clearTimeout(timer));
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.ok !== true) throw new Error(out.error || "Request failed");
    }
    showThanks(name);
  } catch {
    err.textContent = "Couldn't send your RSVP. Please check your connection and try again.";
    btn.disabled = false;
    btn.textContent = "Confirm";
  }
});

function showThanks(name) {
  const first = name.split(" ")[0];
  form.hidden = true;
  $("rsvp-thanks").hidden = false;
  $("rsvp-thanks-msg").textContent = attending === "yes"
    ? `We can't wait to celebrate with you, ${first}! 🎉`
    : `We'll miss you, ${first} — thank you for your blessings. 💛`;
  if (CONFIG.rsvpWhatsApp) {
    const text = attending === "yes"
      ? `Namaste! This is ${name}. We will joyfully attend Shubham & Manvi's wedding — ${guests} guest(s). 🎉`
      : `Namaste! This is ${name}. Sorry we can't make it to Shubham & Manvi's wedding — sending our blessings! 💛`;
    const wa = $("rsvp-whatsapp");
    wa.href = `https://wa.me/${CONFIG.rsvpWhatsApp}?text=${encodeURIComponent(text)}`;
    wa.hidden = false;
  }
  if (attending === "yes") petals(50);
}


// Preview helper: add #open to the URL to skip the opening screen
if (location.hash === "#open") {
  gate.classList.add("open");
  document.body.classList.remove("locked");
}

// ---------- Hashtag copy ----------
$("hashtag").addEventListener("click", async () => {
  const tag = "#ShubManVivah";
  try {
    await navigator.clipboard.writeText(tag);
    $("hashtag-msg").textContent = "Copied! Use it on your posts 📸";
  } catch {
    $("hashtag-msg").textContent = tag;
  }
  setTimeout(() => ($("hashtag-msg").textContent = ""), 2500);
});
