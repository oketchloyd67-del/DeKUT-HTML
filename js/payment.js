(function () {
  "use strict";

  var form = document.getElementById("payment-form");
  var paymentStatus = document.getElementById("payment-status");
  var planDisplay = document.getElementById("payment-plan-display");
  var amountDisplay = document.getElementById("payment-amount-display");
  var billingDisplay = document.getElementById("payment-billing-display");
  var phoneInput = document.getElementById("mpesa-phone");
  var waitingBox = document.getElementById("payment-waiting");
  var waitingText = document.getElementById("payment-waiting-text");
  var submitBtn = form ? form.querySelector('button[type="submit"]') : null;

  if (!form) {
    return;
  }

  var API_BASE = window.FITLIFE_API_BASE || "/api";
  var POLL_INTERVAL_MS = 3000;
  var POLL_TIMEOUT_MS = 120000;

  var params = new URLSearchParams(window.location.search);
  var memberId = params.get("member") || "";
  var member = null;
  var pollTimer = null;

  // Prices are in Kenya Shillings
  var pricing = { Basic: 100, Pro: 500, Elite: 900 };
  var MIN_AMOUNT = 100;
  var YEARLY_DISCOUNT = 0.8;

  var formatKsh = function (amount) {
    var value = parseFloat(amount) || 0;
    var text = Math.round(value * 100) / 100;
    return (
      "Ksh " +
      text.toLocaleString("en-KE", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      })
    );
  };

  var showFeedback = function (message, type) {
    if (!paymentStatus) {
      return;
    }
    paymentStatus.textContent = message;
    paymentStatus.className = "form-feedback show " + type;
    paymentStatus.style.display = "block";
    paymentStatus.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  var hideFeedback = function () {
    if (paymentStatus) {
      paymentStatus.style.display = "none";
      paymentStatus.className = "form-feedback";
    }
  };

  var setPayEnabled = function (enabled) {
    if (submitBtn) {
      submitBtn.disabled = !enabled;
    }
  };

  var setWaiting = function (visible, message) {
    if (!waitingBox) {
      return;
    }
    waitingBox.hidden = !visible;
    if (waitingText && message) {
      waitingText.textContent = message;
    }
  };

  var setFieldError = function (inputId, errorMsg) {
    var input = document.getElementById(inputId);
    var error = document.getElementById("error-" + inputId);
    if (input) {
      var row = input.closest(".form-row");
      if (row) {
        row.classList.toggle("invalid", Boolean(errorMsg));
      }
      input.setAttribute("aria-invalid", errorMsg ? "true" : "false");
    }
    if (error) {
      error.textContent = errorMsg || "";
    }
    return !errorMsg;
  };

  var priceFor = function (plan) {
    var value = parseFloat(pricing[plan]);
    return isFinite(value) && value > 0 ? value : MIN_AMOUNT;
  };

  var amountFor = function () {
    var monthly = Math.round(Math.max(MIN_AMOUNT, priceFor(member.plan)));
    return member.billing === "Yearly"
      ? Math.round(monthly * 12 * YEARLY_DISCOUNT)
      : monthly;
  };

  var loadPricing = async function () {
    try {
      var response = await fetch(API_BASE + "/settings");
      if (!response.ok) {
        return;
      }
      var settings = await response.json();
      if (settings && settings.pricing) {
        Object.keys(pricing).forEach(function (plan) {
          if (settings.pricing[plan] && settings.pricing[plan].price) {
            var configured = parseFloat(settings.pricing[plan].price);
            if (isFinite(configured) && configured > 0) {
              pricing[plan] = configured;
            }
          }
        });
      }
    } catch (e) {
      console.warn("Payment: Using default pricing", e);
    }
  };

  var renderMember = function () {
    if (!member) {
      return;
    }
    if (planDisplay) {
      planDisplay.textContent = member.plan;
    }
    if (amountDisplay) {
      amountDisplay.textContent = formatKsh(amountFor());
    }
    if (billingDisplay) {
      billingDisplay.textContent =
        member.billing === "Yearly"
          ? "Yearly (20% off)"
          : "Monthly";
    }
    if (phoneInput && !phoneInput.value) {
      var saved = String(member.phone || "").replace(/\D/g, "");
      if (saved.indexOf("254") === 0) {
        saved = saved.slice(3);
      } else if (saved.indexOf("0") === 0) {
        saved = saved.slice(1);
      }
      if (/^(7|1)\d{8}$/.test(saved)) {
        phoneInput.value = saved;
      }
    }
  };

  var findMember = async function () {
    var response = await fetch(API_BASE + "/members");
    if (!response.ok) {
      throw new Error("Failed to load members");
    }
    var members = await response.json();
    return members.find(function (m) {
      return m.id === memberId;
    });
  };

  var findSignedInMember = async function () {
    var token = "";
    try {
      token = localStorage.getItem("fitlife_token") || "";
    } catch (e) {}
    if (!token) {
      return null;
    }
    var response = await fetch(API_BASE + "/auth/me", {
      headers: { Authorization: "Bearer " + token }
    });
    if (!response.ok) {
      return null;
    }
    var data = await response.json();
    return data && data.member ? data.member : null;
  };

  var loadMemberData = async function () {
    try {
      member = memberId ? await findMember() : await findSignedInMember();
      if (member) {
        memberId = member.id;
        renderMember();
        setPayEnabled(true);
        return;
      }
      setPayEnabled(false);
      if (planDisplay) {
        planDisplay.textContent = "No plan";
      }
      if (amountDisplay) {
        amountDisplay.textContent = formatKsh(0);
      }
      if (billingDisplay) {
        billingDisplay.textContent = "No membership";
      }
      showFeedback(
        "No membership selected. Please choose a plan and register before you pay.",
        "error"
      );
    } catch (e) {
      console.warn("Payment: Error loading member data", e);
      setPayEnabled(false);
      showFeedback(
        "We could not load your membership details. Check your connection and refresh.",
        "error"
      );
    }
  };

  // Keep the phone field to 9 digits, for example 704168516
  var cleanDigits = function (value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (digits.indexOf("254") === 0) {
      digits = digits.slice(3);
    }
    if (digits.charAt(0) === "0") {
      digits = digits.slice(1);
    }
    return digits.slice(0, 9);
  };

  var validatePhone = function (digits) {
    if (!digits) {
      return "Please enter your M-Pesa phone number.";
    }
    if (!/^(7|1)\d{8}$/.test(digits)) {
      return "Enter a valid Safaricom number, for example 704168516.";
    }
    return "";
  };

  if (phoneInput) {
    phoneInput.addEventListener("input", function () {
      this.value = cleanDigits(this.value);
      setFieldError("mpesa-phone", "");
    });
  }

  var sendPrompt = async function (phone) {
    var response = await fetch(API_BASE + "/payments/stk-push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ memberId: memberId, phone: phone })
    });

    var data = null;
    try {
      data = await response.json();
    } catch (e) {}

    if (!response.ok || !data || !data.payment) {
      throw new Error(
        (data && data.error) || "The payment prompt could not be sent. Please try again."
      );
    }
    return data.payment;
  };

  var checkStatus = async function (paymentId) {
    var response = await fetch(API_BASE + "/payments/status/" + encodeURIComponent(paymentId));
    if (!response.ok) {
      return null;
    }
    return response.json();
  };

  var finishPayment = function (payment) {
    if (pollTimer) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
    setWaiting(false);
    var receipt = payment.mpesaReceipt ? " M-Pesa code: " + payment.mpesaReceipt + "." : "";
    showFeedback(
      "Payment received. Thank you for your payment of " +
        formatKsh(payment.amount) +
        "." +
        receipt +
        " Redirecting to your account...",
      "success"
    );
    window.setTimeout(function () {
      var signedIn = false;
      try {
        signedIn = Boolean(localStorage.getItem("fitlife_token"));
      } catch (e) {}
      window.location.href = signedIn ? "account.html" : "join.html?registered=true";
    }, 3000);
  };

  var watchPayment = function (payment) {
    var startedAt = Date.now();
    if (pollTimer) {
      window.clearInterval(pollTimer);
    }
    pollTimer = window.setInterval(async function () {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        window.clearInterval(pollTimer);
        pollTimer = null;
        setWaiting(false);
        setPayEnabled(true);
        if (submitBtn) {
          submitBtn.textContent = "Send payment request";
        }
        showFeedback(
          "We have not seen your payment yet. If you entered your PIN, wait a moment and check your account. You can also send the request again.",
          "error"
        );
        return;
      }

      try {
        var status = await checkStatus(payment.id);
        if (!status) {
          return;
        }
        if (status.status === "completed") {
          finishPayment(status);
        } else if (status.status === "failed" || status.status === "cancelled") {
          if (pollTimer) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
          setWaiting(false);
          setPayEnabled(true);
          if (submitBtn) {
            submitBtn.textContent = "Try again";
          }
          showFeedback(
            status.failureReason ||
              "The payment did not go through. Please try again.",
            "error"
          );
        }
      } catch (e) {
        console.warn("Payment: Status check failed", e);
      }
    }, POLL_INTERVAL_MS);
  };

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!member || !memberId) {
      showFeedback(
        "No membership selected. Please choose a plan and register first.",
        "error"
      );
      return;
    }

    var digits = cleanDigits(phoneInput ? phoneInput.value : "");
    var phoneError = validatePhone(digits);
    setFieldError("mpesa-phone", phoneError);

    var termsPayment = document.getElementById("terms-payment");
    var termsError = "";
    if (!termsPayment || !termsPayment.checked) {
      termsError = "Please accept the payment terms.";
    }
    setFieldError("terms-payment", termsError);

    if (phoneError || termsError) {
      showFeedback("Please fix the highlighted fields and try again.", "error");
      if (phoneError && phoneInput) {
        phoneInput.focus();
      }
      return;
    }

    hideFeedback();
    setPayEnabled(false);
    if (submitBtn) {
      submitBtn.textContent = "Sending request...";
    }

    try {
      var payment = await sendPrompt(digits);
      setWaiting(
        true,
        "Request sent to +254 " +
          digits +
          ". Check your phone and enter your M-Pesa PIN for " +
          formatKsh(payment.amount) +
          "."
      );
      if (submitBtn) {
        submitBtn.textContent = "Waiting for M-Pesa...";
      }
      watchPayment(payment);
    } catch (e) {
      setWaiting(false);
      setPayEnabled(true);
      if (submitBtn) {
        submitBtn.textContent = "Send payment request";
      }
      showFeedback(e.message || "An error occurred. Please try again.", "error");
    }
  });

  // Initialize
  setPayEnabled(false);
  loadPricing().then(loadMemberData);
})();
