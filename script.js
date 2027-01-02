/* ==========================================================
   The Jeffrey Hub — Live Pricing, Tonnage & One-Click Orders
   Location: Ebonyi State • Supplying Ebonyi, Enugu & Anambra
   Phone/WhatsApp: 08069812505 (+234 806 981 2505)
   Email: Ukeglobalconcpt@gmail.com
   ========================================================== */

const BUSINESS_NAME = "The Jeffrey Hub";
const PHONE_LOCAL = "08069812505";
const PHONE_WA = "2348069812505";
const BUSINESS_EMAIL = "Ukeglobalconcpt@gmail.com";

// Price per metric ton in Nigerian Naira (₦)
const PRICE_PER_TON = {
  '3/4" Granite Chippings (19 mm)': 17000,
  '1" Granite Chippings (25 mm)': 17000,
  '1/2" Granite Chippings (12 mm)': 17000,
  '3/8" Granite Chippings (10 mm)': 15000,
  'Stone Dust (0–5 mm)': 5500,
  'Hardcore & Quarry Boulders': 17000,
  'Mixed / Multiple Grades': 0,
};

const LOAD_TONS = {
  "10 Tons Tipper": 10,
  "20 Tons Tipper": 20,
  "30 Tons Tipper": 30,
  "40 Tons Trailer": 40,
  "Multiple Trips": 0,
};

// Loose bulk density estimate for crushed granite (~1.55 metric tons per m3)
const GRANITE_TONS_PER_M3 = 1.55;

