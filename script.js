// ============================================================
// إعدادات العيادة السريعة — غيّر البيانات هنا لأي عميل جديد
// ============================================================
const CLINIC_CONFIG = {
  clinicName: "عيادة د. مصطفى محمد",
  phoneDisplay: "01287165616", // رقم التليفون الظاهر في الصفحة
  phoneLink: "+201287165616", // نفس الرقم بصيغة دولية لزر الاتصال
  whatsappNumber: "201287165616", // رقم الواتساب بصيغة دولية بدون +
  address: "مدينة العاشر من رمضان، الشرقية",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=10th+of+Ramadan+City+Sharqia+Egypt", // ضع رابط مشاركة الموقع الحقيقي للعيادة هنا
  // إشعار الطبيب بكل حجز جديد — من غير أي خدمة مدفوعة
  doctorPhoto: "assets/dr-mostafa.jpg", // صورة الطبيب (نسخة العرض) — غيّرها بصورة طبيب كل عميل
};

// تحديث اسم العيادة والعنوان ورابط الخريطة ديناميكياً في العناصر المرتبطة
document.querySelectorAll("[data-clinic-name]").forEach((el) => {
  el.textContent = CLINIC_CONFIG.clinicName;
});

document.querySelectorAll("[data-clinic-address]").forEach((el) => {
  el.textContent = CLINIC_CONFIG.address;
});

document.querySelectorAll("[data-clinic-map]").forEach((el) => {
  if (CLINIC_CONFIG.mapUrl) {
    el.href = CLINIC_CONFIG.mapUrl;
  }
});

document.querySelectorAll("[data-clinic-phone]").forEach((el) => {
  el.textContent = CLINIC_CONFIG.phoneDisplay;
});

document.querySelectorAll("[data-clinic-tel]").forEach((el) => {
  el.href = `tel:${CLINIC_CONFIG.phoneLink}`;
});

// ضبط زر الواتساب العائم
const floatingWa = document.getElementById("floatingWhatsapp");
if (floatingWa) {
  const defaultMsg = encodeURIComponent(
    `مرحباً ${CLINIC_CONFIG.clinicName}، أرغب في الاستفسار وحجز موعد.`
  );
  floatingWa.href = `https://wa.me/${CLINIC_CONFIG.whatsappNumber}?text=${defaultMsg}`;
}

// صورة الطبيب من الإعدادات
document.querySelectorAll("[data-doctor-photo]").forEach((el) => {
  if (CLINIC_CONFIG.doctorPhoto) el.src = CLINIC_CONFIG.doctorPhoto;
});

// قائمة الموبايل
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// فلترة خدمات العيادة حسب التصنيف + اختصار القائمة على الموبايل
const filterButtons = document.querySelectorAll(".filter-pill");
const serviceCards = document.querySelectorAll(".service-card");
const servicesMoreWrap = document.getElementById("servicesMoreWrap");
const toggleMoreServicesBtn = document.getElementById("toggleMoreServicesBtn");
const MOBILE_INITIAL_SERVICES = 4;
let activeServiceFilter = "all";
let isServicesExpanded = false;

function updateServicesDisplay() {
  let visibleInAllCount = 0;

  serviceCards.forEach((card) => {
    const matchesFilter =
      activeServiceFilter === "all" || card.dataset.category === activeServiceFilter;
    card.hidden = !matchesFilter;

    if (matchesFilter && activeServiceFilter === "all") {
      visibleInAllCount += 1;
      const shouldHideOnMobile =
        !isServicesExpanded && visibleInAllCount > MOBILE_INITIAL_SERVICES;
      card.classList.toggle("mobile-extra-hidden", shouldHideOnMobile);
    } else {
      card.classList.remove("mobile-extra-hidden");
    }
  });

  if (servicesMoreWrap && toggleMoreServicesBtn) {
    const remainingCount = Math.max(0, visibleInAllCount - MOBILE_INITIAL_SERVICES);
    const shouldShowMoreToggle = activeServiceFilter === "all" && remainingCount > 0;
    servicesMoreWrap.hidden = !shouldShowMoreToggle;

    if (shouldShowMoreToggle) {
      toggleMoreServicesBtn.setAttribute("aria-expanded", String(isServicesExpanded));
      toggleMoreServicesBtn.textContent = isServicesExpanded
        ? "عرض خدمات أقل ↑"
        : `عرض كل الخدمات (${remainingCount} أخرى) ↓`;
    }
  }
}

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    activeServiceFilter = btn.dataset.filter || "all";
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    updateServicesDisplay();
  });
});

