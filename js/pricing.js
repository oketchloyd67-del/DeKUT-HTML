(function () {
  "use strict";
  var toggle = document.getElementById("billing-toggle");
  var prices = Array.prototype.slice.call(
    document.querySelectorAll(".plan-price[data-monthly]")
  );
  var monthlyLabel = document.getElementById("label-monthly");
  var yearlyLabel = document.getElementById("label-yearly");
  if (!toggle || !prices.length) {
    return;
  }
  var YEARLY_DISCOUNT = 0.2;
  var MONTHS = 12;
  var formatMoney = function (amount) {
    return "Ksh " + amount.toLocaleString("en-KE");
  };
  var updateBilling = function () {
    var yearly = toggle.checked;
    prices.forEach(function (priceEl) {
      var monthly = parseFloat(priceEl.getAttribute("data-monthly"));
      if (!isFinite(monthly) || monthly <= 0) {
        return;
      }
      var card = priceEl.closest(".pricing-card");
      var billingNote = card ? card.querySelector(".plan-billing") : null;
      if (yearly) {
        var monthlyEquivalent = monthly * (1 - YEARLY_DISCOUNT);
        var yearlyTotal = monthly * (1 - YEARLY_DISCOUNT) * MONTHS;
        priceEl.innerHTML =
          formatMoney(Math.round(monthlyEquivalent)) + "<span>/mo</span>";
        if (billingNote) {
          billingNote.textContent =
            "Billed " +
            formatMoney(Math.round(yearlyTotal)) +
            " yearly, save 20%";
        }
      } else {
        priceEl.innerHTML = formatMoney(monthly) + "<span>/mo</span>";
        if (billingNote) {
          billingNote.textContent = "Billed monthly, cancel anytime";
        }
      }
    });
    if (monthlyLabel && yearlyLabel) {
      monthlyLabel.classList.toggle("is-active", !yearly);
      yearlyLabel.classList.toggle("is-active", yearly);
    }
  };
  toggle.addEventListener("change", updateBilling);
  updateBilling();
})();
