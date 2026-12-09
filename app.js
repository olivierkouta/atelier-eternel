/**
 * ============================================================================
 * ATELIER ÉTERNEL — CONFIGURATION PRINCIPALE
 * Modifiez uniquement les valeurs ci-dessous avant de mettre en ligne.
 * ============================================================================
 */
const CONFIG = {
  // 1. Votre numéro WhatsApp (format international SANS "+" ni espaces)
  WHATSAPP_NUMBER: "14354668239",

  // 2. Votre ID Pixel Meta (laissez vide "" si pas encore prêt)
  META_PIXEL_ID: "1682906796665568",

  // 3. URL de votre Webhook n8n (Production)
  // Permet d'enregistrer les réponses ET les questions abandonnées en temps réel.
  WEBHOOK_URL: "https://n8n.srv1285331.hstgr.cloud/webhook/atelier-eternel-lead",

  // 4. Votre vidéo de présentation sur l'écran de fin
  VIDEO_URL: "Vidéo formulaire/WhatsApp Video 2026-11-22 at 12.17.15 PM.mp4",
};

/**
 * ============================================================================
 * ÉTAT DU FORMULAIRE & SESSION (Suivi des abandons)
 * ============================================================================
 */
const state = {
  sessionId: generateSessionId(),
  currentStep: 1,
  completed: false,
  eventType: "",
  eventDate: "",
  cardDeadline: "",
  fullName: "",
  email: "",
  whatsapp: "",
  utmSource: getUrlParam("utm_source") || "",
  utmMedium: getUrlParam("utm_medium") || "",
  utmCampaign: getUrlParam("utm_campaign") || "",
  utmAdset: getUrlParam("utm_adset") || "",
  utmAd: getUrlParam("utm_ad") || getUrlParam("utm_content") || "",
  fbclid: getUrlParam("fbclid") || "",
};

function generateSessionId() {
  return "ae_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function getUrlParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

/**
 * ============================================================================
 * INITIALISATION PIXEL META
 * ============================================================================
 */
function initMetaPixel() {
  if (!CONFIG.META_PIXEL_ID) return;

  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n;
    n.push = n;
    n.loaded = !0;
    n.version = "2.0";
    n.queue = [];
    t = b.createElement(e);
    t.async = !0;
    t.src = v;
    s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", CONFIG.META_PIXEL_ID);
  window.fbq("track", "PageView");
}

function trackPixel(eventName, params = {}, isCustom = false) {
  if (typeof window.fbq !== "function") return;
  window.fbq(isCustom ? "trackCustom" : "track", eventName, params);
}

/**
 * ============================================================================
 * SUIVI DES ÉTAPES & ABANDONS (Envoi silencieux vers Google Sheets / Webhook)
 * ============================================================================
 */
function sendTracking(status, useBeacon = false) {
  if (!CONFIG.WEBHOOK_URL) return;

  const payload = JSON.stringify({
    sessionId: state.sessionId,
    timestamp: new Date().toISOString(),
    status, // ex: "step_1_completed", "abandoned_at_step_2", "completed", "whatsapp_clicked"
    lastStepReached: state.currentStep,
    eventType: state.eventType,
    eventDate: state.eventDate,
    cardDeadline: state.cardDeadline,
    fullName: state.fullName,
    email: state.email,
    whatsapp: state.whatsapp,
    utmSource: state.utmSource,
    utmMedium: state.utmMedium,
    utmCampaign: state.utmCampaign,
    utmAdset: state.utmAdset,
    utmAd: state.utmAd,
    fbclid: state.fbclid,
    pageUrl: window.location.href,
  });

  if (useBeacon && navigator.sendBeacon) {
    const blob = new Blob([payload], { type: "application/json" });
    navigator.sendBeacon(CONFIG.WEBHOOK_URL, blob);
    return;
  }

  fetch(CONFIG.WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

// Détection d'abandon si le visiteur ferme l'onglet avant la fin
window.addEventListener("pagehide", () => {
  if (!state.completed) {
    sendTracking(`abandoned_at_step_${state.currentStep}`, true);
  }
});

/**
 * ============================================================================
 * NAVIGATION ENTRE LES ÉTAPES
 * ============================================================================
 */
const steps = document.querySelectorAll(".step");
const progressFill = document.getElementById("progressFill");
const stepCounter = document.getElementById("stepCounter");

function goToStep(stepNumber) {
  state.currentStep = stepNumber;

  steps.forEach((section) => {
    const isTarget = Number(section.dataset.step) === stepNumber;
    section.classList.toggle("is-active", isTarget);
  });

  if (stepNumber <= 4) {
    progressFill.style.width = `${(stepNumber / 4) * 100}%`;
    stepCounter.textContent = `Étape ${stepNumber} sur 4`;
    stepCounter.classList.remove("is-hidden");
  } else {
    progressFill.style.width = "100%";
    stepCounter.textContent = "";
    stepCounter.classList.add("is-hidden");
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-back]").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (state.currentStep > 1) {
      goToStep(state.currentStep - 1);
    }
  });
});

