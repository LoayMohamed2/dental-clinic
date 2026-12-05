const {
  loadClinicState,
  saveClinicState,
  normalizeStateShape,
  normalizePhoneDigits,
  formatEgyptWaPhone,
  subscribeClinicSync,
  getTodayLocalDate,
} = window.ClinicStore;

const DENTAL_PROCEDURES = [
  "الكشف والأشعة وتحديد الخطة",
  "تنظيف الجير وإزالة الصبغات",
  "حشو الأسنان التجميلي (حشو الليزر)",
  "الجلسة الأولى حشو عصب وتنظيف القنوات",
  "تقفيل حشو العصب وأخذ مقاس الطربوش",
  "حشو العصب (علاج ألم الضرس)",
  "تركيب الطربوش النهائي (زيركون / بورسلين)",
  "الخلع العادي وخلع ضرس العقل",
  "التركيبات والطرابيش والكباري",
  "زراعة الأسنان",
  "تقويم الأسنان (المعدني والشفاف)",
  "تبييض الأسنان بالليزر",
  "هوليود سمايل والفينير",
  "علاج اللثة والالتهابات",
  "علاج أسنان الأطفال / جلسة فلورايد",
  "فك الغرز ومتابعة بعد الإجراء",
];

const RESTRICTION_DISEASES = [
  "مرض السكر (تجنب الإجهاد وضبط السكر)",
  "ضغط الدم المرتفع (بنج بدون أدرينالين)",
  "أمراض القلب / صمامات القلب",
  "سيولة الدم (يتناول ماريفان / أسبرين)",
  "الحمل / الرضاعة (تجنب الأشعة وبعض الأدوية)",
  "أمراض الكبد أو الكلى (تعديل الجرعات)",
  "الربو / حساسية الصدر",
  "هشاشة العظام (أدوية البيسفوسفونات)",
];

const RESTRICTION_MEDICATIONS = [
  "حساسية البنسلين / أموكسيسيلين (ممنوع أوغمنتين)",
  "حساسية البنج الموضعي (ليدوكائين)",
  "حساسية السلفا",
  "ممنوع المسكنات القوية NSAIDs (بروفين / كيتوفان / فولتارين)",
  "ممنوع الأسبرين ومضادات التجلط",
  "ممنوع الكورتيزون",
  "ممنوع الأدرينالين في البنج",
];

const AUTH_SESSION_KEY = "dr_mostafa_portal_unlocked";

function loadState() {
  return loadClinicState();
}

function saveState(reason = "doctor_update", meta = {}) {
  state = saveClinicState(state, reason, meta);
}

let state = loadState();
let activeBranchFilter = "all";
let activeBookingFilter = "all";
let selectedPatientId = state.patients[0]?.id || null;
let liveToastTimer = null;
let dayExpandedState = {};

// Elements
const statBookings = document.getElementById("statBookings");
const statBranches = document.getElementById("statBranches");
const statPatients = document.getElementById("statPatients");
const statVisits = document.getElementById("statVisits");
const statDoneToday = document.getElementById("statDoneToday");
const statDoneTodayLabel = document.getElementById("statDoneTodayLabel");
const doneTodayBreakdownTitle = document.getElementById("doneTodayBreakdownTitle");
const doneTodayBreakdownTotal = document.getElementById("doneTodayBreakdownTotal");
const doneTodayChips = document.getElementById("doneTodayChips");
const pendingBookingsBadge = document.getElementById("pendingBookingsBadge");
const bookingFilterPills = document.getElementById("bookingFilterPills");
const bookingsListEl = document.getElementById("bookingsList");
const liveBookingToast = document.getElementById("liveBookingToast");
const enableDesktopNotifyBtn = document.getElementById("enableDesktopNotifyBtn");
const desktopNotifyBanner = document.getElementById("desktopNotifyBanner");
const desktopNotifyStatusText = document.getElementById("desktopNotifyStatusText");
const bannerEnableNotifyBtn = document.getElementById("bannerEnableNotifyBtn");
const DEFAULT_PAGE_TITLE = document.title;
const branchFilterPills = document.getElementById("branchFilterPills");
const addBranchForm = document.getElementById("addBranchForm");
const newBranchNameInput = document.getElementById("newBranchName");
const npBranchSelect = document.getElementById("npBranch");
const patientListEl = document.getElementById("patientList");
const patientSearchEl = document.getElementById("patientSearch");
const patientDetailArea = document.getElementById("patientDetailArea");
const toggleNewPatientBtn = document.getElementById("toggleNewPatientBtn");
const cancelNewPatientBtn = document.getElementById("cancelNewPatientBtn");
const newPatientForm = document.getElementById("newPatientForm");
const exportDataBtn = document.getElementById("exportDataBtn");

function escapeHtml(text = "") {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatWaPhone(phone = "") {
  return formatEgyptWaPhone(phone);
}

function formatBookingTime(isoString = "") {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleString("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return isoString.slice(0, 16).replace("T", " ");
  }
}

function findPatientByPhone(phone = "") {
  const target = normalizePhoneDigits(phone);
  if (!target) return null;
  return state.patients.find((p) => normalizePhoneDigits(p.phone) === target) || null;
}

function updateDocumentTitle() {
  const pendingCount = (state.bookings || []).filter((b) => b.status !== "confirmed" && !b.doneAt).length;
  document.title = pendingCount > 0 ? `(${pendingCount}) حجز جديد | ${DEFAULT_PAGE_TITLE}` : DEFAULT_PAGE_TITLE;
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.3);
    });
  } catch {
    // ignore audio autoplay blocks
  }
}

function updateNotifyUI() {
  const supported = "Notification" in window;
  const permission = supported ? Notification.permission : "unsupported";

  if (enableDesktopNotifyBtn) {
    enableDesktopNotifyBtn.classList.toggle("is-notify-active", permission === "granted");
    if (!supported) {
      enableDesktopNotifyBtn.textContent = "🔕 الإشعارات غير مدعومة";
      enableDesktopNotifyBtn.disabled = true;
    } else if (permission === "granted") {
      enableDesktopNotifyBtn.textContent = "🔔 إشعارات الكمبيوتر مفعّلة ✓";
    } else if (permission === "denied") {
      enableDesktopNotifyBtn.textContent = "🔕 الإشعارات مرفوضة من المتصفح";
    } else {
      enableDesktopNotifyBtn.textContent = "🔔 تفعيل إشعارات الكمبيوتر";
    }
  }

  if (!desktopNotifyBanner) return;

  if (!supported || permission === "granted") {
    desktopNotifyBanner.hidden = true;
    desktopNotifyBanner.classList.remove("is-blocked");
  } else if (permission === "denied") {
    desktopNotifyBanner.hidden = false;
    desktopNotifyBanner.classList.add("is-blocked");
    if (desktopNotifyStatusText) {
      desktopNotifyStatusText.textContent =
        "تم رفض إشعارات المتصفح. لتفعيل إشعارات سطح المكتب، اضغط على أيقونة القفل بجانب عنوان الموقع واسمح بالإشعارات (Notifications).";
    }
    if (bannerEnableNotifyBtn) bannerEnableNotifyBtn.hidden = true;
  } else {
    desktopNotifyBanner.hidden = false;
    desktopNotifyBanner.classList.remove("is-blocked");
    if (desktopNotifyStatusText) {
      desktopNotifyStatusText.textContent =
        "فعّل الإشعارات عشان يوصلك تنبيه فوري على الكمبيوتر أول ما أي مريض يحجز حتى لو المتصفح مصغّر.";
    }
    if (bannerEnableNotifyBtn) bannerEnableNotifyBtn.hidden = false;
  }
}

