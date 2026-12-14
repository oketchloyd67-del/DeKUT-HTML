(function () {
  "use strict";

  var greeting = document.getElementById("account-greeting");
  var subtitle = document.getElementById("account-subtitle");
  var feedback = document.getElementById("account-feedback");
  var paymentsList = document.getElementById("account-payments");
  var payLink = document.getElementById("account-pay-link");
  var logoutBtn = document.getElementById("logout-btn");

  var showFeedback = function (message, type) {
    if (!feedback) {
      return;
    }
    feedback.textContent = message;
    feedback.className = "form-feedback show " + type;
  };

  var formatDate = function (value) {
    if (!value) {
      return "-";
    }
    var date = new Date(value);
    if (isNaN(date.getTime())) {
      return "-";
    }
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  var setText = function (id, value) {
    var el = document.getElementById(id);
    if (el) {
      el.textContent = value === undefined || value === null || value === "" ? "-" : value;
    }
  };

  var renderPayments = function (payments) {
    if (!paymentsList) {
      return;
    }
    if (!payments || !payments.length) {
      paymentsList.innerHTML = "<li>No payments recorded yet.</li>";
      return;
    }
    paymentsList.innerHTML = payments
      .slice()
      .reverse()
      .map(function (payment) {
        var amount = parseFloat(payment.amount) || 0;
        return (
          "<li><strong>Ksh " +
          amount.toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 2 }) +
          "</strong> &middot; " +
          formatDate(payment.paidAt) +
          "<span>" +
          (payment.plan || "") +
          " plan, " +
          (payment.billing || "Monthly").toLowerCase() +
          " billing</span></li>"
        );
      })
      .join("");
  };

  var renderSession = function (session) {
    var member = session.member;
    var payments = session.payments || [];

    if (greeting) {
      greeting.textContent = "Hello, " + String(member.fullname || "").split(/\s+/)[0];
    }
    if (subtitle) {
      subtitle.textContent =
        "Manage your FitLife Gym membership, billing, and payments.";
    }

    setText("account-plan", member.plan);
    setText(
      "account-billing",
      member.billing === "Yearly" ? "Yearly (20% off)" : "Monthly"
    );
    setText("account-status", member.active ? "Active" : "Inactive");
    setText("account-email", member.email);
    setText("account-phone", member.phone);
    setText("account-goal", member.goal || "Not specified");
    setText("account-since", formatDate(member.registeredAt));

    var latest = payments.length ? payments[payments.length - 1] : null;
    if (payLink) {
      payLink.href = "payment.html?member=" + encodeURIComponent(member.id);
      payLink.textContent = latest ? "Renew membership" : "Complete payment";
    }
    if (latest) {
      showFeedback(
        "Payment of Ksh " +
          (parseFloat(latest.amount) || 0).toLocaleString("en-KE", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2
          }) +
          " received on " +
          formatDate(latest.paidAt) +
          ". Your membership is active.",
        "success"
      );
    } else {
      showFeedback(
        "Your account is active but no payment has been recorded yet. Complete your payment to activate your plan.",
        "error"
      );
    }

    renderPayments(payments);
  };

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {
      logoutBtn.disabled = true;
      logoutBtn.textContent = "Logging out...";
      await MemberAuth.logout();
      window.location.href = "login.html";
    });
  }

  MemberAuth.requireSession("login.html").then(function (session) {
    if (session) {
      renderSession(session);
    }
  });
})();
