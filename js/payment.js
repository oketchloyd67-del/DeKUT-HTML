/**
 * Payment Processing JavaScript
 * Handles membership payment processing via the local API
 */

(function () {
  "use strict";

  var form = document.getElementById("payment-form");
  var paymentStatus = document.getElementById("payment-status");
  var planDisplay = document.getElementById("payment-plan-display");
  var amountDisplay = document.getElementById("payment-amount-display");
  var billingDisplay = document.getElementById("payment-billing-display");
  var submitBtn = form ? form.querySelector('button[type="submit"]') : null;

  if (!form) {
    return;
  }

  var API_BASE = window.FITLIFE_API_BASE || "/api";

  var params = new URLSearchParams(window.location.search);
  var memberId = params.get("member") || "";
  var member = null;
  var pricing = { Basic: 30, Pro: 55, Elite: 90 };

  var expiryPattern = /^(0[1-9]|1[0-2])\/[0-9]{2}$/;
  var cvvPattern = /^\d{3,4}$/;

  var formatCardNumber = function (value) {
    var digits = value.replace(/\D/g, "").slice(0, 19);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  };

  var formatExpiry = function (value) {
    var digits = value.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 2) {
      return digits.substring(0, 2) + "/" + digits.substring(2);
    }
    return digits;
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

  var showFeedback = function (message, type) {
    if (!paymentStatus) {
      return;
    }
    paymentStatus.textContent = message;
    paymentStatus.className = "form-feedback show " + type;
    paymentStatus.style.display = "block";
    paymentStatus.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  var setPayEnabled = function (enabled) {
    if (submitBtn) {
      submitBtn.disabled = !enabled;
    }
  };

  var priceFor = function (plan) {
    return parseFloat(pricing[plan]) || 0;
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
            pricing[plan] = parseFloat(settings.pricing[plan].price) || pricing[plan];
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
    var basePrice = priceFor(member.plan);
    var total =
      member.billing === "Yearly"
        ? basePrice * 12 * 0.8
        : basePrice;

    if (planDisplay) {
      planDisplay.textContent = member.plan + " Membership";
    }
    if (amountDisplay) {
      amountDisplay.textContent = "$" + total.toFixed(2);
    }
    if (billingDisplay) {
      billingDisplay.textContent =
        member.billing === "Yearly"
          ? "Yearly billing (20% discount applied)"
          : "Monthly billing";
    }
  };

  var loadMemberData = async function () {
    if (!memberId) {
      if (planDisplay) {
        planDisplay.textContent = "No plan selected";
      }
      if (amountDisplay) {
        amountDisplay.textContent = "$0.00";
      }
      if (billingDisplay) {
        billingDisplay.textContent = "Choose a membership plan first";
      }
      setPayEnabled(false);
      showFeedback(
        "No membership selected. Please choose a plan and register before paying.",
        "error"
      );
      return;
    }

    try {
      var response = await fetch(API_BASE + "/members");
      if (!response.ok) {
        throw new Error("Failed to load members");
      }
      var members = await response.json();
      member = members.find(function (m) {
        return m.id === memberId;
      });

      if (member) {
        renderMember();
        setPayEnabled(true);
      } else {
        setPayEnabled(false);
        showFeedback(
          "We could not find that membership. Please register again or contact the front desk.",
          "error"
        );
      }
    } catch (e) {
      console.warn("Payment: Error loading member data", e);
      setPayEnabled(false);
      showFeedback(
        "We could not load your membership details. Please check your connection and refresh.",
        "error"
      );
    }
  };

  var validateCardNumber = function (value) {
    var digits = value.replace(/\s/g, "");
    if (!digits) {
      return "Please enter your card number.";
    }
    if (!/^\d+$/.test(digits)) {
      return "Card number must contain only digits.";
    }
    if (digits.length < 13 || digits.length > 19) {
      return "Card number must be 13-19 digits.";
    }
    // Luhn check
    var sum = 0;
    var alternate = false;
    for (var i = digits.length - 1; i >= 0; i--) {
      var digit = parseInt(digits[i], 10);
      if (alternate) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      sum += digit;
      alternate = !alternate;
    }
    if (sum % 10 !== 0) {
      return "Invalid card number.";
    }
    return "";
  };

  var validateExpiry = function (value) {
    if (!value) {
      return "Please enter the expiry date.";
    }
    if (!expiryPattern.test(value)) {
      return "Use MM/YY format.";
    }
    var parts = value.split("/");
    var month = parseInt(parts[0], 10);
    var year = parseInt(parts[1], 10) + 2000;
    var now = new Date();
    var expiryDate = new Date(year, month, 0, 23, 59, 59);
    if (expiryDate < now) {
      return "Card has expired.";
    }
    return "";
  };

  var processPayment = async function () {
    var response = await fetch(API_BASE + "/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        memberId: memberId,
        paymentMethod: "card"
      })
    });

    var data = null;
    try {
      data = await response.json();
    } catch (e) {}

    if (!response.ok) {
      throw new Error((data && data.error) || "Payment processing failed.");
    }
    return data.payment;
  };

  // Real-time formatting
  var cardNumberInput = document.getElementById("card-number");
  var cardExpiryInput = document.getElementById("card-expiry");
  var cvvInput = document.getElementById("card-cvv");

  if (cardNumberInput) {
    cardNumberInput.addEventListener("input", function () {
      this.value = formatCardNumber(this.value);
    });
  }

  if (cardExpiryInput) {
    cardExpiryInput.addEventListener("input", function () {
      this.value = formatExpiry(this.value);
    });
  }

  if (cvvInput) {
    cvvInput.addEventListener("input", function () {
      this.value = this.value.replace(/\D/g, "").slice(0, 4);
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!memberId) {
      showFeedback(
        "No membership selected. Please choose a plan and register first.",
        "error"
      );
      return;
    }

    var cardName = document.getElementById("card-name").value.trim();
    var cardNumber = document.getElementById("card-number").value.trim();
    var cardExpiry = document.getElementById("card-expiry").value.trim();
    var cardCvv = document.getElementById("card-cvv").value.trim();
    var termsPayment = document.getElementById("terms-payment");
    var firstInvalid = null;

    if (!cardName) {
      setFieldError("card-name", "Please enter the cardholder name.");
      firstInvalid = firstInvalid || document.getElementById("card-name");
    } else {
      setFieldError("card-name", "");
    }

    var cardError = validateCardNumber(cardNumber);
    setFieldError("card-number", cardError);
    if (cardError) {
      firstInvalid = firstInvalid || document.getElementById("card-number");
    }

    var expiryError = validateExpiry(cardExpiry);
    setFieldError("card-expiry", expiryError);
    if (expiryError) {
      firstInvalid = firstInvalid || document.getElementById("card-expiry");
    }

    var cvvError = "";
    if (!cardCvv) {
      cvvError = "Please enter the CVV.";
    } else if (!cvvPattern.test(cardCvv)) {
      cvvError = "CVV must be 3-4 digits.";
    }
    setFieldError("card-cvv", cvvError);
    if (cvvError) {
      firstInvalid = firstInvalid || document.getElementById("card-cvv");
    }

    var termsError = "";
    if (!termsPayment || !termsPayment.checked) {
      termsError = "Please accept the payment terms.";
    }
    setFieldError("terms-payment", termsError);
    if (termsError) {
      firstInvalid = firstInvalid || termsPayment;
    }

    if (firstInvalid) {
      showFeedback("Please fix the highlighted fields and try again.", "error");
      firstInvalid.focus();
      return;
    }

    var originalText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.textContent = "Processing Payment...";
      submitBtn.disabled = true;
    }

    try {
      var payment = await processPayment();
      showFeedback(
        "Payment successful. Thank you for your payment of $" +
          parseFloat(payment.amount).toFixed(2) +
          ". Payment reference: " +
          payment.id +
          ". Redirecting to your account...",
        "success"
      );
      window.setTimeout(function () {
        var signedIn = false;
        try {
          signedIn = Boolean(localStorage.getItem("fitlife_token"));
        } catch (e) {}
        window.location.href = signedIn ? "account.html" : "join.html?registered=true";
      }, 2500);
    } catch (e) {
      showFeedback(
        e.message || "An error occurred while processing your payment. Please try again.",
        "error"
      );
      if (submitBtn) {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    }
  });

  // Initialize
  setPayEnabled(false);
  loadPricing().then(loadMemberData);
})();