function sendDesktopNotification(title, body, tag) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const notification = new Notification(title, {
      body,
      tag,
      requireInteraction: true,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // ignore Notification construction errors
  }
}

const NOTIFIED_BOOKINGS_KEY = "dr_mostafa_notified_bookings_v1";

function getNotifiedBookingIds() {
  try {
    const raw = localStorage.getItem(NOTIFIED_BOOKINGS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveNotifiedBookingIds(idsSet) {
  try {
    localStorage.setItem(NOTIFIED_BOOKINGS_KEY, JSON.stringify([...idsSet].slice(-400)));
  } catch {
    // ignore storage errors
  }
}

function markBookingsNotified(list) {
  const set = getNotifiedBookingIds();
  list.forEach((b) => {
    if (b && b.id) set.add(b.id);
  });
  saveNotifiedBookingIds(set);
}

function hasNotifiedBookingsStore() {
  try {
    return Boolean(localStorage.getItem(NOTIFIED_BOOKINGS_KEY));
  } catch {
    return false;
  }
}

function sendDesktopNotificationForBooking(booking) {
  if (!booking) return;
  const datePart = booking.appointmentDate || "";
  const timePart = booking.preferredTime || "";
  sendDesktopNotification(
    `🦷 حجز جديد: ${booking.name}`,
    `الموعد: ${datePart} (${timePart})\nالفرع: ${booking.branch}\nالخدمة: ${booking.service}\nالموبايل: ${booking.phone}`,
    booking.id
  );
}

async function requestDesktopNotificationPermission({ sendTestIfGranted = false } = {}) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    updateNotifyUI();
    if (sendTestIfGranted) {
      sendDesktopNotification(
        "🔔 إشعارات العيادة مفعّلة",
        "سيصلك إشعار هنا على الكمبيوتر فور تسجيل أي مريض لحجز جديد.",
        "clinic_notify_test"
      );
      playNotificationChime();
    }
    return;
  }
  if (Notification.permission === "default") {
    try {
      const result = await Notification.requestPermission();
      updateNotifyUI();
      if (result === "granted") {
        sendDesktopNotification(
          "✅ تم تفعيل إشعارات الكمبيوتر",
          "سيصلك إشعار فوري على سطح المكتب عند وصول أي حجز جديد.",
          "clinic_notify_enabled"
        );
        playNotificationChime();
      }
    } catch {
      updateNotifyUI();
    }
  } else {
    updateNotifyUI();
  }
}

enableDesktopNotifyBtn?.addEventListener("click", () => {
  requestDesktopNotificationPermission({ sendTestIfGranted: true });
});

bannerEnableNotifyBtn?.addEventListener("click", () => {
  requestDesktopNotificationPermission({ sendTestIfGranted: true });
});

function renderDoneTodayBreakdown(doneTodayList) {
  if (!doneTodayChips) return;
  const counts = new Map();
  doneTodayList.forEach((booking) => {
    const name = (booking.service || "").trim() || "من غير خدمة محددة";
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ar"));
  if (doneTodayBreakdownTitle) {
    doneTodayBreakdownTitle.textContent =
      activeBranchFilter === "all" ? "تفصيل كشوفات النهارده" : `تفصيل كشوفات النهارده — ${activeBranchFilter}`;
  }
  if (doneTodayBreakdownTotal) doneTodayBreakdownTotal.textContent = `${doneTodayList.length} كشف`;
  doneTodayChips.innerHTML = rows.length
    ? rows
        .map(([name, count]) => `<span class="sys-done-chip">${escapeHtml(name)}<b>${count}</b></span>`)
        .join("")
    : '<span class="sys-done-empty">لسه محدش اتعلّم «تم الكشف» النهارده.</span>';
}

function renderStats() {
  const bookings = state.bookings || [];
  const pendingCount = bookings.filter((b) => b.status !== "confirmed" && !b.doneAt).length;
  const totalVisits = state.patients.reduce((acc, p) => acc + p.visits.length, 0);
  if (statBookings) statBookings.textContent = pendingCount;
  statBranches.textContent = state.branches.length;
  statPatients.textContent = state.patients.length;
  statVisits.textContent = totalVisits;

  if (statDoneToday) {
    const todayKey = getTodayLocalDate();
    const localDateKey = (iso) => {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    const doneTodayList = bookings.filter(
      (b) =>
        b.doneAt &&
        localDateKey(b.doneAt) === todayKey &&
        (activeBranchFilter === "all" || b.branch === activeBranchFilter)
    );
    statDoneToday.textContent = doneTodayList.length;
    if (statDoneTodayLabel) {
      statDoneTodayLabel.textContent =
        activeBranchFilter === "all" ? "كشوفات النهارده" : `كشوفات النهارده — ${activeBranchFilter}`;
    }
    renderDoneTodayBreakdown(doneTodayList);
  }
  updateDocumentTitle();
}

function showLiveBookingToast(message) {
  if (!liveBookingToast) return;
  liveBookingToast.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" class="btn btn-outline btn-sm" style="background:#fff;color:var(--primary-dark);" id="dismissLiveToastBtn">حسناً</button>`;
  liveBookingToast.hidden = false;
  document.getElementById("dismissLiveToastBtn")?.addEventListener("click", () => {
    liveBookingToast.hidden = true;
  });
  clearTimeout(liveToastTimer);
  liveToastTimer = setTimeout(() => {
    liveBookingToast.hidden = true;
  }, 7000);
}

function deleteBooking(bookingId) {
  const booking = (state.bookings || []).find((b) => b.id === bookingId);
  const label = booking
    ? `${booking.name} — ${booking.appointmentDate || ""} ${booking.preferredTime || ""}`.trim()
    : "";
  const ok = confirmPermanentDelete(
    `متأكد إنك عايز تحذف حجز "${label}"؟`,
    "تأكيد أخير: الحجز هيتشال من اللوحة نهائي ومش هينفع ترجعه. متأكد؟"
  );
  if (!ok) return;
  state.bookings = (state.bookings || []).filter((b) => b.id !== bookingId);
  saveState("booking_deleted", { bookingId });
  renderAll();
}

function ensurePatientsForBookings() {
  const bookings = state.bookings || [];
  if (!bookings.length) return false;
  let changed = false;
  bookings.forEach((booking) => {
    const existing =
      (booking.patientId && state.patients.find((p) => p.id === booking.patientId)) ||
      findPatientByPhone(booking.phone);
    if (existing) {
      if (booking.patientId !== existing.id) {
        booking.patientId = existing.id;
        changed = true;
      }
      return;
    }
    const nextBranch = booking.branch || state.branches[0] || "";
    const patient = {
      id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: booking.name,
      phone: booking.phone,
      homeBranch: nextBranch,
      medicalNotes: booking.notes ? `ملاحظات الحجز: ${booking.notes}` : "",
      nextPlan: {
        action: booking.service || "كشف واستشارة",
        date: booking.appointmentDate || "",
        time: booking.preferredTime || "",
        branch: nextBranch,
      },
      visits: [],
      createdAt: booking.createdAt || new Date().toISOString(),
      createdFromBookingId: booking.id,
    };
    state.patients.unshift(patient);
    booking.patientId = patient.id;
    changed = true;
  });
  return changed;
}

function autoLinkBookings() {
  if (!ensurePatientsForBookings()) return;
  saveState("booking_link");
  renderAll();
}

function bookingStartMinutes(value) {
  const match = String(value || "").match(/(\d{1,2}):(\d{2})\s*(ص|م|am|pm)?/i);
  if (!match) return 24 * 60;
  let hours = Number(match[1]) % 12;
  const minutes = Number(match[2]);
  const suffix = (match[3] || "").toLowerCase();
  if (suffix === "م" || suffix === "pm") hours += 12;
  return hours * 60 + minutes;
}

function bookingSortKey(booking) {
  const date = booking.appointmentDate || "9999-99-99";
  return `${date}|${String(bookingStartMinutes(booking.preferredTime)).padStart(5, "0")}`;
}

function formatArabicDayLabel(dateStr, todayStr, tomorrowStr) {
  if (!dateStr) return "بدون تاريخ محدد";
  let base = dateStr;
  const isoMatch = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    try {
      const d = new Date(`${dateStr}T12:00:00`);
      const weekday = new Intl.DateTimeFormat("ar-EG", { weekday: "long" }).format(d);
      base = `${weekday} ${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    } catch {
      base = `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
  }
  if (dateStr === todayStr) return `اليوم — ${base}`;
  if (dateStr === tomorrowStr) return `بكرة — ${base}`;
  return base;
}

function isBookingFromNewPatient(booking) {
  if (!booking) return true;
  const patient =
    (booking.patientId && state.patients.find((p) => p.id === booking.patientId)) ||
    findPatientByPhone(booking.phone);
  if (!patient) return true;
  if ((patient.visits || []).length > 0) return false;
  if (patient.createdFromBookingId) return patient.createdFromBookingId === booking.id;
  const bookingTime = Date.parse(booking.createdAt || "") || 0;
  const phone = normalizePhoneDigits(booking.phone);
  if (!phone) return false;
  const earlierBooking = (state.bookings || []).some(
    (b) =>
      b.id !== booking.id &&
      normalizePhoneDigits(b.phone) === phone &&
      (Date.parse(b.createdAt || "") || 0) < bookingTime
  );
  return !earlierBooking;
}

function bookingCardHtml(b) {
  const isConfirmed = b.status === "confirmed";
  const existingPatient =
    (b.patientId && state.patients.find((p) => p.id === b.patientId)) ||
    findPatientByPhone(b.phone);
  const patientIsNew = isBookingFromNewPatient(b);
  const bookingDateLabel = b.appointmentDate || (b.createdAt ? b.createdAt.slice(0, 10) : "غير محدد");
  const waConfirmLines = [
    `مرحباً أ/ ${b.name} 👋`,
    "تم استلام طلب حجزك في عيادة د. مصطفى محمد:",
    `• الفرع: ${b.branch}`,
    `• التاريخ: ${bookingDateLabel}`,
    `• الموعد: ${b.preferredTime || "غير محدد"}`,
    `• الخدمة: ${b.service}`,
    "سعداء بخدمتك وفي انتظار تشريفك!",
  ];
  const waConfirmHref = `https://wa.me/${formatWaPhone(b.phone)}?text=${encodeURIComponent(
    waConfirmLines.join("\n")
  )}`;

  return `
        <article class="sys-booking-item ${isConfirmed ? "confirmed" : ""} ${b.doneAt ? "is-done" : ""}">
          <div class="sys-booking-info">
            <div class="sys-booking-time-chip">🕒 ${escapeHtml(b.preferredTime || "بدون ميعاد")}</div>
            <div class="sys-booking-top">
              <strong>${escapeHtml(String(b.name || "").trim() || "بدون اسم")}</strong>
              <span class="sys-branch-tag">${escapeHtml(b.branch)}</span>
              <span class="sys-status-badge ${isConfirmed ? "confirmed" : "pending"}">
                ${isConfirmed ? "✓ في ملف المريض" : patientIsNew ? "🆕 حجز جديد" : "🔁 إعادة كشف"}
              </span>
              ${patientIsNew ? "" : `<span class="sys-known-badge">ملف مسجل</span>`}
              ${b.doneAt ? `<span class="sys-done-badge">✅ تم الكشف</span>` : ""}
            </div>
            <div class="sys-booking-meta">
              <span>📱 <span dir="ltr">${escapeHtml(b.phone)}</span></span>
              <span>📅 ${escapeHtml(bookingDateLabel)}</span>
              <span>🦷 ${escapeHtml(b.service || "استشارة")}</span>
              ${b.createdAt ? `<small style="color:#64748b;">(سُجل: ${escapeHtml(formatBookingTime(b.createdAt))})</small>` : ""}
            </div>
            ${b.notes ? `<div class="sys-booking-notes">📝 ${escapeHtml(b.notes)}</div>` : ""}
          </div>
          <div class="sys-booking-actions">
            ${
              existingPatient
                ? `<button type="button" class="btn btn-outline btn-sm" data-open-booking-patient="${escapeHtml(
                    existingPatient.id
                  )}">👤 فتح ملف المريض</button>`
                : ""
            }
            <a href="${waConfirmHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
              📲 واتساب
            </a>
            ${
              b.doneAt
                ? `<button type="button" class="btn btn-outline btn-sm" data-undone-booking="${escapeHtml(b.id)}">↩️ إرجاع للمواعيد</button>`
                : `<button type="button" class="btn btn-done btn-sm" data-done-booking="${escapeHtml(b.id)}">✅ تم الكشف</button>`
            }
          </div>
        </article>
      `;
}

function setBookingDone(bookingId, isDone) {
  const booking = (state.bookings || []).find((b) => b.id === bookingId);
  if (!booking) return;
  booking.doneAt = isDone ? new Date().toISOString() : null;

  ensurePatientsForBookings();
  const patient =
    (booking.patientId && state.patients.find((p) => p.id === booking.patientId)) ||
    findPatientByPhone(booking.phone);

  let visitLogged = false;
  if (patient) {
    patient.visits = Array.isArray(patient.visits) ? patient.visits : [];
    if (isDone) {
      const alreadyLogged = patient.visits.some((v) => v.bookingId === booking.id);
      if (!alreadyLogged) {
        patient.visits.unshift({
          id: `v_${Date.now()}`,
          date: getTodayLocalDate(),
          branch: booking.branch || patient.homeBranch || "",
          procedure: booking.service || "كشف واستشارة",
          tooth: "",
          notes: "زيارة مسجلة تلقائياً من المواعيد",
          restrictions: "",
          bookingId: booking.id,
        });
        visitLogged = true;
      }
    } else {
      patient.visits = patient.visits.filter((v) => v.bookingId !== booking.id);
    }
  }

  saveState(isDone ? "booking_done" : "booking_undone", { bookingId });
  renderAll();

  if (isDone) {
    showLiveBookingToast(
      visitLogged
        ? `✅ تم الكشف، والموعد اتنقل لـ«المواعيد المنتهية»، واتسجلت زيارة في ملف ${booking.name}.`
        : `✅ الموعد اتنقل لـ«المواعيد المنتهية» (الزيارة مسجلة بالفعل في ملف ${booking.name}).`
    );
  } else {
    showLiveBookingToast(`↩️ رجعنا موعد ${booking.name} لقائمة المواعيد، وشلنا الزيارة اللي اتسجلت أوتوماتيك.`);
  }
}

function bindBookingCardActions() {
  bookingsListEl.querySelectorAll("[data-open-booking-patient]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPatientId = btn.dataset.openBookingPatient;
      renderPatientList();
      renderPatientDetail();
      patientDetailArea?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });
  bookingsListEl.querySelectorAll("[data-done-booking]").forEach((btn) => {
    btn.addEventListener("click", () => setBookingDone(btn.dataset.doneBooking, true));
  });
  bookingsListEl.querySelectorAll("[data-undone-booking]").forEach((btn) => {
    btn.addEventListener("click", () => setBookingDone(btn.dataset.undoneBooking, false));
  });
  bookingsListEl.querySelectorAll("[data-day-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dayKey = btn.dataset.dayToggle || "";
      const body = btn.parentElement?.querySelector(".sys-day-body");
      if (!body) return;
      const willExpand = body.hasAttribute("hidden");
      if (willExpand) body.removeAttribute("hidden");
      else body.setAttribute("hidden", "");
      btn.setAttribute("aria-expanded", String(willExpand));
      const caret = btn.querySelector(".sys-day-caret");
      if (caret) caret.textContent = willExpand ? "▾" : "▸";
      dayExpandedState[dayKey] = willExpand;
    });
  });
}

const statBookingsCard = document.getElementById("statBookingsCard");

function jumpToTodayBookings() {
  const section = document.getElementById("bookingsSection");
  if (!section) return;
  const todayKey = getTodayLocalDate();
  dayExpandedState[todayKey] = true;
  renderBookings();
  const header = bookingsListEl?.querySelector(`[data-day-toggle="${todayKey}"]`);
  const target = header ? header.closest(".sys-day-group") || header : section;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  if (header) {
    header.classList.add("is-jump-highlight");
    window.setTimeout(() => header.classList.remove("is-jump-highlight"), 2200);
  }
}

statBookingsCard?.addEventListener("click", jumpToTodayBookings);
statBookingsCard?.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    jumpToTodayBookings();
  }
});

function renderBookings() {
  if (!bookingsListEl) return;
  const allBookings = state.bookings || [];
  const pendingCount = allBookings.filter((b) => b.status !== "confirmed" && !b.doneAt).length;

  if (pendingBookingsBadge) {
    pendingBookingsBadge.textContent = `${pendingCount} جديد`;
    pendingBookingsBadge.classList.toggle("is-zero", pendingCount === 0);
  }

  const matchesBranch = (b) => activeBranchFilter === "all" || b.branch === activeBranchFilter;
  const filtered = allBookings.filter((b) => matchesBranch(b));

  const activeBookings = filtered.filter((b) => !b.doneAt);
  const doneBookings = allBookings
    .filter((b) => b.doneAt && matchesBranch(b))
    .sort((a, b) => bookingSortKey(b).localeCompare(bookingSortKey(a)));

  if (!activeBookings.length && !doneBookings.length) {
    bookingsListEl.innerHTML = `<div class="sys-empty-state" style="padding:1.5rem 1rem;"><p>لا توجد طلبات حجز في هذا التصنيف حالياً. أي حجز جديد من صفحة المرضى هيظهر هنا تلقائياً.</p></div>`;
    return;
  }

  const todayStr = getTodayLocalDate();
  const tomorrowStr = (() => {
    const d = new Date(`${todayStr}T00:00:00`);
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  })();
  const upcoming = activeBookings
    .filter((b) => !b.appointmentDate || b.appointmentDate >= todayStr)
    .sort((a, b) => bookingSortKey(a).localeCompare(bookingSortKey(b)));
  const pastBookings = activeBookings
    .filter((b) => b.appointmentDate && b.appointmentDate < todayStr)
    .sort((a, b) => bookingSortKey(b).localeCompare(bookingSortKey(a)));
  const orderedBookings = [...upcoming, ...pastBookings];

  const groupByDay = (list) => {
    const groups = [];
    list.forEach((b) => {
      const day = b.appointmentDate || "";
      const last = groups[groups.length - 1];
      if (!last || last.day !== day) groups.push({ day, items: [b] });
      else last.items.push(b);
    });
    return groups;
  };

  const renderDayGroup = (g) => {
    const expanded = Object.prototype.hasOwnProperty.call(dayExpandedState, g.day)
      ? dayExpandedState[g.day]
      : g.day === todayStr;
    return `
      <div class="sys-day-group">
        <button type="button" class="sys-day-header" data-day-toggle="${escapeHtml(g.day)}" aria-expanded="${expanded}">
          <span class="sys-day-caret">${expanded ? "▾" : "▸"}</span>
          <strong>${escapeHtml(formatArabicDayLabel(g.day, todayStr, tomorrowStr))}</strong>
          <span class="sys-day-count">${g.items.length} ${g.items.length === 1 ? "موعد" : "مواعيد"}</span>
        </button>
        <div class="sys-day-body"${expanded ? "" : " hidden"}>
          ${g.items.map((b) => bookingCardHtml(b)).join("")}
        </div>
      </div>`;
  };

  const upcomingHtml = groupByDay(upcoming).map(renderDayGroup).join("");
  const pastGroups = groupByDay(pastBookings);
  const pastHtml = pastBookings.length
    ? `<div class="sys-past-bookings">
        <div class="sys-day-header sys-day-header-past"><strong>مواعيد سابقة</strong><span class="sys-day-count">${pastBookings.length}</span></div>
        ${pastGroups.map(renderDayGroup).join("")}
      </div>`
    : "";
  const activeHtml = upcomingHtml + pastHtml;

  const doneHtml = doneBookings.length
    ? `<details class="sys-done-bookings">
        <summary>✅ المواعيد المنتهية <span class="sys-done-count">${doneBookings.length}</span></summary>
        <div class="sys-done-list">${doneBookings.map((b) => bookingCardHtml(b)).join("")}</div>
      </details>`
    : "";

  bookingsListEl.innerHTML = `
    ${
      orderedBookings.length
        ? activeHtml
        : `<div class="sys-empty-state" style="padding:1.2rem 1rem;"><p>مفيش مواعيد جاية. كل المواعيد اللي خلصت موجودة تحت في «المواعيد المنتهية».</p></div>`
    }
    ${doneHtml}
  `;

  bindBookingCardActions();
}

function renderBranches() {
  const pills = [
    `<button type="button" class="filter-pill ${
      activeBranchFilter === "all" ? "active" : ""
    }" data-branch="all">كل الفروع (${state.patients.length})</button>`,
  ];

  state.branches.forEach((branch) => {
    const count = state.patients.filter(
      (p) =>
        p.homeBranch === branch ||
        p.nextPlan?.branch === branch ||
        p.visits.some((v) => v.branch === branch)
    ).length;

    pills.push(
      `<button type="button" class="filter-pill ${
        activeBranchFilter === branch ? "active" : ""
      }" data-branch="${escapeHtml(branch)}">${escapeHtml(branch)} (${count})</button>`
    );
  });

  branchFilterPills.innerHTML = pills.join("");
  branchFilterPills.querySelectorAll("[data-branch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeBranchFilter = btn.dataset.branch;
      renderBranches();
      renderBookings();
      renderPatientList();
    });
  });

  if (npBranchSelect) {
    npBranchSelect.innerHTML = state.branches
      .map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
      .join("");
  }
}