/**
 * ============================================================================
 * ÉTAPE 1 : TYPE D'ÉVÉNEMENT
 * ============================================================================
 */
const optionCards = document.querySelectorAll(".option-card");
const otherEventWrapper = document.getElementById("otherEventWrapper");
const otherEventInput = document.getElementById("otherEventInput");
const otherEventContinue = document.getElementById("otherEventContinue");
const otherEventError = document.getElementById("otherEventError");

optionCards.forEach((card) => {
  card.addEventListener("click", () => {
    optionCards.forEach((c) => c.classList.remove("is-selected"));
    card.classList.add("is-selected");

    const value = card.dataset.value;
    if (value === "Autre") {
      otherEventWrapper.classList.remove("is-hidden");
      otherEventInput.focus();
    } else {
      otherEventWrapper.classList.add("is-hidden");
      otherEventError.textContent = "";
      state.eventType = value;
      trackPixel("FormStep1_Event", { event_type: value }, true);
      sendTracking("step_1_completed");
      setTimeout(() => goToStep(2), 180);
    }
  });
});

otherEventContinue.addEventListener("click", () => {
  const customValue = otherEventInput.value.trim();
  if (!customValue) {
    otherEventError.textContent = "Merci de préciser votre événement.";
    otherEventInput.focus();
    return;
  }
  otherEventError.textContent = "";
  state.eventType = `Autre : ${customValue}`;
  trackPixel("FormStep1_Event", { event_type: state.eventType }, true);
  sendTracking("step_1_completed");
  goToStep(2);
});

otherEventInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    otherEventContinue.click();
  }
});

/**
 * ============================================================================
 * ÉTAPE 2 : DATE DE L'ÉVÉNEMENT (JJ/MM/AAAA gauche -> droite, obligatoire)
 * ============================================================================
 */
const eventDateInput = document.getElementById("eventDateInput");
const eventDateError = document.getElementById("eventDateError");
const step2Next = document.getElementById("step2Next");

eventDateInput.addEventListener("input", (e) => {
  const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
  let formatted = digits;
  if (digits.length > 4) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length > 2) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  e.target.value = formatted;
});

step2Next.addEventListener("click", () => {
  const val = eventDateInput.value.trim();
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    eventDateError.textContent = "Veuillez indiquer une date complète au format JJ/MM/AAAA.";
    eventDateInput.focus();
    return;
  }
  eventDateError.textContent = "";
  state.eventDate = val;
  trackPixel("FormStep2_EventDate", { event_date: state.eventDate }, true);
  sendTracking("step_2_completed");
  goToStep(3);
});

eventDateInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    step2Next.click();
  }
});

/**
 * ============================================================================
 * ÉTAPE 3 : DATE SOUHAITÉE POUR LA CARTE NUMÉRIQUE (JJ/MM/AAAA, obligatoire)
 * ============================================================================
 */
const cardDateInput = document.getElementById("cardDateInput");
const cardDateError = document.getElementById("cardDateError");
const step3Next = document.getElementById("step3Next");

cardDateInput.addEventListener("input", (e) => {
  const digits = e.target.value.replace(/\D/g, "").slice(0, 8);
  let formatted = digits;
  if (digits.length > 4) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  } else if (digits.length > 2) {
    formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  e.target.value = formatted;
});

step3Next.addEventListener("click", () => {
  const val = cardDateInput.value.trim();
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
    cardDateError.textContent = "Veuillez indiquer une date complète au format JJ/MM/AAAA.";
    cardDateInput.focus();
    return;
  }
  cardDateError.textContent = "";
  state.cardDeadline = val;
  trackPixel("FormStep3_CardDeadline", { card_deadline: state.cardDeadline }, true);
  sendTracking("step_3_completed");
  goToStep(4);
});

cardDateInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    step3Next.click();
  }
});

/**
 * ============================================================================
 * ÉTAPE 4 : COORDONNÉES & SOUMISSION (Champs optionnels pour test/démo)
 * ============================================================================
 */
const contactForm = document.getElementById("contactForm");
const fullNameInput = document.getElementById("fullNameInput");
const emailInput = document.getElementById("emailInput");
const whatsappInput = document.getElementById("whatsappInput");
const contactError = document.getElementById("contactError");

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const fullName = fullNameInput.value.trim();
  const email = emailInput.value.trim();
  const whatsapp = whatsappInput.value.trim();

  if (fullName.length < 2) {
    contactError.textContent = "Veuillez indiquer votre nom complet.";
    fullNameInput.focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    contactError.textContent = "Veuillez indiquer une adresse e-mail valide.";
    emailInput.focus();
    return;
  }
  if (whatsapp.replace(/\D/g, "").length < 8) {
    contactError.textContent = "Veuillez indiquer un numéro WhatsApp valide.";
    whatsappInput.focus();
    return;
  }

  contactError.textContent = "";
  state.fullName = fullName;
  state.email = email;
  state.whatsapp = whatsapp;
  state.completed = true;

  // Événements Meta Pixel pour optimiser la campagne
  trackPixel("Lead", {
    content_name: state.eventType || "Non précisé",
    content_category: state.cardDeadline || "Non précisée",
  });
  trackPixel("Contact", { content_name: state.eventType || "Non précisé" });

  // Enregistrement final fiable même lors de la redirection immédiate vers WhatsApp
  sendTracking("completed", true);

  const waUrl = renderSuccessScreen();
  goToStep(5);

  // Redirection directe vers WhatsApp avec le message pré-rempli
  setTimeout(() => {
    window.location.href = waUrl;
  }, 150);
});

/**
 * ============================================================================
 * ÉTAPE 5 : ÉCRAN DE SUCCÈS, VIDÉO & WHATSAPP PRÉ-REMPLI
 * ============================================================================
 */
function renderSuccessScreen() {
  const firstName = state.fullName ? state.fullName.split(" ")[0] : "";
  document.getElementById("successName").textContent = firstName ? ` ${firstName}` : "";

  // Injection de la vidéo si configurée
  const videoContainer = document.getElementById("videoContainer");
  if (CONFIG.VIDEO_URL) {
    const encodedUrl = encodeURI(CONFIG.VIDEO_URL);
    if (CONFIG.VIDEO_URL.endsWith(".mp4") || CONFIG.VIDEO_URL.endsWith(".webm")) {
      videoContainer.innerHTML = `
        <video controls playsinline preload="metadata">
          <source src="${encodedUrl}" type="video/mp4" />
        </video>
      `;
    } else {
      videoContainer.innerHTML = `
        <iframe
          src="${encodedUrl}"
          title="Présentation Atelier Éternel"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>
      `;
    }
  }

  // Message WhatsApp pré-rempli
  const message = [
    `Bonjour Atelier Éternel ✨`,
    `Je viens de remplir le formulaire pour ma carte d'invitation digitale :`,
    ``,
    `• Événement : ${state.eventType || "Non précisé"}`,
    `• Date de l'événement : ${state.eventDate || "Non précisée"}`,
    `• Carte souhaitée pour : ${state.cardDeadline || "Non précisée"}`,
    state.fullName ? `• Nom : ${state.fullName}` : null,
    state.email ? `• E-mail : ${state.email}` : null,
    state.whatsapp ? `• WhatsApp : ${state.whatsapp}` : null,
  ]
    .filter((line) => line !== null)
    .join("\n");

  const waUrl = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  const waBtn = document.getElementById("whatsappCta");
  waBtn.href = waUrl;

  waBtn.addEventListener(
    "click",
    () => {
      trackPixel("Contact", { content_name: state.eventType });
      sendTracking("whatsapp_clicked", true);
    },
    { once: true }
  );

  return waUrl;
}

/**
 * ============================================================================
 * UTILITAIRES
 * ============================================================================
 */
function formatDateFr(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[m]);
}

// Initialisation au chargement
document.getElementById("year").textContent = new Date().getFullYear();
initMetaPixel();
sendTracking("started");