toggleMoreServicesBtn?.addEventListener("click", () => {
  isServicesExpanded = !isServicesExpanded;
  updateServicesDisplay();
});

updateServicesDisplay();

// اختيار خدمة من الكروت وتوجيه المستخدم لنموذج الحجز
const serviceSelect = document.getElementById("serviceSelect");
const serviceOtherInput = document.getElementById("serviceOtherInput");
const serviceOtherErrorMsg = document.getElementById("serviceOtherErrorMsg");

serviceSelect?.addEventListener("change", () => {
  const isOther = serviceSelect.value === "__other__";
  if (serviceOtherInput) {
    serviceOtherInput.hidden = !isOther;
    if (!isOther) {
      serviceOtherInput.value = "";
      serviceOtherInput.classList.remove("input-error");
    } else {
      serviceOtherInput.focus();
    }
  }
  if (serviceOtherErrorMsg) serviceOtherErrorMsg.hidden = true;
});
const bookingSection = document.getElementById("booking");
const patientNameInput = document.getElementById("patientName");

document.querySelectorAll(".book-service-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const chosenService = btn.dataset.service;
    if (serviceSelect && chosenService) {
      serviceSelect.value = chosenService;
    }
    bookingSection?.scrollIntoView({ behavior: "smooth" });
    setTimeout(() => patientNameInput?.focus(), 450);
  });
});

// مزامنة قائمة الفروع والمواعيد المتاحة مع نظام العيادة
const branchSelect = document.getElementById("branchSelect");
const appointmentDateInput = document.getElementById("appointmentDate");
const preferredTimeSelect = document.getElementById("preferredTime");
const slotsAvailabilityBadge = document.getElementById("slotsAvailabilityBadge");
const slotErrorMsg = document.getElementById("slotErrorMsg");
const formSummaryError = document.getElementById("formSummaryError");

if (appointmentDateInput && window.ClinicStore) {
  const today = window.ClinicStore.getTodayLocalDate();
  appointmentDateInput.min = today;
  // الخانة بتفتح على تاريخ النهاردة (بتوقيت القاهرة) ومينفعش يختار تاريخ فات
  appointmentDateInput.value = today;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !window.ClinicStore) return;
    const freshToday = window.ClinicStore.getTodayLocalDate();
    appointmentDateInput.min = freshToday;
    if (appointmentDateInput.value && appointmentDateInput.value < freshToday) {
      appointmentDateInput.value = freshToday;
      renderAvailableSlots();
      updateDatePreview();
    }
  });
}

const datePreviewEl = document.getElementById("datePreview");

function normalizeAppointmentDate(raw) {
  return window.ClinicStore?.normalizeDateValue
    ? window.ClinicStore.normalizeDateValue(raw)
    : String(raw || "").trim();
}