function getFilteredPatients() {
  const query = (patientSearchEl.value || "").trim().toLowerCase();
  return state.patients.filter((p) => {
    const matchesBranch =
      activeBranchFilter === "all" ||
      p.homeBranch === activeBranchFilter ||
      p.nextPlan?.branch === activeBranchFilter ||
      p.visits.some((v) => v.branch === activeBranchFilter);

    const matchesSearch =
      !query ||
      p.name.toLowerCase().includes(query) ||
      p.phone.toLowerCase().includes(query);

    return matchesBranch && matchesSearch;
  });
}

function renderPatientList() {
  const list = getFilteredPatients();
  if (!list.length) {
    patientListEl.innerHTML = `<div class="sys-empty-state"><p>لا يوجد مرضى مطابقون للبحث.</p></div>`;
    return;
  }

  patientListEl.innerHTML = list
    .map((p) => {
      const lastVisit = p.visits[0];
      const nextText = p.nextPlan?.action
        ? `المرة الجاية: ${p.nextPlan.action}`
        : "لا توجد خطة قادمة محددة";

      return `
        <button type="button" class="sys-patient-item ${
          p.id === selectedPatientId ? "active" : ""
        }" data-patient-id="${escapeHtml(p.id)}">
          <div class="sys-patient-top">
            <strong>${escapeHtml(p.name)}</strong>
            <span class="sys-branch-tag">${escapeHtml(lastVisit?.branch || p.homeBranch)}</span>
          </div>
          <div class="sys-patient-meta">
            <span dir="ltr">${escapeHtml(p.phone)}</span>
            <span>${p.visits.length} زيارة</span>
          </div>
          <div class="sys-next-badge">${escapeHtml(nextText)}</div>
        </button>
      `;
    })
    .join("");

  patientListEl.querySelectorAll("[data-patient-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPatientId = btn.dataset.patientId;
      renderPatientList();
      renderPatientDetail();
    });
  });
}

