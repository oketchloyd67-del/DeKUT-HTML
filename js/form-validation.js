(function () {
  "use strict";
  var form = document.getElementById("join-form");
  if (!form) {
    return;
  }
  var fullname = document.getElementById("fullname");
  var email = document.getElementById("email");
  var phone = document.getElementById("phone");
  var password = document.getElementById("password");
  var confirmPassword = document.getElementById("confirm-password");
  var plan = document.getElementById("selected-plan");
  var billing = document.getElementById("billing-cycle");
  var terms = document.getElementById("terms");
  var feedback = document.getElementById("form-feedback");
  var submitBtn = form.querySelector('button[type="submit"]');
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var validators = [
    {
      input: fullname,
      error: document.getElementById("error-fullname"),
      validate: function (value) {
        if (!value.trim()) {
          return "Please enter your full name.";
        }
        if (value.trim().length < 2) {
          return "Your name must be at least 2 characters.";
        }
        return "";
      }
    },
    {
      input: email,
      error: document.getElementById("error-email"),
      validate: function (value) {
        if (!value.trim()) {
          return "Please enter your email address.";
        }
        if (!emailPattern.test(value.trim())) {
          return "Please enter a valid email address.";
        }
        return "";
      }
    },
    {
      input: phone,
      error: document.getElementById("error-phone"),
      validate: function (value) {
        var digits = value.replace(/\D/g, "");
        if (!value.trim()) {
          return "Please enter your phone number.";
        }
        if (!/^[+()\d\s-]+$/.test(value.trim())) {
          return "Use only digits, spaces, and + ( ) - characters.";
        }
        if (digits.length < 7 || digits.length > 15) {
          return "Please enter a valid phone number.";
        }
        return "";
      }
    },
    {
      input: password,
      error: document.getElementById("error-password"),
      validate: function (value) {
        if (!value) {
          return "Please choose a password.";
        }
        if (value.length < 8) {
          return "Your password must be at least 8 characters.";
        }
        return "";
      }
    },
    {
      input: confirmPassword,
      error: document.getElementById("error-confirm-password"),
      validate: function (value) {
        if (!value) {
          return "Please confirm your password.";
        }
        if (password && value !== password.value) {
          return "Passwords do not match.";
        }
        return "";
      }
    },
    {
      input: plan,
      error: document.getElementById("error-plan"),
      validate: function (value) {
        if (!value) {
          return "Please choose a membership plan.";
        }
        return "";
      }
    },
    {
      input: terms,
      error: document.getElementById("error-terms"),
      validate: function (value, input) {
        if (!input.checked) {
          return "Please accept the terms to continue.";
        }
        return "";
      }
    }
  ];
  var setFieldState = function (field, message) {
    var row = field.input.closest(".form-row");
    if (row) {
      row.classList.toggle("invalid", Boolean(message));
    }
    if (field.error) {
      field.error.textContent = message;
    }
    field.input.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  };
  var validateField = function (field) {
    return setFieldState(field, field.validate(field.input.value, field.input));
  };
  validators.forEach(function (field) {
    if (!field.input) {
      return;
    }
    var revalidate = function () {
      var row = field.input.closest(".form-row");
      if (row && row.classList.contains("invalid")) {
        validateField(field);
      }
    };
    field.input.addEventListener("input", revalidate);
    field.input.addEventListener("change", revalidate);
    field.input.addEventListener("blur", revalidate);
  });
  var params = new URLSearchParams(window.location.search);
  var requestedPlan = (params.get("plan") || "").toLowerCase();
  var requestedBilling = (params.get("billing") || "").toLowerCase();
  if (requestedPlan && plan) {
    Array.prototype.forEach.call(plan.options, function (option) {
      if (option.value.toLowerCase() === requestedPlan) {
        plan.value = option.value;
      }
    });
  }
  if (billing) {
    if (requestedBilling.indexOf("year") === 0) {
      billing.value = "Yearly";
    } else if (requestedBilling.indexOf("month") === 0) {
      billing.value = "Monthly";
    }
  }
  var showFeedback = function (message, type) {
    if (!feedback) {
      return;
    }
    feedback.textContent = message;
    feedback.className = "form-feedback show " + type;
  };
  // Initialize member count display
  async function updateMemberCount() {
    try {
      var count = await MemberData.getMemberCount();
      var display = document.getElementById("member-count-display");
      if (display) {
        display.textContent = count;
      }
    } catch (e) {
      console.warn("Form: Error updating member count", e);
    }
  }

  updateMemberCount();

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    var firstInvalid = null;
    validators.forEach(function (field) {
      if (field.input && !validateField(field) && !firstInvalid) {
        firstInvalid = field.input;
      }
    });
    if (firstInvalid) {
      showFeedback("Please fix the highlighted fields and try again.", "error");
      firstInvalid.focus();
      return;
    }
    var name = fullname.value.trim().split(/\s+/)[0];
    var chosenPlan = plan.value;
    var chosenBilling = billing ? billing.value : "Monthly";
    var emailAddress = email.value.trim();
    var memberData = {
      fullname: fullname.value.trim(),
      email: emailAddress,
      phone: phone.value.trim(),
      plan: chosenPlan,
      billing: chosenBilling,
      goal: document.getElementById("goal")
        ? document.getElementById("goal").value
        : "",
      password: password.value
    };
    var originalText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Creating your account...";
    }
    try {
      await MemberAuth.register(memberData);
      showFeedback(
        "Welcome, " +
          name +
          "! Your " +
          chosenPlan +
          " membership (" +
          chosenBilling.toLowerCase() +
          " billing) is set up. Taking you to your account to complete payment...",
        "success"
      );
      updateMemberCount();
      window.location.href = "account.html";
      return;
    } catch (e) {
      showFeedback(
        e.message || "We could not create your account. Please try again.",
        "error"
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
    if (feedback) {
      feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });
})();