function formatArabicDate(iso) {
  const value = String(iso || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch (error) {
    return value;
  }
}

const datePickerDay = document.getElementById("appointmentDay");
const datePickerMonth = document.getElementById("appointmentMonth");
const datePickerYear = document.getElementById("appointmentYear");

function pad2(value) {
  return String(value).padStart(2, "0");
}

function applyPickerValue() {
  if (!appointmentDateInput || !datePickerDay || !datePickerMonth || !datePickerYear) return;
  const year = Number(datePickerYear.value);
  const month = Number(datePickerMonth.value);
  const chosenDay = Number(datePickerDay.value);
  const daysInMonth = new Date(year, month, 0).getDate();
  const day = Math.min(chosenDay, daysInMonth);
  if (day !== chosenDay) datePickerDay.value = String(day);
  let iso = `${year}-${pad2(month)}-${pad2(day)}`;
  const todayIso = window.ClinicStore?.getTodayLocalDate ? window.ClinicStore.getTodayLocalDate() : "";
  if (todayIso && iso < todayIso) {
    const [ty, tm, td] = todayIso.split("-").map(Number);
    datePickerYear.value = String(ty);
    datePickerMonth.value = String(tm);
    datePickerDay.value = String(td);
    iso = todayIso;
  }
  appointmentDateInput.value = iso;
  renderAvailableSlots();
  updateDatePreview();
}

function setPickerFromIso(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return;
  datePickerYear.value = String(Number(match[1]));
  datePickerMonth.value = String(Number(match[2]));
  datePickerDay.value = String(Number(match[3]));
  applyPickerValue();
}

function initDatePicker() {
  if (!datePickerDay || !datePickerMonth || !datePickerYear) return;
  const todayIso = window.ClinicStore?.getTodayLocalDate
    ? window.ClinicStore.getTodayLocalDate()
    : new Date().toISOString().slice(0, 10);
  const baseYear = Number(String(todayIso).slice(0, 4)) || new Date().getFullYear();
  const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  datePickerDay.innerHTML = Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join("");
  datePickerMonth.innerHTML = monthNames
    .map((name, index) => `<option value="${index + 1}">${index + 1} — ${name}</option>`)
    .join("");
  datePickerYear.innerHTML = [0, 1, 2, 3]
    .map((offset) => `<option value="${baseYear + offset}">${baseYear + offset}</option>`)
    .join("");
  [datePickerDay, datePickerMonth, datePickerYear].forEach((select) => {
    select.addEventListener("change", () => {
      if (dateErrorMsg) dateErrorMsg.hidden = true;
      appointmentDateInput?.classList.remove("input-error");
      if (preferredTimeSelect) preferredTimeSelect.value = "";
      if (slotErrorMsg) slotErrorMsg.hidden = true;
      applyPickerValue();
      if (typeof hideSummaryErrorIfClean === "function") hideSummaryErrorIfClean();
    });
  });
  setPickerFromIso(todayIso);
}

function updateDatePreview() {
  if (!datePreviewEl) return;
  const iso = normalizeAppointmentDate(appointmentDateInput?.value || "");
  const formatted = formatArabicDate(iso);
  if (!formatted) {
    datePreviewEl.hidden = true;
    datePreviewEl.textContent = "";
    datePreviewEl.classList.remove("is-past");
    return;
  }
  const todayIso = window.ClinicStore?.getTodayLocalDate ? window.ClinicStore.getTodayLocalDate() : "";
  const isToday = Boolean(todayIso) && iso === todayIso;
  const isPast = Boolean(todayIso) && iso < todayIso;
  datePreviewEl.hidden = false;
  datePreviewEl.classList.toggle("is-past", isPast);
  datePreviewEl.textContent = `الموعد: ${formatted}${isToday ? " (النهاردة)" : ""}${isPast ? " — التاريخ فات" : ""}`;
}

function renderAvailableSlots() {
  if (!preferredTimeSelect || !window.ClinicStore) return;

  const branch = branchSelect ? branchSelect.value : "";
  const appointmentDate = normalizeAppointmentDate(appointmentDateInput?.value || "");

  if (!appointmentDate) {
    if (slotsAvailabilityBadge) {
      slotsAvailabilityBadge.textContent = "—";
      slotsAvailabilityBadge.classList.remove("is-full");
    }
    preferredTimeSelect.innerHTML = "";
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.disabled = true;
    emptyOption.selected = true;
    emptyOption.textContent = "اختر تاريخ الموعد الأول عشان تشوف المواعيد المتاحة";
    preferredTimeSelect.appendChild(emptyOption);
    preferredTimeSelect.disabled = true;
    return;
  }

  const allSlots = window.ClinicStore.getAvailableSlots(branch, appointmentDate);
  const todayStr = window.ClinicStore.getTodayLocalDate
    ? window.ClinicStore.getTodayLocalDate()
    : new Date().toISOString().slice(0, 10);
  const nowMinutes = window.ClinicStore?.getNowMinutesCairo
    ? window.ClinicStore.getNowMinutesCairo()
    : (() => {
        const d = new Date();
        return d.getHours() * 60 + d.getMinutes();
      })();
  const slotStartMinutes = (value) => {
    const match = String(value || "").match(/(\d{1,2}):(\d{2})\s*(ص|م|am|pm)?/i);
    if (!match) return -1;
    let hours = Number(match[1]) % 12;
    const minutes = Number(match[2]);
    const suffix = (match[3] || "").toLowerCase();
    if (suffix === "م" || suffix === "pm") hours += 12;
    return hours * 60 + minutes;
  };
  // في نفس اليوم: مانعرضش مواعيد فات وقتها
  const availableSlots =
    appointmentDate === todayStr
      ? allSlots.filter((slot) => slotStartMinutes(slot) > nowMinutes)
      : allSlots;
  const previousValue = preferredTimeSelect.value;

  if (slotsAvailabilityBadge) {
    slotsAvailabilityBadge.textContent = availableSlots.length
      ? `متاح ${availableSlots.length}`
      : "مكتمل";
    slotsAvailabilityBadge.classList.toggle("is-full", availableSlots.length === 0);
  }

  preferredTimeSelect.innerHTML = "";

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.disabled = true;
  placeholderOption.selected = true;
  placeholderOption.textContent = availableSlots.length
    ? "— اختر الموعد المتاح —"
    : "— مفيش مواعيد متاحة في هذا اليوم، اختر يوماً آخر —";
  preferredTimeSelect.appendChild(placeholderOption);

  availableSlots.forEach((slot) => {
    const option = document.createElement("option");
    option.value = slot;
    option.textContent = slot;
    preferredTimeSelect.appendChild(option);
  });

  if (previousValue && availableSlots.includes(previousValue)) {
    preferredTimeSelect.value = previousValue;
  } else {
    preferredTimeSelect.value = "";
  }

  preferredTimeSelect.disabled = availableSlots.length === 0;
}

function syncBranchOptions() {
  if (!branchSelect || !window.ClinicStore) return;
  const { branches } = window.ClinicStore.loadClinicState();
  if (!Array.isArray(branches) || !branches.length) return;

  const previousValue = branchSelect.value;
  branchSelect.innerHTML = "";

  const placeholderOption = document.createElement("option");
  placeholderOption.value = "";
  placeholderOption.textContent = "— اختر الفرع / العيادة —";
  placeholderOption.disabled = true;
  placeholderOption.selected = true;
  branchSelect.appendChild(placeholderOption);

  branches.forEach((branch) => {
    const option = document.createElement("option");
    option.value = branch;
    option.textContent = branch;
    branchSelect.appendChild(option);
  });

  if (previousValue && branches.includes(previousValue)) {
    branchSelect.value = previousValue;
  } else {
    branchSelect.value = "";
  }
}

syncBranchOptions();
renderAvailableSlots();
initDatePicker();
updateDatePreview();

const nameErrorMsg = document.getElementById("nameErrorMsg");
const phoneErrorMsg = document.getElementById("phoneErrorMsg");
const branchErrorMsg = document.getElementById("branchErrorMsg");
const dateErrorMsg = document.getElementById("dateErrorMsg");
const patientPhoneInput = document.getElementById("patientPhone");

function isThreePartName(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length >= 3 && parts.every((part) => part.length >= 2);
}

function normalizeElevenDigitPhone(phone = "") {
  return phone.replace(/[\s-]/g, "").trim();
}

function isValidElevenDigitPhone(phone = "") {
  return /^\d{11}$/.test(normalizeElevenDigitPhone(phone));
}

function hideSummaryErrorIfClean() {
  if (formSummaryError && !formSummaryError.hidden) {
    const hasErrors = bookingForm?.querySelector(".input-error");
    if (!hasErrors) {
      formSummaryError.hidden = true;
      formSummaryError.innerHTML = "";
    }
  }
}

patientNameInput?.addEventListener("input", () => {
  if (isThreePartName(patientNameInput.value)) {
    patientNameInput.classList.remove("input-error");
    if (nameErrorMsg) nameErrorMsg.hidden = true;
    hideSummaryErrorIfClean();
  }
});

patientPhoneInput?.addEventListener("input", () => {
  const digitsOnly = patientPhoneInput.value.replace(/\D/g, "").slice(0, 11);
  if (patientPhoneInput.value !== digitsOnly) {
    patientPhoneInput.value = digitsOnly;
  }
  if (isValidElevenDigitPhone(digitsOnly)) {
    patientPhoneInput.classList.remove("input-error");
    if (phoneErrorMsg) phoneErrorMsg.hidden = true;
    hideSummaryErrorIfClean();
  }
});

branchSelect?.addEventListener("change", () => {
  branchSelect.classList.remove("input-error");
  if (branchErrorMsg) branchErrorMsg.hidden = true;
  if (preferredTimeSelect) preferredTimeSelect.value = "";
  if (slotErrorMsg) slotErrorMsg.hidden = true;
  renderAvailableSlots();
  hideSummaryErrorIfClean();
});

appointmentDateInput?.addEventListener("input", updateDatePreview);

appointmentDateInput?.addEventListener("change", () => {
  appointmentDateInput.classList.remove("input-error");
  if (dateErrorMsg) dateErrorMsg.hidden = true;
  updateDatePreview();
  if (preferredTimeSelect) preferredTimeSelect.value = "";
  if (slotErrorMsg) slotErrorMsg.hidden = true;
  renderAvailableSlots();
  hideSummaryErrorIfClean();
});

preferredTimeSelect?.addEventListener("change", () => {
  preferredTimeSelect.classList.remove("input-error");
  if (slotErrorMsg) slotErrorMsg.hidden = true;
  hideSummaryErrorIfClean();
});

window.ClinicStore?.subscribeClinicSync(() => {
  syncBranchOptions();
  renderAvailableSlots();
});

window.ClinicStore?.syncFromRemote?.();

// نموذج الحجز وحفظه مباشرة في نظام الدكتور
const bookingForm = document.getElementById("bookingForm");
const bookingResult = document.getElementById("bookingResult");
const resultPreview = document.getElementById("resultPreview");
const copyBookingBtn = document.getElementById("copyBookingBtn");

function renderSummaryErrors(missingItems) {
  if (!formSummaryError) return;
  if (!missingItems.length) {
    formSummaryError.hidden = true;
    formSummaryError.innerHTML = "";
    return;
  }
  const itemsHtml = missingItems.map((item) => `<li>${item}</li>`).join("");
  formSummaryError.innerHTML = `
    <div>⚠️ من فضلك أكمل البيانات الناقصة التالية قبل تأكيد الحجز:</div>
    <ul>${itemsHtml}</ul>
  `;
  formSummaryError.hidden = false;
}

if (bookingForm) {
  bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const nameField = document.getElementById("patientName");
    const phoneField = document.getElementById("patientPhone");
    const branchField = document.getElementById("branchSelect");
    const dateField = document.getElementById("appointmentDate");
    const timeField = document.getElementById("preferredTime");
    const notesField = document.getElementById("notes");

    const name = nameField.value.trim().replace(/\s+/g, " ");
    const phone = normalizeElevenDigitPhone(phoneField.value);
    const branch = branchField ? branchField.value.trim() : "";
    const appointmentDate = normalizeAppointmentDate(dateField?.value || "");
    if (dateField && appointmentDate && dateField.value !== appointmentDate) {
      try {
        dateField.value = appointmentDate;
      } catch (error) {
        /* نص مش تاريخ: بنكمل بالقيمة اللي طلعت من التحويل */
      }
    }
    const isOtherService = serviceSelect.value === "__other__";
    const serviceTyped = serviceOtherInput ? serviceOtherInput.value.trim() : "";
    const service = isOtherService ? serviceTyped : serviceSelect.value;
    const preferredTime = timeField ? timeField.value.trim() : "";
    const notes = notesField.value.trim();

    const validName = isThreePartName(name);
    const validPhone = isValidElevenDigitPhone(phone);
    const validBranch = Boolean(branch);
    const todayIso = window.ClinicStore?.getTodayLocalDate
      ? window.ClinicStore.getTodayLocalDate()
      : new Date().toISOString().slice(0, 10);
    const dateIsPast = Boolean(appointmentDate) && appointmentDate < todayIso;
    const validDate = Boolean(appointmentDate) && !dateIsPast;
    const validSlot = Boolean(preferredTime);
    const validService = !isOtherService || Boolean(serviceTyped);

    const missingItems = [];
    if (!validName) missingItems.push("الاسم ثلاثي بالكامل (3 أسماء على الأقل)");
    if (!validPhone) missingItems.push("رقم الموبايل مكوّن من 11 رقم");
    if (!validBranch) missingItems.push("اختيار الفرع / العيادة");
    if (!validDate) {
      missingItems.push(dateIsPast ? "تاريخ الموعد لازم يكون النهاردة أو بعده" : "اختيار تاريخ الموعد");
    }
    if (!validSlot) missingItems.push("اختيار الموعد المتاح (الساعة)");
    if (!validService) missingItems.push("كتابة الخدمة المطلوبة في خانة «أخرى»");

    nameField.classList.toggle("input-error", !validName);
    if (nameErrorMsg) nameErrorMsg.hidden = validName;

    phoneField.classList.toggle("input-error", !validPhone);
    if (phoneErrorMsg) phoneErrorMsg.hidden = validPhone;

    if (branchField) branchField.classList.toggle("input-error", !validBranch);
    if (branchErrorMsg) branchErrorMsg.hidden = validBranch;

    if (dateField) dateField.classList.toggle("input-error", !validDate);
    if (dateErrorMsg) {
      const pastDateText = formatArabicDate(appointmentDate);
      dateErrorMsg.textContent = dateIsPast
        ? `التاريخ اللي اخترته فات${pastDateText ? ` (${pastDateText})` : ""}، اختر تاريخ من النهاردة أو بعده.`
        : "من فضلك اختر تاريخ الموعد.";
      dateErrorMsg.hidden = validDate;
    }

    if (serviceOtherInput) serviceOtherInput.classList.toggle("input-error", !validService);
    if (serviceOtherErrorMsg) serviceOtherErrorMsg.hidden = validService;
    if (timeField) timeField.classList.toggle("input-error", !validSlot);
    if (slotErrorMsg) {
      slotErrorMsg.textContent = "من فضلك اختر موعداً متاحاً قبل تأكيد الحجز.";
      slotErrorMsg.hidden = validSlot;
    }

    renderSummaryErrors(missingItems);

    if (missingItems.length) {
      const firstInvalid = bookingForm.querySelector(".input-error");
      firstInvalid?.focus();
      formSummaryError?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    const submitBtn = bookingForm.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : "";

    if (window.ClinicStore) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "جاري تأكيد وإرسال الحجز...";
      }

      let saveResult;
      try {
        saveResult = await window.ClinicStore.addPatientBookingAsync({
          name,
          phone,
          branch,
          appointmentDate,
          service,
          preferredTime,
          notes,
        });
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }

      if (saveResult?.error === "SLOT_TAKEN") {
        if (timeField) {
          timeField.value = "";
          timeField.classList.add("input-error");
        }
        renderAvailableSlots();
        if (slotErrorMsg) {
          slotErrorMsg.textContent =
            "هذا الموعد تم حجزه للتو، من فضلك اختر موعداً آخر متاحاً.";
          slotErrorMsg.hidden = false;
        }
        renderSummaryErrors(["هذا الموعد تم حجزه بالفعل — اختر ساعة أخرى متاحة"]);
        return;
      }

      if (saveResult?.error === "REMOTE_FAILED") {
        // حفظ محلي احتياطي لو قاعدة البيانات السحابية غير متاحة، حتى لا يضيع حجز المريض
        window.ClinicStore.addPatientBooking({
          name,
          phone,
          branch,
          appointmentDate,
          service,
          preferredTime,
          notes,
        });
      }
    }

    renderSummaryErrors([]);

    const summaryLines = [
      `تم استلام طلب حجزك في ${CLINIC_CONFIG.clinicName} وإرساله مباشرة إلى صفحة الطبيب:`,
      `• الاسم: ${name}`,
      `• الموبايل: ${phone}`,
      `• الفرع: ${branch}`,
      `• التاريخ: ${appointmentDate}`,
      `• الموعد: ${preferredTime}`,
      `• الخدمة المطلوبة: ${service}`,
    ];

    if (notes) {
      summaryLines.push(`• ملاحظات: ${notes}`);
    }

    resultPreview.textContent = summaryLines.join("\n");
    bookingResult.hidden = false;
    bookingForm.reset();
    if (branchField) branchField.value = "";
    if (dateField && appointmentDate) dateField.value = appointmentDate;
    if (serviceSelect) {
      const serviceIsListed = [...serviceSelect.options].some((opt) => opt.value === service);
      serviceSelect.value = serviceIsListed ? service : "";
    }
    if (serviceOtherInput) {
      serviceOtherInput.value = "";
      serviceOtherInput.hidden = true;
      serviceOtherInput.classList.remove("input-error");
    }
    if (serviceOtherErrorMsg) serviceOtherErrorMsg.hidden = true;
    if (timeField) timeField.value = "";
    renderAvailableSlots();
    bookingResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

if (copyBookingBtn) {
  copyBookingBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(resultPreview.textContent || "");
      copyBookingBtn.textContent = "تم النسخ ✓";
      setTimeout(() => {
        copyBookingBtn.textContent = "نسخ تفاصيل الحجز";
      }, 2000);
    } catch {
      copyBookingBtn.textContent = "انسخ التفاصيل يدوياً";
    }
  });
}