function confirmPermanentDelete(firstMessage, secondMessage) {
  if (!window.confirm(firstMessage)) return false;
  return window.confirm(secondMessage);
}

function renderPatientDetail() {
  const patient = state.patients.find((p) => p.id === selectedPatientId);
  if (!patient) {
    patientDetailArea.innerHTML = `
      <div class="sys-card sys-empty-state">
        <h3>اختر مريضاً من القائمة لعرض ملفه</h3>
        <p>أو اضغط "+ مريض جديد" لتسجيل حالة جديدة.</p>
      </div>
    `;
    return;
  }

  const branchOptions = state.branches
    .map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
    .join("");

  const nextBranchOptions = [
    `<option value="">غير محدد (اختياري)</option>`,
    ...state.branches.map((b) => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`),
  ].join("");

  const nextAction = patient.nextPlan?.action || "لم يتم تحديد إجراء قادم بعد";
  const nextDate = patient.nextPlan?.date || "غير محدد";
  const nextTime = patient.nextPlan?.time || "";
  const nextBranch = patient.nextPlan?.branch || "";
  const nextBranchLabel = nextBranch || "غير محدد";

  const waLines = [
    `مرحباً أ/ ${patient.name} 👋`,
    `تذكير من عيادة د. مصطفى محمد بموعدك القادم:`,
    `• الإجراء: ${nextAction}`,
  ];
  if (nextBranch) waLines.push(`• الفرع: ${nextBranch}`);
  waLines.push(`• التاريخ المقترح: ${nextDate}`, `في انتظار تشريفك!`);

  const waReminderMsg = encodeURIComponent(waLines.join("\n"));
  const waHref = `https://wa.me/${formatWaPhone(patient.phone)}?text=${waReminderMsg}`;

  const visitsHtml = patient.visits.length
    ? patient.visits
        .map((v, visitIndex) => {
          const noteText = v.notes ? escapeHtml(v.notes) : "لا توجد ملاحظات";
          const restrictionText = v.restrictions ? escapeHtml(v.restrictions) : "لا يوجد";
          const hasRestriction = Boolean(v.restrictions && v.restrictions.trim());

          return `
          <div class="sys-visit-item">
            <div class="sys-visit-head">
              <strong>${escapeHtml(v.procedure)}</strong>
              <div class="sys-visit-head-side">
                ${v.branch ? `<span class="sys-branch-tag">${escapeHtml(v.branch)}</span>` : ""}
                <small style="margin-right:8px;color:#526770;">📅 ${escapeHtml(v.date)}</small>
                <button type="button" class="sys-visit-delete" data-visit-index="${visitIndex}" title="حذف الزيارة دي" aria-label="حذف الزيارة">🗑️ حذف</button>
              </div>
            </div>
            ${v.tooth ? `<div class="sys-visit-tooth">🦷 السن/المكان: ${escapeHtml(v.tooth)}</div>` : ""}
            <div class="sys-visit-details">
              <div class="sys-visit-row">
                <span class="sys-detail-label">📝 ملاحظة:</span>
                <span>${noteText}</span>
              </div>
              <div class="sys-visit-row">
                <span class="sys-detail-label">🚫 ممنوع من حاجة:</span>
                <span class="${hasRestriction ? "sys-restriction-badge" : "sys-muted-inline"}">${restrictionText}</span>
              </div>
            </div>
          </div>
        `;
        })
        .join("")
    : `<p style="color:#526770;">لا توجد زيارات مسجلة لهذا المريض حتى الآن.</p>`;

  const todayStr = getTodayLocalDate();

  const visitProcedureOptions = [
    `<option value="" selected disabled>— اختر ما تم عمله اليوم —</option>`,
    ...DENTAL_PROCEDURES.map((proc) => `<option value="${escapeHtml(proc)}">${escapeHtml(proc)}</option>`),
    `<option value="__other__">أخرى (كتابة إجراء مخصص...)</option>`,
  ].join("");

  const savedNextAction = (patient.nextPlan?.action || "").trim();
  const isPredefinedNextAction = !savedNextAction || DENTAL_PROCEDURES.includes(savedNextAction);
  const nextProcedureOptions = [
    `<option value="">— اختر الإجراء القادم (اختياري) —</option>`,
    ...DENTAL_PROCEDURES.map((proc) => `<option value="${escapeHtml(proc)}">${escapeHtml(proc)}</option>`),
    `<option value="__other__">أخرى (كتابة إجراء مخصص...)</option>`,
  ].join("");

  const restrictionsOptions = [
    `<option value="">— لا يوجد / اختر مرض أو دواء ممنوع —</option>`,
    `<optgroup label="الأمراض والحالات الصحية">${RESTRICTION_DISEASES.map(
      (item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`
    ).join("")}</optgroup>`,
    `<optgroup label="أدوية ممنوعة وحساسية دوائية">${RESTRICTION_MEDICATIONS.map(
      (item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`
    ).join("")}</optgroup>`,
    `<option value="__other__">أخرى (كتابة مرض أو دواء غير موجود...)</option>`,
  ].join("");

  patientDetailArea.innerHTML = `
    <div class="sys-card">
      <div class="sys-patient-header">
        <div>
          <h2>${escapeHtml(patient.name)}</h2>
          <div style="color:#526770;font-size:0.92rem;">
            📱 <span dir="ltr">${escapeHtml(patient.phone)}</span> • 🏥 الفرع الأساسي: <strong>${escapeHtml(patient.homeBranch)}</strong>
          </div>
          ${patient.medicalNotes ? `<span class="sys-medical-alert">⚠️ تنبيه طبي: ${escapeHtml(patient.medicalNotes)}</span>` : ""}
        </div>
      </div>
    </div>

    <div class="sys-next-plan-card">
      <div>
        <h3>📌 الخطة الجاية (هيعمل إيه المرة الجاية؟)</h3>
        <p><strong>${escapeHtml(nextAction)}</strong></p>
        <p style="font-size:0.85rem;margin-top:0.25rem;">🏥 ${escapeHtml(nextBranchLabel)} • 📅 ${escapeHtml(nextDate)}${nextTime ? ` • 🕒 ${escapeHtml(nextTime)}` : ""}</p>
      </div>
      <a href="${waHref}" target="_blank" rel="noopener noreferrer" class="btn btn-whatsapp btn-sm">
        📲 إرسال تذكير واتساب
      </a>
    </div>

    <div class="sys-card">
      <h3 style="margin-top:0;color:var(--primary-dark);">➕ تسجيل زيارة النهارده وتحديث الخطة الجاية</h3>
      <form id="addVisitForm">
        <div class="form-row">
          <div class="form-group">
            <label for="visitBranch">الفرع اللي تم فيه الكشف/الشغل</label>
            <select id="visitBranch">${branchOptions}</select>
          </div>
          <div class="form-group">
            <label for="visitDate">تاريخ اليوم</label>
            <input type="date" id="visitDate" value="${todayStr}" required />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="visitProcedureSelect">عمل إيه النهارده؟ *</label>
            <select id="visitProcedureSelect" required>${visitProcedureOptions}</select>
            <input type="text" id="visitProcedureOther" class="sys-other-input" placeholder="اكتب الإجراء الذي تم اليوم..." hidden />
          </div>
          <div class="form-group">
            <label for="visitTooth">الضرس / السن (اختياري)</label>
            <input type="text" id="visitTooth" placeholder="مثال: ضرس علوي شمال (7)" />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="visitNotes">ملاحظة على الزيارة (اختياري)</label>
            <input type="text" id="visitNotes" placeholder="أي تفاصيل تفتكرها للجلسة الجاية أو أدوية مكتوبة..." />
          </div>
          <div class="form-group">
            <label for="visitRestrictionsSelect">ممنوع من حاجة / تحذيرات؟ (أمراض أو أدوية)</label>
            <select id="visitRestrictionsSelect">${restrictionsOptions}</select>
            <div class="sys-other-row" id="visitRestrictionsOtherRow" hidden>
              <input type="text" id="visitRestrictionsOther" placeholder="اكتب اسم المرض أو الدواء الممنوع..." />
              <button type="button" id="addCustomRestrictionBtn" class="btn btn-outline btn-sm">+ إضافة</button>
            </div>
            <div class="sys-chips-list" id="visitRestrictionsChips" hidden></div>
          </div>
        </div>

        <hr style="border:none;border-top:1px solid var(--border);margin:1rem 0;" />

        <div class="form-row">
          <div class="form-group">
            <label for="nextProcedureSelect">هيعمل إيه المرة الجاية؟</label>
            <select id="nextProcedureSelect">${nextProcedureOptions}</select>
            <input type="text" id="nextProcedureOther" class="sys-other-input" value="${
              isPredefinedNextAction ? "" : escapeHtml(savedNextAction)
            }" placeholder="اكتب الإجراء المطلوب في الزيارة الجاية..." ${
              isPredefinedNextAction ? "hidden" : ""
            } />
          </div>
          <div class="form-group">
            <label for="nextDate">موعد الزيارة الجاية (اختياري)</label>
            <input type="date" id="nextDate" value="${escapeHtml(patient.nextPlan?.date || "")}" />
          </div>
        </div>

        <div class="form-group">
          <label for="nextBranch">فرع الزيارة الجاية (اختياري)</label>
          <select id="nextBranch">${nextBranchOptions}</select>
        </div>

        <button type="submit" class="btn btn-primary">حفظ الزيارة وتحديث الخطة ✓</button>
      </form>
    </div>

    <div class="sys-card">
      <h3 style="margin-top:0;color:var(--primary-dark);">🗂️ سجل الزيارات السابقة (عمل إيه قبل كده؟)</h3>
      <div class="sys-timeline">${visitsHtml}</div>
    </div>

    <div class="sys-danger-zone">
      <button type="button" id="deletePatientBtn" class="sys-delete-patient-btn">🗑️ حذف ملف المريض نهائياً</button>
      <p>الحذف بيمسح كل زيارات المريض وخططه نهائياً، ومش هينفع ترجعهم.</p>
    </div>
  `;

  const visitBranchEl = document.getElementById("visitBranch");
  const nextBranchEl = document.getElementById("nextBranch");
  const visitProcedureSelectEl = document.getElementById("visitProcedureSelect");
  const visitProcedureOtherEl = document.getElementById("visitProcedureOther");
  const nextProcedureSelectEl = document.getElementById("nextProcedureSelect");
  const nextProcedureOtherEl = document.getElementById("nextProcedureOther");
  const visitRestrictionsSelectEl = document.getElementById("visitRestrictionsSelect");
  const visitRestrictionsOtherRowEl = document.getElementById("visitRestrictionsOtherRow");
  const visitRestrictionsOtherEl = document.getElementById("visitRestrictionsOther");
  const addCustomRestrictionBtnEl = document.getElementById("addCustomRestrictionBtn");
  const visitRestrictionsChipsEl = document.getElementById("visitRestrictionsChips");

  if (visitBranchEl) visitBranchEl.value = patient.homeBranch;
  if (nextBranchEl) nextBranchEl.value = nextBranch;
  if (nextProcedureSelectEl) {
    nextProcedureSelectEl.value = isPredefinedNextAction ? savedNextAction : "__other__";
  }

  const selectedRestrictions = [];

  function renderRestrictionChips() {
    if (!visitRestrictionsChipsEl) return;
    if (!selectedRestrictions.length) {
      visitRestrictionsChipsEl.hidden = true;
      visitRestrictionsChipsEl.innerHTML = "";
      return;
    }
    visitRestrictionsChipsEl.hidden = false;
    visitRestrictionsChipsEl.innerHTML = selectedRestrictions
      .map(
        (item, index) => `
          <span class="sys-chip">
            <span>${escapeHtml(item)}</span>
            <button type="button" class="sys-chip-remove" data-remove-restriction="${index}" aria-label="حذف">×</button>
          </span>
        `
      )
      .join("");

    visitRestrictionsChipsEl.querySelectorAll("[data-remove-restriction]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.removeRestriction);
        if (!Number.isNaN(idx)) {
          selectedRestrictions.splice(idx, 1);
          renderRestrictionChips();
        }
      });
    });
  }

  function addRestrictionItem(value) {
    const cleaned = String(value || "").trim();
    if (!cleaned || selectedRestrictions.includes(cleaned)) return;
    selectedRestrictions.push(cleaned);
    renderRestrictionChips();
  }

  visitProcedureSelectEl?.addEventListener("change", () => {
    const isOther = visitProcedureSelectEl.value === "__other__";
    if (visitProcedureOtherEl) {
      visitProcedureOtherEl.hidden = !isOther;
      visitProcedureOtherEl.required = isOther;
      if (isOther) visitProcedureOtherEl.focus();
    }
  });

  nextProcedureSelectEl?.addEventListener("change", () => {
    const isOther = nextProcedureSelectEl.value === "__other__";
    if (nextProcedureOtherEl) {
      nextProcedureOtherEl.hidden = !isOther;
      if (isOther) nextProcedureOtherEl.focus();
    }
  });

  visitRestrictionsSelectEl?.addEventListener("change", () => {
    const val = visitRestrictionsSelectEl.value;
    if (val === "__other__") {
      if (visitRestrictionsOtherRowEl) visitRestrictionsOtherRowEl.hidden = false;
      visitRestrictionsOtherEl?.focus();
    } else if (val) {
      addRestrictionItem(val);
      visitRestrictionsSelectEl.value = "";
      if (visitRestrictionsOtherRowEl) visitRestrictionsOtherRowEl.hidden = true;
    } else if (visitRestrictionsOtherRowEl) {
      visitRestrictionsOtherRowEl.hidden = true;
    }
  });

  addCustomRestrictionBtnEl?.addEventListener("click", () => {
    const customVal = visitRestrictionsOtherEl?.value.trim();
    if (!customVal) {
      visitRestrictionsOtherEl?.focus();
      return;
    }
    addRestrictionItem(customVal);
    if (visitRestrictionsOtherEl) visitRestrictionsOtherEl.value = "";
    if (visitRestrictionsOtherRowEl) visitRestrictionsOtherRowEl.hidden = true;
    if (visitRestrictionsSelectEl) visitRestrictionsSelectEl.value = "";
  });

  document.getElementById("addVisitForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const procedure =
      visitProcedureSelectEl?.value === "__other__"
        ? (visitProcedureOtherEl?.value || "").trim()
        : (visitProcedureSelectEl?.value || "").trim();
    if (!procedure) return;

    const customRestrictionVal = (visitRestrictionsOtherEl?.value || "").trim();
    if (customRestrictionVal) {
      addRestrictionItem(customRestrictionVal);
    }

    const nextActionVal =
      nextProcedureSelectEl?.value === "__other__"
        ? (nextProcedureOtherEl?.value || "").trim()
        : (nextProcedureSelectEl?.value || "").trim();

    const nextDateVal = document.getElementById("nextDate").value;
    const preservedTime =
      patient.nextPlan?.date === nextDateVal ? patient.nextPlan?.time || "" : "";

    const newVisit = {
      id: `v_${Date.now()}`,
      date: document.getElementById("visitDate").value || todayStr,
      branch: document.getElementById("visitBranch").value,
      procedure,
      tooth: document.getElementById("visitTooth").value.trim(),
      notes: document.getElementById("visitNotes").value.trim(),
      restrictions: selectedRestrictions.join(" • "),
    };

    patient.visits.unshift(newVisit);
    patient.nextPlan = {
      action: nextActionVal,
      date: nextDateVal,
      time: preservedTime,
      branch: document.getElementById("nextBranch").value,
    };

    saveState();
    renderAll();
  });

  patientDetailArea.querySelectorAll("[data-visit-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const visitIndex = Number(btn.getAttribute("data-visit-index"));
      const target = patient.visits[visitIndex];
      if (!target) return;
      const ok = confirmPermanentDelete(
        `متأكد إنك عايز تحذف زيارة "${target.procedure}" بتاريخ ${target.date}؟`,
        `تأكيد أخير: زيارة "${target.procedure}" بتاريخ ${target.date} هتتمسح نهائي ومش هينفع ترجعها. متأكد؟`
      );
      if (!ok) return;
      patient.visits.splice(visitIndex, 1);
      saveState("visit_deleted", { patientId: patient.id, visitId: target.id || "" });
      renderAll();
    });
  });

  document.getElementById("deletePatientBtn")?.addEventListener("click", () => {
    const ok = confirmPermanentDelete(
      `متأكد إنك عايز تحذف ملف المريض "${patient.name}"؟ كل زياراته وخططه هتتمسح نهائي.`,
      `تأكيد أخير: ملف "${patient.name}" وكل زياراته هيتمسحوا نهائي ومش هينفع ترجعهم. متأكد إنك عايز تكمل؟`
    );
    if (!ok) return;
    state.patients = state.patients.filter((p) => p.id !== patient.id);
    selectedPatientId = state.patients[0]?.id || null;
    saveState();
    renderAll();
  });
}

