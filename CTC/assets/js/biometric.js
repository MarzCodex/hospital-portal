/* ============================================================
   BIOMETRIC REGISTRATION / VERIFICATION — INTERACTIONS
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- Element refs ---------- */
  const dobInput   = document.getElementById("dob");
  const ageInput   = document.getElementById("age");
  const fpBtn      = document.getElementById("btnFingerprint");
  const searchBtn  = document.getElementById("btnSearch");
  const saveBtn    = document.getElementById("btnSave");
  const deleteBtn  = document.getElementById("btnDelete");
  const toast      = document.getElementById("toast");
  const toastMsg   = document.getElementById("toastMsg");

  /* ---------- Toast helper ---------- */
  let toastTimer;
  function showToast(message, type = "success") {
    toastMsg.textContent = message;
    toast.classList.toggle("error", type === "error");
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  /* ---------- DOB ↔ Age auto-sync ---------- */
  function ageFromDob(dobStr) {
    if (!dobStr) return "";
    const dob = new Date(dobStr);
    if (isNaN(dob)) return "";
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age >= 0 && age < 130 ? age : "";
  }

  function dobFromAge(age) {
    const n = parseInt(age, 10);
    if (isNaN(n) || n < 0 || n > 120) return "";
    const today = new Date();
    const year = today.getFullYear() - n;
    // Use Jan 1 as a placeholder — user can refine
    return `${year}-01-01`;
  }

  ageInput.addEventListener("input", () => {
    const v = ageInput.value.trim();
    if (v === "") { dobInput.value = ""; return; }
    dobInput.value = dobFromAge(v);
  });

  dobInput.addEventListener("change", () => {
    const age = ageFromDob(dobInput.value);
    if (age !== "") ageInput.value = age;
  });

  /* ---------- Fingerprint button ---------- */
  let fpBusy = false;
  fpBtn.addEventListener("click", () => {
    if (fpBusy) return;
    fpBusy = true;
    const original = fpBtn.innerHTML;
    fpBtn.innerHTML = `<span class="hand">🖐️</span> Scanning…`;
    fpBtn.disabled = true;

    setTimeout(() => {
      fpBtn.innerHTML = original;
      fpBtn.disabled = false;
      fpBusy = false;
      showToast("Fingerprint captured successfully — 2 templates stored.");
      // Optionally populate tables here
    }, 1800);
  });

  /* ---------- Search button ---------- */
  searchBtn.addEventListener("click", () => {
    const patientId = document.getElementById("patientId").value.trim();
    if (!patientId) {
      showToast("Enter a Patient ID to search.", "error");
      document.getElementById("patientId").focus();
      return;
    }
    // Placeholder — replace with API call
    showToast(`Searching for patient ${patientId}…`);
  });

  /* ---------- Save ---------- */
  saveBtn.addEventListener("click", () => {
    // Basic validation example
    const required = ["patientId", "firstName", "lastName"];
    for (const id of required) {
      const el = document.getElementById(id);
      if (!el.value.trim()) {
        showToast(`Please fill in: ${el.previousElementSibling?.textContent || id}`, "error");
        el.focus();
        return;
      }
    }
    showToast("Client biometric record saved successfully.");
  });

  /* ---------- Delete ---------- */
  deleteBtn.addEventListener("click", () => {
    if (!confirm("Delete this client's biometric record? This cannot be undone.")) return;
    showToast("Record deleted.");
    // Optionally clear form + tables
  });

  /* ---------- Demo: add a row to a table ---------- */
  document.querySelectorAll("[data-add-row]").forEach(btn => {
    btn.addEventListener("click", () => {
      const tableId = btn.dataset.addRow;
      const tbody   = document.querySelector(`#${tableId} tbody`);
      const empty   = tbody.querySelector(".empty-row");
      if (empty) empty.remove();

      const tr = document.createElement("tr");
      if (tableId === "uniqueIdTable") {
        tr.innerHTML = `
          <td class="id-col">NIDA-${Math.floor(Math.random()*900000+100000)}</td>
          <td>National ID</td>
          <td>${new Date().toLocaleDateString()}</td>`;
      } else {
        tr.innerHTML = `
          <td>CTC-01</td>
          <td class="id-col">SP-${Math.floor(Math.random()*9000+1000)}</td>`;
      }
      tbody.appendChild(tr);
    });
  });
});