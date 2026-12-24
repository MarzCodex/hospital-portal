/* Login slide store. localStorage for now; DB calls are commented for later. */
const SlideStore = {
  KEY: "ctc.loginSlides",
  load() {
    // DB: make async, await it in callers:
    // return fetch("/api/login-slides").then(r => r.ok ? r.json() : []);
    try {
      const d = JSON.parse(localStorage.getItem(this.KEY));
      return Array.isArray(d) ? d.filter(s => s && typeof s.title === "string") : [];
    } catch { return []; }
  },
  save(list) {
    // DB (server MUST verify the admin role and validate input):
    // return fetch("/api/admin/login-slides", { method: "PUT",
    //   headers: { "Content-Type": "application/json" }, body: JSON.stringify(list) });
    try { localStorage.setItem(this.KEY, JSON.stringify(list)); return true; }
    catch { return false; }
  },
  /* Builds a slide with textContent only, so stored text can never run as HTML */
  build(s) {
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text) n.textContent = text;
      return n;
    };
    const a = el("article", "slide"), h = el("h1"), t = s.title || "", w = s.highlight || "";
    a.dataset.accent = ["green", "gold", "red"].includes(s.accent) ? s.accent : "green";
    const i = w ? t.indexOf(w) : -1;
    if (i < 0) h.textContent = t;
    else h.append(t.slice(0, i), el("em", "", w), t.slice(i + w.length));
    const ul = el("ul", "slide-bullets");
    (Array.isArray(s.bullets) ? s.bullets : []).forEach(b => {
      const li = el("li"); li.append(el("span", "tick", "✓"), " " + b); ul.append(li);
    });
    a.append(el("div", "slide-icon", s.icon), el("span", "kicker", s.label), h, el("p", "", s.text), ul);
    return a;
  }
};
