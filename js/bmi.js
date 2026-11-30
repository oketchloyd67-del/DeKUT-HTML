(function () {
  "use strict";
  var form = document.getElementById("bmi-form");
  var weightInput = document.getElementById("bmi-weight");
  var heightInput = document.getElementById("bmi-height");
  var weightUnitLabel = document.getElementById("weight-unit-label");
  var heightUnitLabel = document.getElementById("height-unit-label");
  var metricBtn = document.getElementById("unit-metric");
  var imperialBtn = document.getElementById("unit-imperial");
  var scoreOutput = document.getElementById("bmi-score");
  var categoryOutput = document.getElementById("bmi-category");
  var needle = document.getElementById("bmi-needle");
  var resultPanel = document.getElementById("bmi-result");
  if (
    !form ||
    !weightInput ||
    !heightInput ||
    !metricBtn ||
    !imperialBtn ||
    !scoreOutput ||
    !categoryOutput ||
    !needle ||
    !resultPanel
  ) {
    return;
  }
  var UNITS = {
    metric: {
      weightLabel: "kg",
      heightLabel: "cm",
      weightMin: 15,
      weightMax: 500,
      heightMin: 40,
      heightMax: 300,
      weightFactor: 1,
      heightFactor: 0.01,
      weightFromKg: 1,
      heightFromCm: 1
    },
    imperial: {
      weightLabel: "lbs",
      heightLabel: "in",
      weightMin: 33,
      weightMax: 1200,
      heightMin: 15.7,
      heightMax: 120,
      weightFactor: 0.45359237,
      heightFactor: 0.0254,
      weightFromKg: 2.20462262,
      heightFromCm: 0.39370079
    }
  };
  var currentUnit = "metric";
  var round = function (value, digits) {
    var factor = Math.pow(10, digits);
    return Math.round(value * factor) / factor;
  };
  var getCategory = function (bmi) {
    if (bmi < 18.5) {
      return { label: "Underweight", color: "#38bdf8" };
    }
    if (bmi < 25) {
      return { label: "Normal weight", color: "#22c55e" };
    }
    if (bmi < 30) {
      return { label: "Overweight", color: "#f59e0b" };
    }
    return { label: "Obese", color: "#ef4444" };
  };
  var updateGauge = function (bmi, color) {
    var clamped = Math.min(40, Math.max(15, bmi));
    var angle = -90 + ((clamped - 15) / 25) * 180;
    needle.style.transform = "translateX(-50%) rotate(" + angle + "deg)";
    resultPanel.style.setProperty("--cat", color);
    categoryOutput.style.color = color;
  };
  var calculate = function () {
    var weight = parseFloat(weightInput.value);
    var height = parseFloat(heightInput.value);
    if (!isFinite(weight) || !isFinite(height) || weight <= 0 || height <= 0) {
      scoreOutput.textContent = "--";
      categoryOutput.textContent = "Enter your weight and height";
      return;
    }
    var units = UNITS[currentUnit];
    var weightKg = weight * units.weightFactor;
    var heightM = height * units.heightFactor;
    if (heightM <= 0) {
      scoreOutput.textContent = "--";
      categoryOutput.textContent = "Enter a valid height";
      return;
    }
    var bmi = weightKg / (heightM * heightM);
    if (!isFinite(bmi)) {
      scoreOutput.textContent = "--";
      categoryOutput.textContent = "Enter valid measurements";
      return;
    }
    var category = getCategory(bmi);
    scoreOutput.textContent = bmi.toFixed(1);
    categoryOutput.textContent = category.label;
    updateGauge(bmi, category.color);
  };
  var applyUnit = function (unit) {
    if (unit === currentUnit) {
      return;
    }
    var from = UNITS[currentUnit];
    var to = UNITS[unit];
    var weight = parseFloat(weightInput.value);
    var height = parseFloat(heightInput.value);
    if (isFinite(weight) && weight > 0) {
      var weightKg = weight * from.weightFactor;
      weightInput.value = round(weightKg * to.weightFromKg, 1);
    }
    if (isFinite(height) && height > 0) {
      var heightCm = height * from.heightFactor * 100;
      heightInput.value = round(heightCm * to.heightFromCm, 1);
    }
    currentUnit = unit;
    weightInput.min = String(to.weightMin);
    weightInput.max = String(to.weightMax);
    heightInput.min = String(to.heightMin);
    heightInput.max = String(to.heightMax);
    weightUnitLabel.textContent = to.weightLabel;
    heightUnitLabel.textContent = to.heightLabel;
    metricBtn.classList.toggle("active", unit === "metric");
    metricBtn.setAttribute("aria-pressed", String(unit === "metric"));
    imperialBtn.classList.toggle("active", unit === "imperial");
    imperialBtn.setAttribute("aria-pressed", String(unit === "imperial"));
    calculate();
  };
  metricBtn.addEventListener("click", function () {
    applyUnit("metric");
  });
  imperialBtn.addEventListener("click", function () {
    applyUnit("imperial");
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    calculate();
  });
  weightInput.addEventListener("input", calculate);
  heightInput.addEventListener("input", calculate);
  calculate();
})();
