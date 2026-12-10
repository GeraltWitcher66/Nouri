/* =============================================================
   contact.js — contact form with e-mail verification (UI + mock)
   Static preview: no backend. All calls go through `transport`.
   In Laravel, replace the mock transport with fetch calls to
   POST /contact/send-code and POST /contact/verify.

   ---- Expected API contract (Laravel) -------------------------
   POST /contact/send-code
     request  { name, email, phone, organization, message,
                website (honeypot, must be empty),
                elapsed_ms (time on form, in milliseconds) }
     200      { ok: true, expires_in: 600, resend_in: 60 }
     422      { ok: false, errors: { email: ["..."] } }
     429      { ok: false, message: "too many requests" }

   POST /contact/verify
     request  { email, code (6 digits) }
     200      { ok: true }
     422      { ok: false, message: "invalid or expired code" }

   Both responses are JSON and use the CSRF token in the
   X-CSRF-TOKEN header (or a hidden _token field).
   ------------------------------------------------------------- */

const CODE_LENGTH = 6;
const MOCK_CODE = "123456";
const RESEND_SECONDS = 60;

/* events go to analytics.js through a plain CustomEvent (no import) */
const track = (name, props) =>
  document.dispatchEvent(new CustomEvent("noori:track", { detail: { name, props } }));

/* ---------- transport adapter (preview vs Laravel) ---------- */
const transport = {
  preview: true,

  async sendCode(data) {
    if (!this.preview) {
      const res = await fetch("/contact/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
      });
      return res.json();
    }
    // mock: small delay to show the loading state
    await new Promise((r) => setTimeout(r, 650));
    return { ok: true, expires_in: 600, resend_in: RESEND_SECONDS };
  },

  async verifyCode(email, code) {
    if (!this.preview) {
      const res = await fetch("/contact/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, code }),
      });
      return res.json();
    }
    await new Promise((r) => setTimeout(r, 550));
    return code === MOCK_CODE
      ? { ok: true }
      : { ok: false, message: "کد وارد شده درست نیست یا منقضی شده است." };
  },
};

/* ---------- helpers ---------- */
const toEnDigits = (s) =>
  String(s).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(v);
const isIranPhone = (v) => /^(?:\+98|0098|0)?9\d{9}$/.test(v.replace(/[\s-]/g, ""));

const form = document.getElementById("contact-form");
if (form) init(form);

