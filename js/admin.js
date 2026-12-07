/**
 * Admin Panel JavaScript
 * Manages members, trainers, classes, and gym settings
 */

(function () {
  "use strict";

  // DOM Elements
  var statMembers = document.getElementById("stat-members");
  var statTrainers = document.getElementById("stat-trainers");
  var statClasses = document.getElementById("stat-classes");
  var statRevenue = document.getElementById("stat-revenue");
  var membersTableBody = document.getElementById("members-table-body");
  var memberSearch = document.getElementById("member-search");
  var exportBtn = document.getElementById("export-members");
  var clearBtn = document.getElementById("clear-members");
  var trainersGrid = document.getElementById("trainers-admin-grid");
  var trainerSearch = document.getElementById("trainer-search");
  var addTrainerBtn = document.getElementById("add-trainer-btn");
  var saveSettingsBtn = document.getElementById("save-settings");
  var savePricingBtn = document.getElementById("save-pricing");

  // Trainer data
  var trainersData = [
    { id: 1, name: "Sarah Kimani", role: "Yoga & Mobility Coach", img: "assets/images/photos/trainer-sarah.jpg", email: "sarah@fitlifegym.co.ke", phone: "+254 712 111 111" },
    { id: 2, name: "Brian Ochieng", role: "Head CrossFit & Strength Coach", img: "assets/images/photos/trainer-brian.jpg", email: "brian@fitlifegym.co.ke", phone: "+254 712 222 222" },
    { id: 3, name: "Amina Hassan", role: "Boxing & HIIT Instructor", img: "assets/images/photos/trainer-amina.jpg", email: "amina@fitlifegym.co.ke", phone: "+254 712 333 333" },
    { id: 4, name: "David Mwangi", role: "Spin & Endurance Specialist", img: "assets/images/photos/trainer-david.jpg", email: "david@fitlifegym.co.ke", phone: "+254 712 444 444" }
  ];

  // Tab system
  var tabBtns = document.querySelectorAll(".admin-tab-btn");
  var tabPanels = document.querySelectorAll(".admin-tab-panel");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tab = btn.getAttribute("data-tab");
      tabBtns.forEach(function (b) { b.classList.remove("active"); });
      tabPanels.forEach(function (p) {
        p.classList.remove("active");
        if (p.id === "tab-" + tab) {
          p.classList.add("active");
        }
      });
      btn.classList.add("active");
    });
  });

  // Update stats
  function updateStats() {
    var memberCount = MemberData.getMemberCount();
    statMembers.textContent = memberCount;
    
    // Calculate estimated monthly revenue
    var members = MemberData.getMembers();
    var revenue = 0;
    members.forEach(function (m) {
      if (m.plan === "Basic") revenue += 30;
      else if (m.plan === "Pro") revenue += 55;
      else if (m.plan === "Elite") revenue += 90;
    });
    statRevenue.textContent = "$" + revenue.toLocaleString();
  }

  // Render members table
  function renderMembers(filter) {
    var members = MemberData.getMembers();
    var filtered = members;
    
    if (filter) {
      var lowerFilter = filter.toLowerCase();
      filtered = members.filter(function (m) {
        return m.fullname.toLowerCase().includes(lowerFilter) ||
               m.email.toLowerCase().includes(lowerFilter) ||
               m.plan.toLowerCase().includes(lowerFilter);
      });
    }

    if (filtered.length === 0) {
      membersTableBody.innerHTML = '<tr><td colspan="9" class="empty-state">No members found</td></tr>';
      return;
    }

    membersTableBody.innerHTML = filtered.map(function (member) {
      var date = new Date(member.timestamp);
      var dateStr = date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric"
      });
      return '<tr>' +
        '<td style="font-family: monospace; font-size: 0.72rem;">' + member.id + '</td>' +
        '<td><strong>' + escapeHtml(member.fullname) + '</strong></td>' +
        '<td>' + escapeHtml(member.email) + '</td>' +
        '<td>' + escapeHtml(member.phone) + '</td>' +
        '<td><span class="plan-badge ' + member.plan.toLowerCase() + '">' + member.plan + '</span></td>' +
        '<td>' + member.billing + '</td>' +
        '<td>' + escapeHtml(member.goal || "Not specified") + '</td>' +
        '<td>' + dateStr + '</td>' +
        '<td><button class="btn-view" onclick="adminViewMember(\'' + member.id + '\')">View</button> ' +
        '<button class="btn-danger" onclick="adminDeleteMember(\'' + member.id + '\')">Delete</button></td>' +
        '</tr>';
    }).join("");
  }

  // Simple escape for HTML
  function escapeHtml(text) {
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // Render trainers
  function renderTrainers(filter) {
    var filtered = trainersData;
    if (filter) {
      var lowerFilter = filter.toLowerCase();
      filtered = trainersData.filter(function (t) {
        return t.name.toLowerCase().includes(lowerFilter) ||
               t.role.toLowerCase().includes(lowerFilter);
      });
    }

    if (filtered.length === 0) {
      trainersGrid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 40px;">No trainers found</div>';
      return;
    }

    trainersGrid.innerHTML = filtered.map(function (trainer) {
      return '<div class="trainer-admin-card">' +
        '<img src="' + trainer.img + '" alt="' + trainer.name + '" class="trainer-admin-avatar" onerror="this.src=\'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23f26a21%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23fff%22 font-size=%2240%22 font-weight=%22bold%22>' + trainer.name.charAt(0) + '</text></svg>\'" class="trainer-admin-avatar">' +
        '<div class="trainer-admin-info">' +
        '<h4>' + trainer.name + '</h4>' +
        '<p>' + trainer.email + '</p>' +
        '<span class="trainer-admin-role">' + trainer.role + '</span>' +
        '</div>' +
        '<div class="trainer-admin-actions">' +
        '<button class="btn-view" onclick="adminViewTrainer(' + trainer.id + ')" style="padding: 6px 12px;">View Profile</button>' +
        '</div>' +
        '</div>';
    }).join("");
  }

  // Search handlers
  if (memberSearch) {
    memberSearch.addEventListener("input", function () {
      renderMembers(this.value);
    });
  }

  if (trainerSearch) {
    trainerSearch.addEventListener("input", function () {
      renderTrainers(this.value);
    });
  }

  // Export members
  if (exportBtn) {
    exportBtn.addEventListener("click", function () {
      var data = MemberData.exportMembers();
      var blob = new Blob([data], { type: "application/json" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "fitlife_members_export_" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  // Clear all members
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      if (confirm("Are you sure you want to delete all member data? This cannot be undone.")) {
        MemberData.clearAll();
        renderMembers("");
        updateStats();
        alert("All member data has been cleared.");
      }
    });
  }

  // Add trainer modal (simple inline form)
  if (addTrainerBtn) {
    addTrainerBtn.addEventListener("click", function () {
      var name = prompt("Trainer Name:");
      if (!name) return;
      var role = prompt("Trainer Role:");
      if (!role) return;
      var email = prompt("Email Address:");
      if (!email) return;
      
      var newTrainer = {
        id: trainersData.length > 0 ? Math.max.apply(null, trainersData.map(function (t) { return t.id; })) + 1 : 1,
        name: name,
        role: role,
        img: "assets/images/photos/trainer-default.jpg",
        email: email,
        phone: ""
      };
      
      trainersData.push(newTrainer);
      renderTrainers(trainerSearch ? trainerSearch.value : "");
    });
  }

  // Settings - Save gym info
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener("click", function () {
      var settings = {
        gymName: document.getElementById("setting-gym-name").value,
        phone: document.getElementById("setting-phone").value,
        email: document.getElementById("setting-email").value,
        location: document.getElementById("setting-location").value
      };
      
      try {
        localStorage.setItem("fitlife_settings", JSON.stringify(settings));
        alert("Settings saved successfully!");
      } catch (e) {
        alert("Error saving settings: " + e.message);
      }
    });
  }

  // Pricing - Save pricing
  if (savePricingBtn) {
    savePricingBtn.addEventListener("click", function () {
      var cards = document.querySelectorAll(".pricing-edit-card");
      var pricing = {};
      
      cards.forEach(function (card) {
        var plan = card.getAttribute("data-plan");
        var priceInput = card.querySelector(".plan-price-input");
        var featuresInput = card.querySelector(".plan-features-input");
        pricing[plan] = {
          price: parseFloat(priceInput.value) || 0,
          features: featuresInput.value
        };
      });
      
      try {
        localStorage.setItem("fitlife_pricing", JSON.stringify(pricing));
        alert("Pricing updated successfully!");
      } catch (e) {
        alert("Error saving pricing: " + e.message);
      }
    });
  }

  // Load saved settings
  function loadSettings() {
    try {
      var saved = localStorage.getItem("fitlife_settings");
      if (saved) {
        var settings = JSON.parse(saved);
        if (settings.gymName) document.getElementById("setting-gym-name").value = settings.gymName;
        if (settings.phone) document.getElementById("setting-phone").value = settings.phone;
        if (settings.email) document.getElementById("setting-email").value = settings.email;
        if (settings.location) document.getElementById("setting-location").value = settings.location;
      }
    } catch (e) {}
  }

  // Load saved pricing
  function loadPricing() {
    try {
      var saved = localStorage.getItem("fitlife_pricing");
      if (saved) {
        var pricing = JSON.parse(saved);
        Object.keys(pricing).forEach(function (plan) {
          var card = document.querySelector('.pricing-edit-card[data-plan="' + plan + '"]');
          if (card) {
            var priceInput = card.querySelector(".plan-price-input");
            var featuresInput = card.querySelector(".plan-features-input");
            if (priceInput) priceInput.value = pricing[plan].price;
            if (featuresInput) featuresInput.value = pricing[plan].features;
          }
        });
      }
    } catch (e) {}
  }

  // Global functions for onclick handlers
  window.adminViewMember = function (id) {
    var members = MemberData.getMembers();
    var member = members.find(function (m) { return m.id === id; });
    if (member) {
      alert(
        "Member Details:\n\n" +
        "Name: " + member.fullname + "\n" +
        "Email: " + member.email + "\n" +
        "Phone: " + member.phone + "\n" +
        "Plan: " + member.plan + "\n" +
        "Billing: " + member.billing + "\n" +
        "Goal: " + (member.goal || "Not specified") + "\n" +
        "Registered: " + new Date(member.timestamp).toLocaleString()
      );
    }
  };

  window.adminDeleteMember = function (id) {
    if (confirm("Delete this member record?")) {
      var members = MemberData.getMembers();
      var filtered = members.filter(function (m) { return m.id !== id; });
      try {
        localStorage.setItem("fitlife_members", JSON.stringify(filtered));
        renderMembers(memberSearch ? memberSearch.value : "");
        updateStats();
      } catch (e) {
        alert("Error deleting member: " + e.message);
      }
    }
  };

  window.adminViewTrainer = function (id) {
    var trainer = trainersData.find(function (t) { return t.id === id; });
    if (trainer) {
      alert(
        "Trainer Profile:\n\n" +
        "Name: " + trainer.name + "\n" +
        "Role: " + trainer.role + "\n" +
        "Email: " + trainer.email + "\n" +
        "Phone: " + (trainer.phone || "Not provided")
      );
    }
  };

  // Initialize
  updateStats();
  renderMembers("");
  renderTrainers("");
  loadSettings();
  loadPricing();

})();