// Add new branch
addBranchForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const branchName = newBranchNameInput.value.trim();
  if (!branchName || state.branches.includes(branchName)) return;
  state.branches.push(branchName);
  newBranchNameInput.value = "";
  saveState();
  renderAll();
});

// Toggle new patient form
toggleNewPatientBtn?.addEventListener("click", () => {
  newPatientForm.hidden = !newPatientForm.hidden;
});

cancelNewPatientBtn?.addEventListener("click", () => {
  newPatientForm.hidden = true;
});

// Save new patient
newPatientForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("npName").value.trim();
  const phone = document.getElementById("npPhone").value.trim();
  const homeBranch = document.getElementById("npBranch").value;
  const medicalNotes = document.getElementById("npMedical").value.trim();
  if (!name || !phone) return;

  const newPatient = {
    id: `p_${Date.now()}`,
    name,
    phone,
    homeBranch,
    medicalNotes,
    nextPlan: { action: "", date: "", branch: homeBranch },
    visits: [],
  };

  state.patients.unshift(newPatient);
  selectedPatientId = newPatient.id;
  newPatientForm.reset();
  newPatientForm.hidden = true;
  saveState();
  renderAll();
});

bookingFilterPills?.querySelectorAll("[data-booking-filter]").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeBookingFilter = btn.dataset.bookingFilter;
    renderBookings();
  });
});

