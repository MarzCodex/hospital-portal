document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const F = ["icon", "accent", "label", "title", "highlight", "text"];
  let slides = SlideStore.load(), editing = -1;
  const currentUser = document.querySelector(".user-chip span").textContent.trim();
  const read = () => ({
    ...Object.fromEntries(F.map(f => [f, $(f).value.trim()])),
    bullets: [1, 2, 3].map(n => $("b" + n).value.trim()).filter(Boolean),
    active: $("active").checked,
    updatedBy: currentUser
  });
  function preview() {
    const node = SlideStore.build(read());
    node.classList.add("is-active");
    $("pv").replaceChildren(node);
    $("pvBox").dataset.accent = node.dataset.accent;
  }
  function toast(msg, bad) {
    $("toastMsg").textContent = msg;
    $("toast").className = "toast show" + (bad ? " error" : "");
    setTimeout(() => $("toast").classList.remove("show"), 2800);
  }
  function commit(next, msg) {
    if (!SlideStore.save(next)) return toast("Could not save. Browser storage is full or blocked.", true);
    slides = next; list(); toast(msg);
  }
  function reset() { editing = -1; $("form").reset(); $("formTitle").textContent = "Add slide"; preview(); }
  function edit(i) {
    editing = i;
    const s = slides[i];
    F.forEach(f => $(f).value = s[f] || "");
    [1, 2, 3].forEach(n => $("b" + n).value = (s.bullets || [])[n - 1] || "");
    $("active").checked = s.active !== false;
    $("formTitle").textContent = "Edit slide";
    preview(); $("title").focus();
  }
  function move(i, d) {
  const n = [...slides];
  [n[i], n[i + d]] = [n[i + d], n[i]];
  n[i + d] = { ...n[i + d], updatedBy: currentUser };  // new line
  reset(); commit(n, "Order updated.");
}
  function list() {
    $("rows").replaceChildren(...slides.map((s, i) => {
      const tr = document.createElement("tr");
      [i + 1, s.title, s.accent, s.active !== false ? "Active" : "Hidden"].forEach(v => tr.insertCell().textContent = v);
      const cell = tr.insertCell();
      [["↑", "Move up", () => move(i, -1), i === 0],
       ["↓", "Move down", () => move(i, 1), i === slides.length - 1],
       ["Edit", "Edit", () => edit(i)],
       ["Remove", "Remove", () => {
         if (!confirm(`Remove "${s.title}"?`)) return;
         reset(); commit(slides.filter((_, x) => x !== i), "Slide removed.");
       }]].forEach(([text, label, fn, off]) => {
        const b = Object.assign(document.createElement("button"), { type: "button", className: "btn-mini", textContent: text, title: label, disabled: !!off });
        b.onclick = fn; cell.append(b, " ");
      });
      tr.insertCell().textContent = s.updatedBy || "—";
      return tr;
    }));
    $("empty").hidden = slides.length > 0;
  }
  $("form").addEventListener("input", preview);
  $("form").addEventListener("submit", e => {
    e.preventDefault();
    const s = read();
    if (!s.title) return toast("Enter a slide title.", true);
    s.updatedBy = currentUser;
    const next = [...slides];
    if (editing < 0) next.push(s); else next[editing] = s;
    commit(next, "Slide saved.");
    if (slides === next) reset();
  });
  $("cancel").onclick = reset;
  list(); preview();
});