function formatNaira(amount) {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

(function init() {
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("Copy unavailable — please select manually");
    }
    document.body.removeChild(ta);
  }

  // Sticky header shadow on scroll
  window.addEventListener(
    "scroll",
    () => {
      if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    },
    { passive: true }
  );

  // Mobile nav toggle
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mobileMenu.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // One-click copy phone & email buttons
  document.querySelectorAll("[data-copy-phone]").forEach((btn) => {
    btn.addEventListener("click", () => copyText(PHONE_LOCAL, `Phone copied: ${PHONE_LOCAL}`));
  });
  document.querySelectorAll("[data-copy-email]").forEach((btn) => {
    btn.addEventListener("click", () => copyText(BUSINESS_EMAIL, `Email copied: ${BUSINESS_EMAIL}`));
  });

  // Catalog filter tabs
  const filterBtns = document.querySelectorAll("[data-filter]");
  const productCards = document.querySelectorAll("[data-category]");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      productCards.forEach((card) => {
        const categories = card.dataset.category.split(" ");
        card.hidden = filter !== "all" && !categories.includes(filter);
      });
    });
  });

  // Form & estimator elements
  const calcGradeSelect = document.getElementById("calc-grade");
  const gradeSelect = document.getElementById("quote-grade");
  const loadSelect = document.getElementById("quote-load");
  const stateSelect = document.getElementById("quote-state");
  const notesInput = document.getElementById("quote-notes");
  const subtotalOut = document.getElementById("quote-subtotal");
  const subtotalNote = document.getElementById("quote-subtotal-note");

  function updateOrderSubtotal() {
    if (!gradeSelect || !loadSelect || !subtotalOut) return;
    const rate = PRICE_PER_TON[gradeSelect.value] || 0;
    const tons = LOAD_TONS[loadSelect.value] || 0;
    if (rate > 0 && tons > 0) {
      subtotalOut.innerHTML = `${formatNaira(rate * tons)} <small>+ haulage</small>`;
      if (subtotalNote) {
        subtotalNote.textContent = `${tons} tons × ${formatNaira(rate)}/ton`;
      }
    } else {
      subtotalOut.innerHTML = `Quote on request <small>+ haulage</small>`;
      if (subtotalNote) {
        subtotalNote.textContent = "Confirm exact grade & tonnage for total";
      }
    }
  }

  // "Estimate" button on any product card selects that grade in both estimator & quote form
  document.querySelectorAll("[data-select-grade]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const g = btn.dataset.selectGrade;
      if (gradeSelect) gradeSelect.value = g;
      if (calcGradeSelect) calcGradeSelect.value = g;
      updateEstimate();
      updateOrderSubtotal();
      const calcSection = document.getElementById("calculator");
      if (calcSection) calcSection.scrollIntoView({ behavior: "smooth" });
    });
  });

  // Interactive Tonnage & Material Cost Estimator
  let unit = "m";
  const unitBtns = document.querySelectorAll("[data-unit]");
  const lengthInput = document.getElementById("calc-length");
  const widthInput = document.getElementById("calc-width");
  const depthInput = document.getElementById("calc-depth");
  const lengthUnitLabel = document.getElementById("length-unit-label");
  const widthUnitLabel = document.getElementById("width-unit-label");
  const volumeOut = document.getElementById("calc-volume");
  const tonsOut = document.getElementById("calc-tons");
  const costOut = document.getElementById("calc-cost");
  const recOut = document.getElementById("calc-rec");
  const applyBtn = document.getElementById("apply-estimate");

  let latestEstimate = { tons: 0, loadLabel: "20 Tons Tipper", volume: 0, cost: 0, grade: '3/4" Granite Chippings (19 mm)' };

  function recommendLoad(tons) {
    if (tons <= 0) return { label: "10 Tons Tipper", text: "Enter your site dimensions for load & price." };
    if (tons <= 10.5) return { label: "10 Tons Tipper", text: "Recommended truck: <strong>1 × 10-ton tipper (6-tyre)</strong>" };
    if (tons <= 21) return { label: "20 Tons Tipper", text: "Recommended truck: <strong>1 × 20-ton tipper (10-tyre)</strong>" };
    if (tons <= 31) return { label: "30 Tons Tipper", text: "Recommended truck: <strong>1 × 30-ton tipper (12-tyre)</strong>" };
    if (tons <= 41) return { label: "40 Tons Trailer", text: "Recommended truck: <strong>1 × 40-ton trailer (articulated)</strong>" };
    const trips = Math.ceil(tons / 40);
    return {
      label: "Multiple Trips",
      text: `Recommended load: <strong>${trips} × 40-ton trailer trips</strong>`,
    };
  }

  function updateEstimate() {
    if (!lengthInput || !widthInput || !depthInput) return;
    const rawL = Math.max(0, parseFloat(lengthInput.value) || 0);
    const rawW = Math.max(0, parseFloat(widthInput.value) || 0);
    const depthMm = Math.max(0, parseFloat(depthInput.value) || 0);
    const grade = calcGradeSelect?.value || '3/4" Granite Chippings (19 mm)';
    const rate = PRICE_PER_TON[grade] || 17000;

    const factor = unit === "ft" ? 0.3048 : 1;
    const volume = rawL * factor * (rawW * factor) * (depthMm / 1000);
    const tons = Math.ceil(volume * GRANITE_TONS_PER_M3 * 1.05);
    const cost = tons * rate;
    const rec = recommendLoad(tons);

    latestEstimate = { volume, tons, loadLabel: rec.label, cost, grade };

    if (volumeOut) volumeOut.innerHTML = `${volume.toFixed(1)} <span>m³</span>`;
    if (tonsOut) tonsOut.innerHTML = `${tons} <span>tons</span>`;
    if (costOut) costOut.innerHTML = `${formatNaira(cost)} <span>material</span>`;
    if (recOut) recOut.innerHTML = rec.text;
  }

  unitBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.unit;
      if (next === unit) return;
      unit = next;
      unitBtns.forEach((b) => b.classList.toggle("active", b === btn));
      const label = unit === "ft" ? "ft" : "m";
      if (lengthUnitLabel) lengthUnitLabel.textContent = label;
      if (widthUnitLabel) widthUnitLabel.textContent = label;
      updateEstimate();
    });
  });

  [lengthInput, widthInput, depthInput, calcGradeSelect].forEach((el) => {
    if (el) el.addEventListener("input", updateEstimate);
  });

  if (gradeSelect) gradeSelect.addEventListener("change", updateOrderSubtotal);
  if (loadSelect) loadSelect.addEventListener("change", updateOrderSubtotal);

  if (applyBtn) {
    applyBtn.addEventListener("click", () => {
      if (latestEstimate.tons <= 0) {
        showToast("Enter valid dimensions first");
        return;
      }
      if (gradeSelect) gradeSelect.value = latestEstimate.grade;
      if (loadSelect) loadSelect.value = latestEstimate.loadLabel;
      updateOrderSubtotal();
      const summary = `Estimated from calculator: ~${latestEstimate.tons} tons (${latestEstimate.volume.toFixed(1)} m³) ≈ ${formatNaira(latestEstimate.cost)} material cost.`;
      if (notesInput) {
        const existing = notesInput.value.trim();
        const cleaned = existing.replace(/^Estimated from calculator:.*(\n|$)/, "").trim();
        notesInput.value = cleaned ? `${summary}\n${cleaned}` : summary;
      }
      showToast(`Applied ~${latestEstimate.tons} tons (${formatNaira(latestEstimate.cost)})`);
      const locationInput = document.getElementById("quote-location");
      if (locationInput) locationInput.focus();
    });
  }

  // Initial calculations
  updateEstimate();
  updateOrderSubtotal();

  // Order message builder (shared by WhatsApp, Email, and SMS copy)
  const quoteForm = document.getElementById("quote-form");
  const statusBox = document.getElementById("quote-status");
  const statusPreview = document.getElementById("quote-preview-text");
  const copyMsgBtn = document.getElementById("copy-quote-msg");
  const emailOrderBtn = document.getElementById("email-order-btn");
  let lastMessage = "";

  function buildMessage() {
    const name = (document.getElementById("quote-name")?.value || "").trim();
    const grade = gradeSelect?.value || '3/4" Granite Chippings (19 mm)';
    const load = loadSelect?.value || "20 Tons Tipper";
    const state = stateSelect?.value || "Ebonyi State";
    const location = (document.getElementById("quote-location")?.value || "").trim();
    const when = (document.getElementById("quote-date")?.value || "").trim();
    const notes = (notesInput?.value || "").trim();

    const rate = PRICE_PER_TON[grade] || 0;
    const tons = LOAD_TONS[load] || 0;

    const lines = [
      `Hello ${BUSINESS_NAME}, I would like to place an order:`,
      ``,
      `• Material: ${grade}${rate ? ` (${formatNaira(rate)}/ton)` : ""}`,
      `• Load Size: ${load}`,
    ];
    if (rate > 0 && tons > 0) {
      lines.push(`• Est. Material Subtotal: ${formatNaira(rate * tons)} (+ haulage)`);
    }
    lines.push(`• Delivery State: ${state}`);
    if (location) lines.push(`• Site Landmark: ${location}`);
    if (when) lines.push(`• Needed Date: ${when}`);
    if (name) lines.push(`• Name: ${name}`);
    if (notes) lines.push(`• Notes: ${notes}`);
    lines.push(``, `Please confirm haulage fee and dispatch time.`);
    return lines.join("\n");
  }

  if (quoteForm) {
    quoteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      lastMessage = buildMessage();
      const waUrl = `https://wa.me/${PHONE_WA}?text=${encodeURIComponent(lastMessage)}`;

      if (statusPreview) statusPreview.textContent = lastMessage;
      if (statusBox) statusBox.classList.add("visible");

      window.open(waUrl, "_blank", "noopener,noreferrer");
      showToast("Order ready — opening WhatsApp");
    });
  }

  if (emailOrderBtn) {
    emailOrderBtn.addEventListener("click", () => {
      const msg = buildMessage();
      lastMessage = msg;
      if (statusPreview) statusPreview.textContent = msg;
      if (statusBox) statusBox.classList.add("visible");
      const subject = `Chippings Order — ${gradeSelect?.value || "Granite"} (${stateSelect?.value || "Ebonyi"})`;
      const mailUrl = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
      window.location.href = mailUrl;
      showToast(`Opening email to ${BUSINESS_EMAIL}`);
    });
  }

  if (copyMsgBtn) {
    copyMsgBtn.addEventListener("click", () => {
      const msg = lastMessage || buildMessage();
      copyText(msg, "Order message copied!");
    });
  }

  // Real Quarry & Fleet Gallery Lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxCounter = document.getElementById("lightbox-counter");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");
  const galleryTriggers = Array.from(document.querySelectorAll("[data-lightbox-src]"));

  let activeIndex = 0;

  function showLightbox(index) {
    if (!lightbox || !lightboxImg || galleryTriggers.length === 0) return;
    activeIndex = (index + galleryTriggers.length) % galleryTriggers.length;
    const item = galleryTriggers[activeIndex];
    const thumbImg = item.tagName === "IMG" ? item : item.querySelector("img");
    const imgSrc = item.dataset.lightboxSrc || (thumbImg ? thumbImg.currentSrc || thumbImg.src : "");
    lightboxImg.src = imgSrc;
    lightboxImg.alt = item.dataset.lightboxCaption || (thumbImg ? thumbImg.alt : "") || "The Jeffrey Hub quarry and delivery fleet";
    if (lightboxCaption) lightboxCaption.textContent = item.dataset.lightboxCaption || "";
    if (lightboxCounter) lightboxCounter.textContent = `${activeIndex + 1} / ${galleryTriggers.length}`;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  galleryTriggers.forEach((el, idx) => {
    el.addEventListener("click", () => showLightbox(idx));
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => showLightbox(activeIndex - 1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => showLightbox(activeIndex + 1));

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") showLightbox(activeIndex - 1);
    if (e.key === "ArrowRight") showLightbox(activeIndex + 1);
  });

  // Select Truck Size buttons (10t, 20t, 30t, 40t) -> pre-fill order form & scroll
  document.querySelectorAll("[data-select-load]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetLoad = btn.dataset.selectLoad;
      if (loadSelect && targetLoad) {
        loadSelect.value = targetLoad;
        updateOrderSubtotal();
      }
      const calcSection = document.getElementById("calculator");
      if (calcSection) calcSection.scrollIntoView({ behavior: "smooth" });
      showToast(`Selected ${targetLoad}`);
    });
  });

  // Progressive Web App (Installable Phone App) support
  let deferredInstallPrompt = null;
  const installBtns = document.querySelectorAll("[data-install-app]");
  const installModal = document.getElementById("install-modal");
  const installModalClose = document.getElementById("install-modal-close");

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    installBtns.forEach((b) => b.removeAttribute("hidden"));
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installBtns.forEach((b) => {
      b.textContent = "App Installed";
      b.disabled = true;
    });
    showToast("The Jeffrey Hub installed on your phone!");
  });

  function openInstallModal() {
    if (!installModal) return;
    installModal.classList.add("open");
    installModal.setAttribute("aria-hidden", "false");
  }

  function closeInstallModal() {
    if (!installModal) return;
    installModal.classList.remove("open");
    installModal.setAttribute("aria-hidden", "true");
  }

  installBtns.forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") {
          showToast("Installing The Jeffrey Hub app...");
        }
        deferredInstallPrompt = null;
      } else {
        openInstallModal();
      }
    });
  });

  if (installModalClose) installModalClose.addEventListener("click", closeInstallModal);
  if (installModal) {
    installModal.addEventListener("click", (e) => {
      if (e.target === installModal) closeInstallModal();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && installModal && installModal.classList.contains("open")) {
      closeInstallModal();
    }
  });

  // Register Service Worker for offline shell & faster repeat mobile loads
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }
})();