function init(formEl) {
  const stepForm = document.getElementById("step-form");
  const stepVerify = document.getElementById("step-verify");
  const stepSuccess = document.getElementById("step-success");
  const status = document.getElementById("form-status");
  const sendBtn = document.getElementById("send-btn");
  const msg = document.getElementById("field-message");
  const counter = document.getElementById("message-counter");
  const emailInput = document.getElementById("field-email");
  const verifyEmailLabel = document.getElementById("verify-email");
  const verifyBtn = document.getElementById("verify-btn");
  const resendBtn = document.getElementById("resend-btn");
  const editBtn = document.getElementById("edit-email");
  const verifyStatus = document.getElementById("verify-status");
  const otpInputs = [...document.querySelectorAll("#otp input")];
  const previewNote = document.getElementById("preview-note");

  const startedAt = Date.now();
  let currentEmail = "";
  let currentData = null;
  let resendTimer = 0;

  if (previewNote) previewNote.hidden = !transport.preview;

  const setStatus = (el, text, kind = "") => {
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-error", kind === "error");
    el.classList.toggle("is-ok", kind === "ok");
  };

  const showError = (name, message) => {
    const field = formEl.querySelector(`[data-field="${name}"]`);
    if (!field) return;
    field.classList.add("has-error");
    const err = field.querySelector(".field__error");
    if (err) err.textContent = message;
    const input = field.querySelector("input, textarea");
    if (input) input.setAttribute("aria-invalid", "true");
  };

  const clearError = (name) => {
    const field = formEl.querySelector(`[data-field="${name}"]`);
    if (!field) return;
    field.classList.remove("has-error");
    const err = field.querySelector(".field__error");
    if (err) err.textContent = "";
    const input = field.querySelector("input, textarea");
    if (input) input.removeAttribute("aria-invalid");
  };

  /* message counter + min length hint */
  if (msg && counter) {
    const updateCounter = () => {
      const n = msg.value.trim().length;
      counter.textContent = `${n.toLocaleString("fa-IR")} از ۲۰ حرف`;
    };
    msg.addEventListener("input", updateCounter);
    updateCounter();
  }

  /* clear a field error as soon as the user edits it */
  formEl.addEventListener("input", (e) => {
    const field = e.target.closest("[data-field]");
    if (field) clearError(field.dataset.field);
  });

  /* ---------- step 1: validate + send code ---------- */
  formEl.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus(status, "");

    // anti-spam 1: honeypot
    const honey = formEl.querySelector('input[name="website"]');
    if (honey && honey.value.trim() !== "") return;

    // anti-spam 2: minimum fill time (3s)
    if (Date.now() - startedAt < 3000) {
      setStatus(status, "لطفاً فرم را با دقت تکمیل کنید و دوباره ارسال کنید.", "error");
      return;
    }

    const control = (name) => formEl.elements.namedItem(name);
    const data = {
      name: control("name").value.trim(),
      email: control("email").value.trim().toLowerCase(),
      phone: toEnDigits(control("phone").value.trim()),
      organization: control("organization").value.trim(),
      message: control("message").value.trim(),
      website: "",
      elapsed_ms: Date.now() - startedAt,
    };

    let valid = true;
    if (data.name.length < 3) { showError("name", "نام را کامل بنویسید (حداقل ۳ حرف)."); valid = false; }
    if (!isEmail(data.email)) { showError("email", "نشانی ایمیل معتبر نیست."); valid = false; }
    if (data.phone && !isIranPhone(data.phone)) {
      showError("phone", "شماره موبایل ایران را در قالب ۰۹۱۲۳۴۵۶۷۸۹ وارد کنید.");
      valid = false;
    }
    if (data.message.length < 20) {
      showError("message", "پیام باید حداقل ۲۰ حرف باشد.");
      valid = false;
    }
    if (!valid) {
      track("contact_error");
      setStatus(status, "لطفاً خطاهای مشخص‌شده را برطرف کنید.", "error");
      const firstBad = formEl.querySelector(".has-error input, .has-error textarea");
      if (firstBad) firstBad.focus();
      return;
    }

    sendBtn.disabled = true;
    const label = sendBtn.querySelector(".btn-send__label");
    const original = label ? label.textContent : sendBtn.textContent;
    if (label) label.textContent = "در حال ارسال کد…";
    setStatus(status, "کد تأیید به ایمیل شما ارسال می‌شود.");

    try {
      const res = await transport.sendCode(data);
      if (!res.ok) {
        setStatus(status, res.message || "ارسال کد ناموفق بود. دوباره تلاش کنید.", "error");
        return;
      }
      currentData = data;
      currentEmail = data.email;
      track("contact_step1");
      if (verifyEmailLabel) verifyEmailLabel.textContent = currentEmail;
      stepForm.hidden = true;
      stepVerify.hidden = false;
      setStatus(verifyStatus, "");
      resetOtp();
      otpInputs[0]?.focus();
      startCountdown();
    } catch (_) {
      setStatus(status, "خطای شبکه. لطفاً دوباره تلاش کنید.", "error");
    } finally {
      sendBtn.disabled = false;
      if (label) label.textContent = original;
    }
  });

  /* ---------- OTP inputs ---------- */
  function resetOtp() {
    otpInputs.forEach((i) => { i.value = ""; });
    otpInputs[0]?.focus();
  }

  function readCode() {
    return otpInputs.map((i) => i.value).join("");
  }

  function startCountdown() {
    let left = RESEND_SECONDS;
    clearInterval(resendTimer);
    resendBtn.disabled = true;
    const paint = () => {
      resendBtn.textContent = `ارسال مجدد کد تا ${left.toLocaleString("fa-IR")} ثانیه`;
    };
    paint();
    resendTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(resendTimer);
        resendBtn.disabled = false;
        resendBtn.textContent = "ارسال مجدد کد";
        return;
      }
      paint();
    }, 1000);
  }

  otpInputs.forEach((input, index) => {
    input.addEventListener("input", () => {
      const digits = toEnDigits(input.value).replace(/\D/g, "");
      input.value = digits.slice(-1);
      if (input.value && index < otpInputs.length - 1) otpInputs[index + 1].focus();
      setStatus(verifyStatus, "");
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && index > 0) {
        otpInputs[index - 1].focus();
      }
      if (e.key === "ArrowLeft" && index < otpInputs.length - 1) otpInputs[index + 1].focus();
      if (e.key === "ArrowRight" && index > 0) otpInputs[index - 1].focus();
    });

    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = toEnDigits(e.clipboardData.getData("text")).replace(/\D/g, "").slice(0, CODE_LENGTH);
      if (!text) return;
      text.split("").forEach((d, i) => {
        if (otpInputs[i]) otpInputs[i].value = d;
      });
      const next = Math.min(text.length, CODE_LENGTH - 1);
      otpInputs[next].focus();
    });
  });

  /* ---------- step 2: verify ---------- */
  verifyBtn?.addEventListener("click", async () => {
    const code = readCode();
    if (code.length !== CODE_LENGTH) {
      setStatus(verifyStatus, "کد ۶ رقمی را کامل وارد کنید.", "error");
      otpInputs.find((i) => !i.value)?.focus();
      return;
    }
    verifyBtn.disabled = true;
    setStatus(verifyStatus, "در حال بررسی کد…");
    try {
      const res = await transport.verifyCode(currentEmail, code);
      if (!res.ok) {
        setStatus(verifyStatus, res.message || "کد تأیید درست نیست.", "error");
        return;
      }
      track("contact_sent");
      setStatus(verifyStatus, "");
      stepVerify.hidden = true;
      stepSuccess.hidden = false;
      clearInterval(resendTimer);
      stepSuccess.querySelector("[data-success-email]")?.replaceChildren(
        document.createTextNode(currentEmail)
      );
      stepSuccess.querySelector(".btn")?.focus();
    } catch (_) {
      setStatus(verifyStatus, "خطای شبکه. لطفاً دوباره تلاش کنید.", "error");
    } finally {
      verifyBtn.disabled = false;
    }
  });

  /* resend */
  resendBtn?.addEventListener("click", async () => {
    if (resendBtn.disabled || !currentData) return;
    setStatus(verifyStatus, "در حال ارسال دوباره کد…");
    resendBtn.disabled = true;
    try {
      const res = await transport.sendCode(currentData);
      if (!res.ok) throw new Error();
      resetOtp();
      track("contact_resend");
      setStatus(verifyStatus, "کد تازه ارسال شد.", "ok");
      startCountdown();
    } catch (_) {
      setStatus(verifyStatus, "ارسال دوباره ناموفق بود.", "error");
      resendBtn.disabled = false;
    }
  });

  /* edit email */
  editBtn?.addEventListener("click", () => {
    stepVerify.hidden = true;
    stepForm.hidden = false;
    clearInterval(resendTimer);
    otpInputs.forEach((i) => { i.value = ""; });
    emailInput?.focus();
  });

  /* success reset */
  document.getElementById("new-message")?.addEventListener("click", () => {
    formEl.reset();
    if (counter) counter.textContent = "۰ از ۲۰ حرف";
    stepSuccess.hidden = true;
    stepForm.hidden = false;
    setStatus(status, "");
    formEl.elements.namedItem("name").focus();
  });
}
