(function () {
  "use strict";

  var form = document.getElementById("login-form");
  if (!form) {
    return;
  }

  var email = document.getElementById("login-email");
  var password = document.getElementById("login-password");
  var feedback = document.getElementById("login-feedback");
  var submitBtn = document.getElementById("login-submit");
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var setFieldState = function (input, errorId, message) {
    var row = input.closest(".form-row");
    var error = document.getElementById(errorId);
    if (row) {
      row.classList.toggle("invalid", Boolean(message));
    }
    if (error) {
      error.textContent = message;
    }
    input.setAttribute("aria-invalid", message ? "true" : "false");
    return !message;
  };

  var setFieldStateFor = function (input, message) {
    return setFieldState(input, "error-" + input.id, message);
  };

  var showFeedback = function (message, type) {
    if (!feedback) {
      return;
    }
    feedback.textContent = message;
    feedback.className = "form-feedback show " + type;
  };

  var validate = function () {
    var firstInvalid = null;
    if (!emailPattern.test(email.value.trim())) {
      setFieldStateFor(email, "Please enter a valid email address.");
      firstInvalid = firstInvalid || email;
    } else {
      setFieldStateFor(email, "");
    }
    if (!password.value) {
      setFieldStateFor(password, "Please enter your password.");
      firstInvalid = firstInvalid || password;
    } else {
      setFieldStateFor(password, "");
    }
    return firstInvalid;
  };

  [email, password].forEach(function (input) {
    input.addEventListener("input", function () {
      var row = input.closest(".form-row");
      if (row && row.classList.contains("invalid")) {
        setFieldStateFor(input, "");
      }
    });
  });

  // Already signed in? Go straight to the account page.
  if (MemberAuth.getToken()) {
    MemberAuth.me().then(function (session) {
      if (session) {
        window.location.replace("account.html");
      }
    });
  }

  var params = new URLSearchParams(window.location.search);
  if (params.get("email")) {
    email.value = params.get("email");
  }
  if (params.get("registered") === "true") {
    showFeedback("Your account is ready. Please log in to continue.", "success");
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    var firstInvalid = validate();
    if (firstInvalid) {
      showFeedback("Please fix the highlighted fields and try again.", "error");
      firstInvalid.focus();
      return;
    }

    var originalText = submitBtn.textContent;
    submitBtn.textContent = "Signing in...";
    submitBtn.disabled = true;

    try {
      await MemberAuth.login(email.value.trim(), password.value);
      showFeedback("Signed in. Taking you to your account...", "success");
      window.location.href = "account.html";
    } catch (e) {
      showFeedback(e.message || "Could not sign you in. Please try again.", "error");
      password.focus();
    } finally {
      submitBtn.textContent = originalText;
      submitBtn.disabled = false;
    }
  });
})();