// Search
patientSearchEl?.addEventListener("input", renderPatientList);

// تصدير نسخة Excel مفهومة (.xlsx)
const XLSX_CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function xlsxCrc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = XLSX_CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function xlsxZip(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  files.forEach((file) => {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = xlsxCrc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x0021, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, data);

    const dir = new Uint8Array(46 + nameBytes.length);
    const dv = new DataView(dir.buffer);
    dv.setUint32(0, 0x02014b50, true);
    dv.setUint16(4, 20, true);
    dv.setUint16(6, 20, true);
    dv.setUint16(8, 0x0800, true);
    dv.setUint16(10, 0, true);
    dv.setUint16(12, 0, true);
    dv.setUint16(14, 0x0021, true);
    dv.setUint32(16, crc, true);
    dv.setUint32(20, data.length, true);
    dv.setUint32(24, data.length, true);
    dv.setUint16(28, nameBytes.length, true);
    dv.setUint16(30, 0, true);
    dv.setUint16(32, 0, true);
    dv.setUint16(34, 0, true);
    dv.setUint16(36, 0, true);
    dv.setUint32(38, 0, true);
    dv.setUint32(42, offset, true);
    dir.set(nameBytes, 46);
    central.push(dir);
    offset += local.length + data.length;
  });
  const centralSize = central.reduce((sum, item) => sum + item.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + centralSize + 22);
  let cursor = 0;
  parts.concat(central).forEach((chunk) => {
    out.set(chunk, cursor);
    cursor += chunk.length;
  });
  out.set(end, cursor);
  return out;
}

