(function (global) {
  const STORAGE_KEY = "dr_mostafa_clinic_system_v1";
  const SYNC_CHANNEL_NAME = "dr_mostafa_clinic_sync_v1";

  // ============================================================
  // إعدادات قاعدة البيانات السحابية (Supabase) للمزامنة بين كل الأجهزة
  // اتركهما فارغين للتشغيل المحلي، أو ضع بيانات مشروعك من Supabase
  // ============================================================
  const SUPABASE_CONFIG = {
    url: "https://xcbpczsecxobirwrxhnv.supabase.co",
    anonKey: "sb_publishable_Fdg8FQwhieCFc3jS3vh4TQ_kJbPvqGL",
  };

  // مواعيد العمل من 1 ظهراً حتى 10 مساءً (موعد كل ساعة)
  const CLINIC_TIME_SLOTS = [
    "01:00 م - 02:00 م",
    "02:00 م - 03:00 م",
    "03:00 م - 04:00 م",
    "04:00 م - 05:00 م",
    "05:00 م - 06:00 م",
    "06:00 م - 07:00 م",
    "07:00 م - 08:00 م",
    "08:00 م - 09:00 م",
    "09:00 م - 10:00 م",
  ];

  const DEFAULT_DATA = {
    branches: ["الفرع الرئيسي - العاشر من رمضان", "فرع مدينتي", "فرع الشروق"],
    patients: [
      {
        id: "p1",
        name: "أحمد محمود الشناوي",
        phone: "01000000001",
        homeBranch: "الفرع الرئيسي - العاشر من رمضان",
        medicalNotes: "لا توجد حساسية — ضغط منتظم",
        nextPlan: {
          action: "تركيب الطربوش النهائي (زيركون) للضرس السفلي يمين",
          date: "2026-12-12",
          branch: "فرع مدينتي",
        },
        visits: [
          {
            id: "v102",
            date: "2026-12-03",
            branch: "الفرع الرئيسي - العاشر من رمضان",
            procedure: "تقفيل حشو العصب وأخذ مقاس الطربوش",
            tooth: "ضرس سفلي يمين (6)",
            notes: "المريض لا يشعر بأي ألم، تم وضع حشو مؤقت لحين استلام الزيركون.",
            restrictions: "ممنوع الأكل الناشف على الضرس لحين تركيب الطربوش",
          },
          {
            id: "v101",
            date: "2026-11-26",
            branch: "الفرع الرئيسي - العاشر من رمضان",
            procedure: "الجلسة الأولى حشو عصب وتنظيف القنوات",
            tooth: "ضرس سفلي يمين (6)",
            notes: "بنج موضعي مريح + أشعة رقمية.",
            restrictions: "",
          },
        ],
      },
      {
        id: "p2",
        name: "سارة عبد الرحمن",
        phone: "01000000002",
        homeBranch: "فرع الشروق",
        medicalNotes: "حساسية خفيفة في اللثة",
        nextPlan: {
          action: "جلسة تبييض بالليزر + متابعة اللثة",
          date: "2026-12-15",
          branch: "فرع الشروق",
        },
        visits: [
          {
            id: "v201",
            date: "2026-12-01",
            branch: "فرع الشروق",
            procedure: "تنظيف جير كامل وتلميع الأسنان",
            tooth: "الفك العلوي والسفلي",
            notes: "تم وصف مضمضة طبية لمدة أسبوع قبل التبييض.",
          },
        ],
      },
      {
        id: "p3",
        name: "يوسف كريم (طفل - 8 سنوات)",
        phone: "01000000003",
        homeBranch: "فرع مدينتي",
        medicalNotes: "يفضل الجلسات السريعة الهادئة",
        nextPlan: {
          action: "جلسة وقاية بالفلورايد وحشو ضرس لبني أيسر",
          date: "2026-12-18",
          branch: "فرع مدينتي",
        },
        visits: [
          {
            id: "v301",
            date: "2026-11-29",
            branch: "فرع مدينتي",
            procedure: "كشف مبدئي وحشو تجميلي لضرس لبني يمين",
            tooth: "ضرس لبني علوي",
            notes: "تعاون ممتاز من الطفل.",
          },
        ],
      },
    ],
    bookings: [],
  };

  function cloneDefaultData() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function normalizeStateShape(parsed) {
    if (!parsed || typeof parsed !== "object") {
      return cloneDefaultData();
    }
    return {
      branches: Array.isArray(parsed.branches) && parsed.branches.length
        ? parsed.branches
        : cloneDefaultData().branches,
      patients: Array.isArray(parsed.patients) ? parsed.patients : cloneDefaultData().patients,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
    };
  }

  function loadClinicState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaultData();
      return normalizeStateShape(JSON.parse(raw));
    } catch {
      return cloneDefaultData();
    }
  }

  let channel = null;
  try {
    if ("BroadcastChannel" in global) {
      channel = new global.BroadcastChannel(SYNC_CHANNEL_NAME);
    }
  } catch {
    channel = null;
  }

  function saveLocalOnly(nextState, reason = "update") {
    const normalized = normalizeStateShape(nextState);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    if (channel) {
      try {
        channel.postMessage({ type: "clinic_state_updated", reason, timestamp: Date.now() });
      } catch {
        // ignore channel errors
      }
    }
    return normalized;
  }

  function isRemoteEnabled() {
    return Boolean(
      SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.url.trim() &&
        SUPABASE_CONFIG.anonKey &&
        SUPABASE_CONFIG.anonKey.trim()
    );
  }

  const DOCTOR_TOKEN_KEY = "clinic_doctor_access_token";
  const SYNCED_FLAG_KEY = "dr_mostafa_remote_synced_v1";

  function getDoctorAccessToken() {
    try {
      return sessionStorage.getItem(DOCTOR_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setDoctorAccessToken(token) {
    try {
      if (token) sessionStorage.setItem(DOCTOR_TOKEN_KEY, token);
      else sessionStorage.removeItem(DOCTOR_TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
  }

  function getSupabaseHeaders(extra = {}) {
    const key = SUPABASE_CONFIG.anonKey.trim();
    const headers = {
      apikey: key,
      "Content-Type": "application/json",
      ...extra,
    };
    const doctorToken = getDoctorAccessToken();
    if (doctorToken) {
      // بعد تسجيل دخول الطبيب نستخدم توكن Supabase Auth عشان سياسات RLS تسمح بالقراءة/الكتابة
      headers.Authorization = `Bearer ${doctorToken}`;
    } else if (!key.startsWith("sb_")) {
      headers.Authorization = `Bearer ${key}`;
    }
    return headers;
  }

  // تسجيل دخول الطبيب عبر Supabase Auth (إيميل + باسورد) — آمن ومربوط بسياسات RLS
  async function doctorSignIn(email, password) {
    if (!isRemoteEnabled()) return { ok: false, error: "REMOTE_DISABLED" };
    const base = SUPABASE_CONFIG.url.trim().replace(/\/+$/, "");
    try {
      const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_CONFIG.anonKey.trim(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        return { ok: false, error: data.error_description || data.msg || "SIGN_IN_FAILED" };
      }
      setDoctorAccessToken(data.access_token);
      return { ok: true, user: data.user || null };
    } catch (err) {
      return { ok: false, error: "NETWORK" };
    }
  }

  function doctorSignOut() {
    setDoctorAccessToken("");
  }

  function isDoctorSignedIn() {
    return Boolean(getDoctorAccessToken());
  }

  function getSupabaseEndpoint(path) {
    return `${SUPABASE_CONFIG.url.trim().replace(/\/+$/, "")}/rest/v1/${path}`;
  }

  function mapRemoteBookingToLocal(row) {
    return {
      id: String(row.id || ""),
      name: String(row.name || ""),
      phone: String(row.phone || ""),
      branch: String(row.branch || ""),
      appointmentDate: String(row.appointment_date || ""),
      service: String(row.service || ""),
      preferredTime: String(row.preferred_time || ""),
      notes: String(row.notes || ""),
      status: String(row.status || "pending"),
      doneAt: row.done_at || null,
      patientId: row.patient_id || null,
      createdAt: row.created_at || new Date().toISOString(),
    };
  }

  function mapLocalBookingToRemote(b) {
    return {
      id: b.id,
      name: b.name,
      phone: b.phone,
      branch: b.branch,
      appointment_date: b.appointmentDate,
      service: b.service,
      preferred_time: b.preferredTime,
      notes: b.notes || "",
      status: b.status || "pending",
      done_at: b.doneAt || null,
      patient_id: b.patientId || null,
      created_at: b.createdAt || new Date().toISOString(),
    };
  }

  const remoteListeners = new Set();
  let syncInFlight = null;
  let lastSyncedSnapshot = "";

  function notifyRemoteListeners(meta) {
    remoteListeners.forEach((cb) => {
      try {
        cb(meta);
      } catch {
        // ignore listener errors
      }
    });
  }

  async function getRemotePatientsCount() {
    try {
      const res = await global.fetch(getSupabaseEndpoint("clinic_meta?id=eq.main&select=patients"), {
        headers: getSupabaseHeaders(),
      });
      if (!res.ok) return null;
      const rows = await res.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      if (!row || !Array.isArray(row.patients)) return 0;
      return row.patients.length;
    } catch {
      return null;
    }
  }

  async function upsertRemoteMeta(branches, patients) {
    if (!isRemoteEnabled()) return;
    // حماية: نسخة محلية فاضية ما تمسحش مرضى محفوظين في القاعدة
    const incomingPatients = Array.isArray(patients) ? patients : [];
    if (incomingPatients.length === 0) {
      let syncedBefore = false;
      try {
        syncedBefore = global.localStorage.getItem(SYNCED_FLAG_KEY) === "1";
      } catch {
        syncedBefore = false;
      }
      if (!syncedBefore) {
        const remoteCount = await getRemotePatientsCount();
        if (remoteCount === null || remoteCount > 0) return;
      }
    }
    await global.fetch(getSupabaseEndpoint("clinic_meta"), {
      method: "POST",
      headers: getSupabaseHeaders({ Prefer: "resolution=merge-duplicates" }),
      body: JSON.stringify({
        id: "main",
        branches: Array.isArray(branches) ? branches : DEFAULT_DATA.branches,
        patients: Array.isArray(patients) ? patients : DEFAULT_DATA.patients,
        updated_at: new Date().toISOString(),
      }),
    });
  }

  async function syncFromRemote({ notify = true } = {}) {
    if (!isRemoteEnabled()) return loadClinicState();
    if (syncInFlight) return syncInFlight;

    syncInFlight = (async () => {
      try {
        // الطبيب (مسجل الدخول) بيقرأ كل البيانات. الزائر بيشوف المواعيد المحجوزة فقط
        // من غير أسماء أو أرقام مرضى — عن طريق view عام آمن.
        const isDoctor = Boolean(getDoctorAccessToken());
        const bookingsPath = isDoctor
          ? "clinic_bookings?select=*&order=created_at.desc"
          : "clinic_busy_slots?select=branch,appointment_date,preferred_time,status";

        const [bookingsRes, metaRes] = await Promise.all([
          global.fetch(getSupabaseEndpoint(bookingsPath), {
            headers: getSupabaseHeaders(),
          }),
          isDoctor
            ? global.fetch(getSupabaseEndpoint("clinic_meta?id=eq.main&select=*"), {
                headers: getSupabaseHeaders(),
              })
            : Promise.resolve(null),
        ]);

        if (!bookingsRes.ok || (metaRes && !metaRes.ok)) {
          return loadClinicState();
        }

        const remoteBookingsRows = await bookingsRes.json();
        const remoteMetaRows = metaRes ? await metaRes.json() : [];

        let branches = cloneDefaultData().branches;
        let patients = cloneDefaultData().patients;

        if (isDoctor && Array.isArray(remoteMetaRows) && remoteMetaRows.length > 0) {
          try {
            global.localStorage.setItem(SYNCED_FLAG_KEY, "1");
          } catch {
            // ignore storage errors
          }
        }
        if (Array.isArray(remoteMetaRows) && remoteMetaRows.length > 0) {
          const row = remoteMetaRows[0];
          if (Array.isArray(row.branches) && row.branches.length) branches = row.branches;
          if (Array.isArray(row.patients)) patients = row.patients;
        } else if (isDoctor) {
          // أول تشغيل: تهيئة بيانات الفروع والمرضى الافتراضية في Supabase
          await upsertRemoteMeta(branches, patients);
        }

        const bookings = Array.isArray(remoteBookingsRows)
          ? remoteBookingsRows.map((row, index) => ({
              ...mapRemoteBookingToLocal(row),
              id: row.id || `busy_${index}`,
            }))
          : [];

        const nextState = normalizeStateShape({ branches, patients, bookings });
        const nextSnapshot = JSON.stringify(nextState);
        const changed = nextSnapshot !== lastSyncedSnapshot;
        lastSyncedSnapshot = nextSnapshot;

        saveLocalOnly(nextState, "remote_sync");
        if (notify && changed) {
          notifyRemoteListeners({ source: "remote" });
        }
        return nextState;
      } catch {
        return loadClinicState();
      } finally {
        syncInFlight = null;
      }
    })();

    return syncInFlight;
  }

  async function pushDoctorMutationToRemote(normalized, reason, meta = {}) {
    if (!isRemoteEnabled()) return;
    try {
      if (reason === "booking_confirmed" && meta.bookingId) {
        const booking = normalized.bookings.find((b) => b.id === meta.bookingId);
        await Promise.all([
          global.fetch(
            getSupabaseEndpoint(`clinic_bookings?id=eq.${encodeURIComponent(meta.bookingId)}`),
            {
              method: "PATCH",
              headers: getSupabaseHeaders(),
              body: JSON.stringify({
                status: "confirmed",
                patient_id: booking?.patientId || null,
              }),
            }
          ),
          upsertRemoteMeta(normalized.branches, normalized.patients),
        ]);
      } else if ((reason === "booking_done" || reason === "booking_undone") && meta.bookingId) {
        const booking = normalized.bookings.find((b) => b.id === meta.bookingId);
        await Promise.all([
          global.fetch(
            getSupabaseEndpoint(`clinic_bookings?id=eq.${encodeURIComponent(meta.bookingId)}`),
            {
              method: "PATCH",
              headers: getSupabaseHeaders(),
              body: JSON.stringify({ done_at: booking?.doneAt || null }),
            }
          ),
          upsertRemoteMeta(normalized.branches, normalized.patients),
        ]);
      } else if (reason === "booking_deleted" && meta.bookingId) {
        await global.fetch(
          getSupabaseEndpoint(`clinic_bookings?id=eq.${encodeURIComponent(meta.bookingId)}`),
          {
            method: "DELETE",
            headers: getSupabaseHeaders(),
          }
        );
      } else {
        await upsertRemoteMeta(normalized.branches, normalized.patients);
      }
      lastSyncedSnapshot = JSON.stringify(normalized);
    } catch {
      // ignore transient network errors
    }
  }

  function saveClinicState(nextState, reason = "update", meta = {}) {
    const normalized = saveLocalOnly(nextState, reason);
    if (isRemoteEnabled() && reason !== "remote_sync") {
      pushDoctorMutationToRemote(normalized, reason, meta);
    }
    return normalized;
  }

  // "النهاردة" بتتحسب بتوقيت القاهرة مهما كان توقيت جهاز المريض
  function getTodayLocalDate() {
    try {
      const cairoDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      if (/^\d{4}-\d{2}-\d{2}$/.test(cairoDate)) return cairoDate;
    } catch (error) {
      /* fallback below */
    }
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // ساعة القاهرة دلوقتي بالدقايق (من بداية اليوم)
  function getNowMinutesCairo() {
    try {
      const cairoTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      const match = cairoTime.match(/(\d{1,2}):(\d{2})/);
      if (match) return Number(match[1]) * 60 + Number(match[2]);
    } catch (error) {
      /* fallback below */
    }
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }

  // يقبل 2026-12-07 أو 07/12/2026 (يوم/شهر/سنة) أو 7-12-2026 ويرجّع 2026-12-07
  function normalizeDateValue(raw) {
    const value = String(raw || "").trim();
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const match = value.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
    if (!match) return value;
    const first = Number(match[1]);
    const second = Number(match[2]);
    let day = first;
    let month = second;
    if (first <= 12 && second > 12) {
      month = first;
      day = second;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return value;
    return `${match[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  // ساعة واحدة محجوزة لمريض واحد فقط على مستوى العيادة في نفس اليوم (بغض النظر عن الفرع)
  function getBookedSlots(_branch, appointmentDate, sourceState) {
    const current = sourceState || loadClinicState();
    const targetDate = String(appointmentDate || "").trim() || getTodayLocalDate();
    const booked = new Set();

    (current.bookings || []).forEach((b) => {
      if (b.status === "cancelled") return;
      const bDate = String(b.appointmentDate || "").trim() || String(b.createdAt || "").slice(0, 10);
      const bTime = String(b.preferredTime || "").trim();
      if (bDate === targetDate && bTime) {
        booked.add(bTime);
      }
    });

    return booked;
  }

  function getAvailableSlots(branch, appointmentDate, sourceState) {
    const booked = getBookedSlots(branch, appointmentDate, sourceState);
    return CLINIC_TIME_SLOTS.filter((slot) => !booked.has(slot));
  }

  function addPatientBooking(bookingInput) {
    const current = loadClinicState();
    const branch = String(bookingInput.branch || current.branches[0] || "الفرع الرئيسي").trim();
    const appointmentDate = normalizeDateValue(bookingInput.appointmentDate) || getTodayLocalDate();
    const preferredTime = String(bookingInput.preferredTime || "").trim();

    if (preferredTime && getBookedSlots(branch, appointmentDate, current).has(preferredTime)) {
      return { error: "SLOT_TAKEN", state: current };
    }

    const booking = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(bookingInput.name || "").trim(),
      phone: String(bookingInput.phone || "").trim(),
      branch,
      appointmentDate,
      service: String(bookingInput.service || "").trim(),
      preferredTime,
      notes: String(bookingInput.notes || "").trim(),
      status: "pending",
      patientId: null,
      createdAt: new Date().toISOString(),
    };

    current.bookings.unshift(booking);
    const saved = saveLocalOnly(current, "new_booking");
    return { booking, state: saved };
  }

  async function addPatientBookingAsync(bookingInput) {
    if (!isRemoteEnabled()) {
      return addPatientBooking(bookingInput);
    }

    const current = await syncFromRemote({ notify: false });
    const branch = String(bookingInput.branch || current.branches[0] || "الفرع الرئيسي").trim();
    const appointmentDate = normalizeDateValue(bookingInput.appointmentDate) || getTodayLocalDate();
    const preferredTime = String(bookingInput.preferredTime || "").trim();

    if (preferredTime && getBookedSlots(branch, appointmentDate, current).has(preferredTime)) {
      return { error: "SLOT_TAKEN", state: current };
    }

    const booking = {
      id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(bookingInput.name || "").trim(),
      phone: String(bookingInput.phone || "").trim(),
      branch,
      appointmentDate,
      service: String(bookingInput.service || "").trim(),
      preferredTime,
      notes: String(bookingInput.notes || "").trim(),
      status: "pending",
      patientId: null,
      createdAt: new Date().toISOString(),
    };

    try {
      const res = await global.fetch(getSupabaseEndpoint("clinic_bookings"), {
        method: "POST",
        headers: getSupabaseHeaders({ Prefer: "return=minimal" }),
        body: JSON.stringify(mapLocalBookingToRemote(booking)),
      });

      if (res.status === 409) {
        const refreshed = await syncFromRemote({ notify: true });
        return { error: "SLOT_TAKEN", state: refreshed };
      }

      if (!res.ok) {
        return { error: "REMOTE_FAILED", state: current };
      }

      current.bookings.unshift(booking);
      const saved = saveLocalOnly(current, "new_booking");
      lastSyncedSnapshot = JSON.stringify(saved);
      return { booking, state: saved };
    } catch {
      return { error: "REMOTE_FAILED", state: current };
    }
  }

  function normalizePhoneDigits(phone = "") {
    let digits = String(phone).replace(/\D/g, "");
    if (digits.startsWith("0020")) {
      digits = `0${digits.slice(4)}`;
    } else if (digits.startsWith("20") && digits.length === 12) {
      digits = `0${digits.slice(2)}`;
    }
    return digits;
  }

  function formatEgyptWaPhone(phone = "") {
    const digits = String(phone).replace(/\D/g, "");
    if (digits.startsWith("0") && digits.length === 11) {
      return `2${digits}`;
    }
    return digits;
  }

  let pollTimerId = null;

  function ensureRemotePolling() {
    if (!isRemoteEnabled() || pollTimerId !== null) return;
    pollTimerId = global.setInterval(() => {
      if (!global.document || global.document.visibilityState === "visible") {
        syncFromRemote({ notify: true });
      }
    }, 10000);
  }

  function stopRemotePollingIfUnused() {
    if (remoteListeners.size === 0 && pollTimerId !== null) {
      global.clearInterval(pollTimerId);
      pollTimerId = null;
    }
  }

  function subscribeClinicSync(onChange) {
    if (typeof onChange !== "function") return () => {};

    remoteListeners.add(onChange);
    ensureRemotePolling();

    const handleStorage = (event) => {
      if (event.key === STORAGE_KEY) {
        onChange({ source: "storage" });
      }
    };

    const handleChannel = (event) => {
      if (event?.data?.type === "clinic_state_updated") {
        onChange({ source: "broadcast", reason: event.data.reason });
      }
    };

    const handleFocus = () => {
      if (isRemoteEnabled()) {
        syncFromRemote({ notify: true });
      } else {
        onChange({ source: "focus" });
      }
    };

    const handleVisibility = () => {
      if (global.document && global.document.visibilityState === "visible") {
        if (isRemoteEnabled()) {
          syncFromRemote({ notify: true });
        } else {
          onChange({ source: "visibility" });
        }
      }
    };

    global.addEventListener("storage", handleStorage);
    global.addEventListener("focus", handleFocus);
    global.document?.addEventListener("visibilitychange", handleVisibility);
    channel?.addEventListener("message", handleChannel);

    return () => {
      remoteListeners.delete(onChange);
      stopRemotePollingIfUnused();
      global.removeEventListener("storage", handleStorage);
      global.removeEventListener("focus", handleFocus);
      global.document?.removeEventListener("visibilitychange", handleVisibility);
      channel?.removeEventListener("message", handleChannel);
    };
  }

  global.ClinicStore = {
    STORAGE_KEY,
    CLINIC_TIME_SLOTS,
    isRemoteEnabled,
    syncFromRemote,
    getTodayLocalDate,
    getNowMinutesCairo,
    normalizeDateValue,
    getBookedSlots,
    getAvailableSlots,
    cloneDefaultData,
    normalizeStateShape,
    loadClinicState,
    saveClinicState,
    addPatientBooking,
    addPatientBookingAsync,
    normalizePhoneDigits,
    formatEgyptWaPhone,
    subscribeClinicSync,
    doctorSignIn,
    doctorSignOut,
    isDoctorSignedIn,
    getSupabaseConfig: () => ({ ...SUPABASE_CONFIG }),
  };
})(window);