// أكورديون الأسئلة الشائعة
document.querySelectorAll(".faq-question").forEach((button) => {
  button.addEventListener("click", () => {
    const currentItem = button.closest(".faq-item");
    const isOpen = currentItem.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
});

// ============================================================
// آراء المرضى — إرسال تقييم بالنجوم وعرض التقييمات
// التقييمات تتخزن في جدول clinic_reviews على Supabase وتظهر لكل الزوار
// ============================================================
(function initReviews() {
  const grid = document.getElementById("reviewsGrid");
  const form = document.getElementById("reviewForm");
  if (!grid || !form) return;

  const REVIEWS_TABLE = "clinic_reviews";
  const LOCAL_REVIEWS_KEY = "dr_mostafa_reviews_v1";
  const MAX_STARS = 5;
  const MAX_CARDS = 9;

  const summaryBox = document.getElementById("reviewsSummary");
  const averageEl = document.getElementById("reviewsAverage");
  const averageStarsEl = document.getElementById("reviewsAverageStars");
  const countEl = document.getElementById("reviewsCount");

  const nameInput = document.getElementById("reviewName");
  const branchSelect = document.getElementById("reviewBranch");
  const commentInput = document.getElementById("reviewComment");
  const nameError = document.getElementById("reviewNameError");
  const commentError = document.getElementById("reviewCommentError");
  const starPicker = document.getElementById("starPicker");
  const starHint = document.getElementById("starPickerHint");
  const submitBtn = document.getElementById("reviewSubmitBtn");
  const successBox = document.getElementById("reviewSuccess");
  const formError = document.getElementById("reviewFormError");

  const starButtons = Array.from(starPicker ? starPicker.querySelectorAll(".star-btn") : []);
  let currentRating = 0;

  const supabaseConfig =
    (window.ClinicStore && window.ClinicStore.getSupabaseConfig
      ? window.ClinicStore.getSupabaseConfig()
      : null) || {};
  const remoteUrl = String(supabaseConfig.url || "").trim().replace(/\/+$/, "");
  const remoteKey = String(supabaseConfig.anonKey || "").trim();
  const remoteEnabled = Boolean(remoteUrl && remoteKey);

  function endpoint(query = "") {
    return `${remoteUrl}/rest/v1/${REVIEWS_TABLE}${query}`;
  }

  function remoteHeaders(extra = {}) {
    return Object.assign({ apikey: remoteKey, "Content-Type": "application/json" }, extra);
  }

  function formatReviewDate(value) {
    const date = new Date(value || Date.now());
    if (Number.isNaN(date.getTime())) return "";
    try {
      return date.toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
    } catch {
      return "";
    }
  }

  function clampRating(value) {
    const rating = Math.round(Number(value) || 0);
    return Math.min(MAX_STARS, Math.max(0, rating));
  }

  function buildStars(rating) {
    const wrap = document.createElement("span");
    wrap.className = "stars";
    const filled = clampRating(rating);
    wrap.setAttribute("aria-label", `${filled} من ${MAX_STARS} نجوم`);
    for (let i = 1; i <= MAX_STARS; i += 1) {
      const star = document.createElement("span");
      star.textContent = "★";
      if (i > filled) star.className = "star-off";
      wrap.appendChild(star);
    }
    return wrap;
  }

  function buildCard(review) {
    const card = document.createElement("article");
    card.className = "review-card";

    const top = document.createElement("div");
    top.className = "review-top";
    top.appendChild(buildStars(review.rating));

    const tag = document.createElement("span");
    tag.className = "review-tag review-tag-date";
    tag.textContent = formatReviewDate(review.created_at || review.createdAt);
    top.appendChild(tag);

    const text = document.createElement("p");
    text.textContent = `"${String(review.comment || "").trim()}"`;

    const reviewer = document.createElement("div");
    reviewer.className = "reviewer";
    const nameEl = document.createElement("strong");
    nameEl.textContent = String(review.name || "عميل").trim();
    const branchEl = document.createElement("small");
    branchEl.textContent = String(review.branch || "").trim() || "عميل العيادة";
    reviewer.appendChild(nameEl);
    reviewer.appendChild(branchEl);

    card.appendChild(top);
    card.appendChild(text);
    card.appendChild(reviewer);
    return card;
  }

  function renderReviews(reviews) {
    const list = Array.isArray(reviews) ? reviews.filter((r) => r && r.comment) : [];
    const samples = Array.from(grid.querySelectorAll("[data-sample-review]"));

    if (!list.length) {
      // مفيش تقييمات حقيقية — نسيب نماذج العرض زي ما هي
      samples.forEach((el) => {
        el.hidden = false;
      });
      if (summaryBox) summaryBox.hidden = true;
      return;
    }

    samples.forEach((el) => el.remove());
    grid.querySelectorAll("[data-real-review]").forEach((el) => el.remove());

    const fragment = document.createDocumentFragment();
    list.slice(0, MAX_CARDS).forEach((review) => {
      const card = buildCard(review);
      card.setAttribute("data-real-review", "");
      fragment.appendChild(card);
    });
    grid.insertBefore(fragment, grid.firstChild);

    const total = list.length;
    const sum = list.reduce((acc, review) => acc + clampRating(review.rating), 0);
    const average = sum / total;

    if (summaryBox) {
      summaryBox.hidden = false;
      if (averageEl) averageEl.textContent = average.toFixed(1);
      if (averageStarsEl) {
        averageStarsEl.textContent = "";
        averageStarsEl.setAttribute("aria-hidden", "true");
        for (let i = 1; i <= MAX_STARS; i += 1) {
          const star = document.createElement("span");
          star.textContent = "★";
          if (i > Math.round(average)) star.className = "star-off";
          averageStarsEl.appendChild(star);
        }
      }
      if (countEl) {
        countEl.textContent =
          total === 1 ? "بناءً على تقييم واحد" : `بناءً على ${total} تقييم`;
      }
    }
  }

  function readLocalReviews() {
    try {
      const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeLocalReview(review) {
    try {
      const list = readLocalReviews();
      list.unshift(review);
      window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {
      // تجاهل أخطاء التخزين المحلي
    }
  }

  async function loadReviews() {
    if (!remoteEnabled) {
      renderReviews(readLocalReviews());
      return;
    }
    try {
      const res = await fetch(
        endpoint("?select=id,name,branch,rating,comment,created_at&order=created_at.desc&limit=50"),
        { headers: remoteHeaders() }
      );
      if (!res.ok) throw new Error("LOAD_FAILED");
      const rows = await res.json();
      renderReviews(rows);
    } catch {
      renderReviews(readLocalReviews());
    }
  }

  function paintStars(value) {
    starButtons.forEach((button) => {
      const buttonValue = Number(button.dataset.value);
      const active = buttonValue <= value;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-checked", String(buttonValue === currentRating));
    });
  }

  function setRating(value) {
    currentRating = clampRating(value);
    paintStars(currentRating);
    if (starHint) {
      starHint.classList.remove("is-error");
      starHint.textContent =
        currentRating === 1 ? "اخترت نجمة واحدة" : `اخترت ${currentRating} من 5 نجوم`;
    }
  }

  starButtons.forEach((button) => {
    const value = Number(button.dataset.value);
    button.addEventListener("click", () => setRating(value));
    button.addEventListener("mouseenter", () => paintStars(value));
    button.addEventListener("focus", () => paintStars(value));
  });

  if (starPicker) {
    starPicker.addEventListener("mouseleave", () => paintStars(currentRating));
    starPicker.addEventListener("focusout", (event) => {
      if (!starPicker.contains(event.relatedTarget)) paintStars(currentRating);
    });
    starPicker.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = Math.min(MAX_STARS, Math.max(1, (currentRating || 0) + step));
        setRating(next);
      }
    });
  }

  function clearErrors() {
    if (nameError) nameError.hidden = true;
    if (commentError) commentError.hidden = true;
    if (formError) formError.hidden = true;
    if (successBox) successBox.hidden = true;
    if (nameInput) nameInput.classList.remove("input-error");
    if (commentInput) commentInput.classList.remove("input-error");
    if (starHint) starHint.classList.remove("is-error");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors();

    const name = nameInput ? nameInput.value.trim() : "";
    const branch = branchSelect ? branchSelect.value : "";
    const comment = commentInput ? commentInput.value.trim() : "";

    let valid = true;
    if (name.length < 2) {
      if (nameError) nameError.hidden = false;
      if (nameInput) nameInput.classList.add("input-error");
      valid = false;
    }
    if (comment.length < 10) {
      if (commentError) commentError.hidden = false;
      if (commentInput) commentInput.classList.add("input-error");
      valid = false;
    }
    if (!currentRating) {
      if (starHint) {
        starHint.classList.add("is-error");
        starHint.textContent = "من فضلك اختار عدد النجوم الأول";
      }
      valid = false;
    }
    if (!valid) return;

    const review = {
      id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      branch,
      rating: currentRating,
      comment,
      created_at: new Date().toISOString(),
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "جارٍ الإرسال...";
    }

    let saved = false;
    if (remoteEnabled) {
      try {
        const res = await fetch(endpoint(), {
          method: "POST",
          headers: remoteHeaders({ Prefer: "return=representation" }),
          body: JSON.stringify({
            id: review.id,
            name: review.name,
            branch: review.branch || null,
            rating: review.rating,
            comment: review.comment,
          }),
        });
        saved = res.ok;
      } catch {
        saved = false;
      }
    } else {
      writeLocalReview(review);
      saved = true;
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "إرسال التقييم";
    }

    if (!saved) {
      if (formError) formError.hidden = false;
      return;
    }

    form.reset();
    currentRating = 0;
    paintStars(0);
    if (starHint) starHint.textContent = "اضغط على النجوم واختار من 1 لـ 5";
    if (successBox) {
      successBox.hidden = false;
      successBox.textContent = `✅ تم إرسال تقييمك (${review.rating} من 5 نجوم)، شكراً لك!`;
    }

    if (remoteEnabled) {
      loadReviews();
    } else {
      renderReviews(readLocalReviews());
    }
  });

  loadReviews();
})();