function xlsxEscape(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function xlsxColumn(index) {
  let name = "";
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    name = String.fromCharCode(65 + rem) + name;
    n = Math.floor((n - 1) / 26);
  }
  return name;
}

function xlsxSheet(rows, widths) {
  const cols = widths && widths.length
    ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const body = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((cell, colIndex) => {
          const ref = `${xlsxColumn(colIndex)}${rowIndex + 1}`;
          if (cell && typeof cell === "object" && typeof cell.n === "number") {
            return `<c r="${ref}"><v>${cell.n}</v></c>`;
          }
          const text = xlsxEscape(cell);
          if (!text) return "";
          return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="18"/>${cols}<sheetData>${body}</sheetData></worksheet>`;
}

function buildClinicWorkbook() {
  const encoder = new TextEncoder();
  const patients = Array.isArray(state.patients) ? state.patients : [];
  const bookings = Array.isArray(state.bookings) ? state.bookings : [];

  const patientRows = [
    ["الاسم", "الموبايل", "الفرع", "عدد الزيارات", "آخر زيارة", "الخطة القادمة", "تاريخ الخطة القادمة", "فرع الخطة", "ملاحظات طبية"],
    ...patients.map((p) => [
      p.name || "",
      p.phone || "",
      p.homeBranch || "",
      { n: (p.visits || []).length },
      (p.visits && p.visits[0] && p.visits[0].date) || "",
      (p.nextPlan && p.nextPlan.action) || "",
      (p.nextPlan && p.nextPlan.date) || "",
      (p.nextPlan && p.nextPlan.branch) || "",
      p.medicalNotes || "",
    ]),
  ];

  const bookingRows = [
    ["الاسم", "الموبايل", "الفرع", "التاريخ", "الميعاد", "الخدمة", "الحالة", "ملاحظات"],
    ...bookings.map((b) => [
      b.name || "",
      b.phone || "",
      b.branch || "",
      b.appointmentDate || "",
      b.preferredTime || "",
      b.service || "",
      b.status === "confirmed" ? "مؤكد" : "جديد",
      b.notes || "",
    ]),
  ];

  const files = [
    {
      name: "[Content_Types].xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`
      ),
    },
    {
      name: "_rels/.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`
      ),
    },
    {
      name: "xl/workbook.xml",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="المرضى" sheetId="1" r:id="rId1"/><sheet name="الحجوزات" sheetId="2" r:id="rId2"/></sheets></workbook>`
      ),
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: encoder.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>`
      ),
    },
    { name: "xl/worksheets/sheet1.xml", data: encoder.encode(xlsxSheet(patientRows, [24, 16, 16, 12, 14, 30, 16, 16, 40])) },
    { name: "xl/worksheets/sheet2.xml", data: encoder.encode(xlsxSheet(bookingRows, [24, 16, 16, 14, 12, 30, 10, 36])) },
  ];

  return xlsxZip(files);
}

