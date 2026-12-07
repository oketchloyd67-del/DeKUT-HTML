(function () {
  "use strict";
  var form = document.getElementById("join-form");
  if (!form) {
    return;
  }
  var fullname = document.getElementById("fullname");
  var email = document.getElementById("email");
  var phone = document.getElementById("phone");
  var plan = document.getElementById("selected-plan");
  var billing = document.getElementById("billing-cycle");
  var terms = document.getElementById("terms");
  var feedback = document.getElementById("form-feedback");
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
      console.warn('Form: Error updating member count', e);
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
    var phoneValue = phone.value.trim();
    var goalValue = document.getElementById("goal") ? document.getElementById("goal").value : "";
    // Save member data via API
    var memberData = {
      fullname: fullname.value.trim(),
      email: emailAddress,
      phone: phoneValue,
      plan: chosenPlan,
      billing: chosenBilling,
      goal: goalValue
    };
    var saved = await MemberData.saveMember(memberData);
    if (saved) {
      // Process payment for the membership
      try {
        const paymentResponse = await fetch('https://fit-life-gym-dib1.onrender.com/api/payments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            memberId: saved.id,
            paymentMethod: 'card'
          })
        });
        if (paymentResponse.ok) {
          const paymentData = await paymentResponse.json();
          showFeedback(
            "Thanks, " +
              name +
              "! Your " +
              chosenPlan +
              " membership request (" +
              chosenBilling.toLowerCase() +
              " billing) is in. A payment of $" +
              parseFloat(paymentData.payment.amount).toFixed(2) +
              " has been processed. We will contact you at " +
              emailAddress +
              " within one business day to activate your membership.",
            "success"
          );
          updateMemberCount(); // Refresh member count after successful registration
        } else {
          showFeedback(
            "Thanks, " +
              name +
              "! Your " +
              chosenPlan +
              " membership request (" +
              chosenBilling.toLowerCase() +
              " billing) is in. We will contact you at " +
              emailAddress +
              " within one business day to activate your membership.",
            "success"
          );
          updateMemberCount(); // Refresh member count after successful registration
        }
      } catch (e) {
        showFeedback(
          "Thanks, " +
            name +
            "! Your " +
            chosenPlan +
            " membership request (" +
            chosenBilling.toLowerCase() +
            " billing) is in. We will contact you at " +
            emailAddress +
            " within one business day to activate your membership.",
          "success"
        );
        updateMemberCount(); // Refresh member count after successful registration
      }
    }
    feedback.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
})();
