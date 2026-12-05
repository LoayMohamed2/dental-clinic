// ============================================================
// إعدادات العيادة السريعة — غيّر البيانات هنا لأي عميل جديد
// ============================================================
const CLINIC_CONFIG = {
  clinicName: "عيادة د. مصطفى محمد",
  phoneDisplay: "01000000000", // رقم التليفون الظاهر في الصفحة (رقم تجريبي — غيّره لرقم العيادة)
  phoneLink: "+201000000000", // نفس الرقم بصيغة دولية لزر الاتصال
  whatsappNumber: "201000000000", // رقم الواتساب بصيغة دولية بدون +
  address: "مدينة العاشر من رمضان، الشرقية",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=10th+of+Ramadan+City+Sharqia+Egypt", // ضع رابط مشاركة الموقع الحقيقي للعيادة هنا
  // إشعار الطبيب بكل حجز جديد — من غير أي خدمة مدفوعة
  doctorNotifyWhatsapp: "201000000000", // رقم واتساب الطبيب بصيغة دولية بدون + (نفس رقم العيادة افتراضياً)
  doctorNotifyEmail: "doctor@example.com", // إيميل الطبيب لاستخدام رابط "إبلاغ بالإيميل" (اختياري — سيبه فاضي لو مش عايزه)
  doctorPhoto: "assets/doctor-placeholder.svg", // صورة الطبيب — غيّرها لصورة الطبيب الحقيقية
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
  if (!appointmentDateInput.value) {
    appointmentDateInput.value = today;
  }
}

function renderAvailableSlots() {
  if (!preferredTimeSelect || !window.ClinicStore) return;

  const branch = branchSelect ? branchSelect.value : "";
  const appointmentDate =
    appointmentDateInput?.value || window.ClinicStore.getTodayLocalDate();
  const availableSlots = window.ClinicStore.getAvailableSlots(branch, appointmentDate);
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
    : "— جميع مواعيد هذا اليوم محجوزة، اختر يوماً آخر —";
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

appointmentDateInput?.addEventListener("change", () => {
  appointmentDateInput.classList.remove("input-error");
  if (dateErrorMsg) dateErrorMsg.hidden = true;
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
    const appointmentDate = dateField?.value || "";
    const service = serviceSelect.value;
    const preferredTime = timeField ? timeField.value.trim() : "";
    const notes = notesField.value.trim();

    const validName = isThreePartName(name);
    const validPhone = isValidElevenDigitPhone(phone);
    const validBranch = Boolean(branch);
    const validDate = Boolean(appointmentDate);
    const validSlot = Boolean(preferredTime);

    const missingItems = [];
    if (!validName) missingItems.push("الاسم ثلاثي بالكامل (3 أسماء على الأقل)");
    if (!validPhone) missingItems.push("رقم الموبايل مكوّن من 11 رقم");
    if (!validBranch) missingItems.push("اختيار الفرع / العيادة");
    if (!validDate) missingItems.push("اختيار تاريخ الموعد");
    if (!validSlot) missingItems.push("اختيار الموعد المتاح (الساعة)");

    nameField.classList.toggle("input-error", !validName);
    if (nameErrorMsg) nameErrorMsg.hidden = validName;

    phoneField.classList.toggle("input-error", !validPhone);
    if (phoneErrorMsg) phoneErrorMsg.hidden = validPhone;

    if (branchField) branchField.classList.toggle("input-error", !validBranch);
    if (branchErrorMsg) branchErrorMsg.hidden = validBranch;

    if (dateField) dateField.classList.toggle("input-error", !validDate);
    if (dateErrorMsg) dateErrorMsg.hidden = validDate;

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

    // إشعار الطبيب: واتساب (click-to-chat) وإيميل (mailto) — بدون خدمات مدفوعة
    const notifyWa = document.getElementById("notifyDoctorWhatsapp");
    const notifyEmail = document.getElementById("notifyDoctorEmail");
    const bookingText = [
      `حجز جديد في ${CLINIC_CONFIG.clinicName}`,
      `الاسم: ${name}`,
      `الموبايل: ${phone}`,
      `الفرع: ${branch}`,
      `التاريخ: ${appointmentDate}`,
      `الموعد: ${preferredTime}`,
      `الخدمة: ${service}`,
      notes ? `ملاحظات: ${notes}` : "",
    ].filter(Boolean).join("\n");

    if (notifyWa) {
      if (CLINIC_CONFIG.doctorNotifyWhatsapp) {
        notifyWa.href = `https://wa.me/${CLINIC_CONFIG.doctorNotifyWhatsapp}?text=${encodeURIComponent(bookingText)}`;
        notifyWa.hidden = false;
      } else {
        notifyWa.hidden = true;
      }
    }
    if (notifyEmail) {
      if (CLINIC_CONFIG.doctorNotifyEmail) {
        const subject = encodeURIComponent(`حجز جديد — ${name} — ${appointmentDate}`);
        notifyEmail.href = `mailto:${CLINIC_CONFIG.doctorNotifyEmail}?subject=${subject}&body=${encodeURIComponent(bookingText)}`;
        notifyEmail.hidden = false;
      } else {
        notifyEmail.hidden = true;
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
    if (serviceSelect && service) serviceSelect.value = service;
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