exportDataBtn?.addEventListener("click", () => {
  const bytes = buildClinicWorkbook();
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `clinic-patients-${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

function renderAll() {
  renderStats();
  renderBranches();
  renderBookings();
  renderPatientList();
  renderPatientDetail();
}

// قفل لوحة التحكم الخاصة بالدكتور
const doctorAuthGate = document.getElementById("doctorAuthGate");
const doctorAppShell = document.getElementById("doctorAppShell");
const doctorLoginForm = document.getElementById("doctorLoginForm");
const authErrorMsg = document.getElementById("authErrorMsg");
const lockPortalBtn = document.getElementById("lockPortalBtn");

function setPortalUnlocked(unlocked) {
  if (unlocked) {
    state = loadState();
    if (!state.patients.some((p) => p.id === selectedPatientId)) {
      selectedPatientId = state.patients[0]?.id || null;
    }
    doctorAuthGate.hidden = true;
    doctorAppShell.hidden = false;
    updateNotifyUI();
    renderAll();
    window.ClinicStore?.syncFromRemote?.();
  } else {
    doctorAuthGate.hidden = false;
    doctorAppShell.hidden = true;
    if (liveBookingToast) liveBookingToast.hidden = true;
    document.title = DEFAULT_PAGE_TITLE;
  }
}

doctorLoginForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = (document.getElementById("doctorEmailInput")?.value || "").trim();
  const password = document.getElementById("doctorPasswordInput")?.value || "";

  const unlock = () => {
    if (authErrorMsg) authErrorMsg.hidden = true;
    sessionStorage.setItem(AUTH_SESSION_KEY, "1");
    setPortalUnlocked(true);
    // بعد الدخول: نقرأ نسخة القاعدة قبل أي تعديل، عشان متصفح جديد ما يكتبش نسخته الفاضية فوق بيانات الطبيب
    window.ClinicStore?.syncFromRemote?.()
      .then((next) => {
        if (!next) return;
        state = next;
        if (!state.patients.some((p) => p.id === selectedPatientId)) {
          selectedPatientId = state.patients[0]?.id || null;
        }
        if (ensurePatientsForBookings()) saveState("booking_link");
        if (doctorAppShell && !doctorAppShell.hidden) renderAll();
      })
      .catch(() => {});
    if ("Notification" in window && Notification.permission === "default") {
      requestDesktopNotificationPermission();
    }
  };

  // دخول سحابي آمن: Supabase Auth (إيميل + باسورد) — يفعّل سياسات RLS للطبيب فقط
  const remoteReady = window.ClinicStore?.isRemoteEnabled?.();
  if (remoteReady && email && password) {
    const res = await window.ClinicStore.doctorSignIn(email, password);
    if (res?.ok) {
      unlock();
    } else if (authErrorMsg) {
      authErrorMsg.hidden = false;
    }
    return;
  }

  // مفيش دخول محلي — لازم حساب الطبيب على Supabase
  if (authErrorMsg) {
    authErrorMsg.hidden = false;
  }
});

lockPortalBtn?.addEventListener("click", () => {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
  window.ClinicStore?.doctorSignOut?.();
  setPortalUnlocked(false);
});

subscribeClinicSync(() => {
  const nextState = loadState();
  const notifiedIds = getNotifiedBookingIds();
  // أول تشغيل بعد التحديث: نسجل كل الحجوزات المعروفة من غير ما نبعت إشعارات قديمة
  const firstRunWithoutStore = !hasNotifiedBookingsStore();
  if (firstRunWithoutStore) {
    saveNotifiedBookingIds(new Set((nextState.bookings || []).map((b) => b.id).filter(Boolean)));
  }
  const newPending = firstRunWithoutStore
    ? []
    : (nextState.bookings || []).filter(
        (b) =>
          b.status !== "confirmed" &&
          !b.doneAt &&
          b.id &&
          !notifiedIds.has(b.id)
      );

  state = nextState;
  if (ensurePatientsForBookings()) {
    saveState("booking_link");
  }
  if (!state.patients.some((p) => p.id === selectedPatientId)) {
    selectedPatientId = state.patients[0]?.id || null;
  }

  if (doctorAppShell && !doctorAppShell.hidden) {
    renderAll();
  }

  if (newPending.length) {
    markBookingsNotified(newPending);
    if (doctorAppShell && !doctorAppShell.hidden) {
      const latest = newPending[0];
      showLiveBookingToast(
        `🔔 وصل طلب حجز جديد من ${latest.name} (${latest.branch} — ${latest.preferredTime || ""}) — تم تحديث القائمة فوراً.`
      );
      playNotificationChime();
      newPending.forEach((booking) => sendDesktopNotificationForBooking(booking));
    }
  }
});

// إظهار/إخفاء الإيميل وكلمة المرور في شاشة الدخول
document.querySelectorAll(".sys-reveal-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.reveal || "";
    const field = targetId ? document.getElementById(targetId) : null;
    if (!field) return;
    const hiddenNow = field.type === "password" || field.type === "email";
    field.type = hiddenNow ? "text" : targetId === "doctorPasswordInput" ? "password" : "email";
    btn.setAttribute("aria-pressed", String(hiddenNow));
    btn.setAttribute("aria-label", hiddenNow ? "إخفاء" : "إظهار");
    btn.textContent = hiddenNow ? "🙈" : "👁️";
  });
});

setPortalUnlocked(sessionStorage.getItem(AUTH_SESSION_KEY) === "1");

if (ensurePatientsForBookings()) {
  saveState("booking_link");
}
