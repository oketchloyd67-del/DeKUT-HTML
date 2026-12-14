/**
 * Admin Panel JavaScript
 * Manages members, trainers, classes, and gym settings
 * Uses server-side JSON storage via API
 */

(function () {
  "use strict";

  // API host: same origin when this server hosts the pages, otherwise the deployed backend
  var API_BASE = window.FITLIFE_API_BASE || "/api";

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

  // Data stores
  var trainersData = [];
  var membersData = [];
  var paymentsData = [];

  // Tab system (delegated so dynamically added tabs, like Payments, also work)
  var activateTab = async function (btn) {
    var tab = btn.getAttribute("data-tab");
    document.querySelectorAll(".admin-tab-btn").forEach(function (b) {
      b.classList.remove("active");
    });
    document.querySelectorAll(".admin-tab-panel").forEach(function (p) {
      p.classList.toggle("active", p.id === "tab-" + tab);
    });
    btn.classList.add("active");

    // Load payments tab data when selected
    if (tab === "payments") {
      await renderPayments();
    }
  };

  var tabNav = document.querySelector(".admin-nav-tab");
  if (tabNav) {
    tabNav.addEventListener("click", function (event) {
      var btn = event.target.closest(".admin-tab-btn");
      if (btn) {
        activateTab(btn);
      }
    });
  }

  // Add Payments tab to the navigation if it doesn't exist
  function addPaymentsTab() {
    var nav = document.querySelector(".admin-nav-tab");
    if (nav && !document.querySelector('[data-tab="payments"]')) {
      var paymentsBtn = document.createElement("button");
      paymentsBtn.className = "admin-tab-btn";
      paymentsBtn.setAttribute("data-tab", "payments");
      paymentsBtn.textContent = "Payments";
      nav.appendChild(paymentsBtn);
      
      // Add payments tab panel
      var tabContent = document.querySelector(".admin-tab-content");
      if (tabContent) {
        var paymentsPanel = document.createElement("div");
        paymentsPanel.className = "admin-tab-panel";
        paymentsPanel.id = "tab-payments";
        paymentsPanel.innerHTML = `
          <div class="admin-toolbar">
            <input type="text" id="payment-search" class="admin-search" placeholder="Search payments..." />
            <span class="admin-info-text">Complete payment history and transaction records</span>
          </div>
          <div class="admin-table-wrapper">
            <table class="admin-table" id="payments-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Member Name</th>
                  <th>Email</th>
                  <th>Plan</th>
                  <th>Billing</th>
                  <th>Amount</th>
                  <th>Method</th>
                  <th>Status</th>
                  <th>Date Paid</th>
                </tr>
              </thead>
              <tbody id="payments-table-body">
                <tr>
                  <td colspan="9" class="empty-state">No payments recorded yet</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style="margin-top: 20px; padding: 16px; background: #f5f6f8; border-radius: 10px; text-align: center;">
            <strong>Total Revenue: <span id="total-revenue-display">$0.00</span></strong>
          </div>
        `;
        tabContent.appendChild(paymentsPanel);
        
        // Add payment search handler
        var paymentSearch = document.getElementById("payment-search");
        if (paymentSearch) {
          paymentSearch.addEventListener("input", async function () {
            await renderPayments(this.value);
          });
        }
      }
    }
  }

  // Update stats from API
  async function updateStats() {
    try {
      const [membersRes, revenueRes, trainersRes] = await Promise.all([
        fetch(API_BASE + '/members/count'),
        fetch(API_BASE + '/revenue'),
        fetch(API_BASE + '/trainers')
      ]);
      
      const memberData = await membersRes.json();
      statMembers.textContent = memberData.count;
      
      const revenueData = await revenueRes.json();
      statRevenue.textContent = "$" + parseFloat(revenueData.monthlyRevenue).toLocaleString();
      
      const trainersData = await trainersRes.json();
      const activeTrainers = trainersData.filter(t => t.active).length;
      statTrainers.textContent = activeTrainers;
      
      // Store for other functions
      window._trainersData = trainersData;
      
    } catch (e) {
      console.warn('Admin: Error updating stats', e);
      // Fallback to localStorage
      try {
        const offline = JSON.parse(localStorage.getItem('fitlife_members_offline') || '[]');
        statMembers.textContent = offline.length;
        statTrainers.textContent = 4;
      } catch (e2) {}
    }
  }

  // Render members table
  async function renderMembers(filter) {
    try {
      const members = await MemberData.getMembers();
      membersData = members;
      var filtered = members;
      
      if (filter) {
        var lowerFilter = filter.toLowerCase();
        filtered = members.filter(function (m) {
          return (m.fullname && m.fullname.toLowerCase().includes(lowerFilter)) ||
                 (m.email && m.email.toLowerCase().includes(lowerFilter)) ||
                 (m.plan && m.plan.toLowerCase().includes(lowerFilter));
        });
      }

      if (filtered.length === 0) {
        membersTableBody.innerHTML = '<tr><td colspan="9" class="empty-state">No members found</td></tr>';
        return;
      }

      membersTableBody.innerHTML = filtered.map(function (member) {
        var date = member.registeredAt ? new Date(member.registeredAt) : new Date();
        var dateStr = date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric"
        });
        var statusBadge = member.active 
          ? '<span class="status-badge active">Active</span>'
          : '<span class="status-badge inactive">Inactive</span>';
        
        return '<tr>' +
          '<td style="font-family: monospace; font-size: 0.72rem;">' + member.id + '</td>' +
          '<td><strong>' + escapeHtml(member.fullname) + '</strong> ' + statusBadge + '</td>' +
          '<td>' + escapeHtml(member.email) + '</td>' +
          '<td>' + escapeHtml(member.phone) + '</td>' +
          '<td><span class="plan-badge ' + (member.plan?.toLowerCase() || 'basic') + '">' + (member.plan || 'Basic') + '</span></td>' +
          '<td>' + (member.billing || 'Monthly') + '</td>' +
          '<td>' + escapeHtml(member.goal || "Not specified") + '</td>' +
          '<td>' + dateStr + '</td>' +
          '<td><button class="btn-view" onclick="adminViewMember(\'' + member.id + '\')">View</button> ' +
          '<button class="btn-danger" onclick="adminDeleteMember(\'' + member.id + '\')">Delete</button></td>' +
          '</tr>';
      }).join("");
    } catch (e) {
      console.warn('Admin: Error rendering members', e);
      membersTableBody.innerHTML = '<tr><td colspan="9" class="empty-state">Error loading members</td></tr>';
    }
  }

  // Simple escape for HTML
  function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // Render trainers
  async function renderTrainers(filter) {
    try {
      const response = await fetch(API_BASE + '/trainers');
      trainersData = await response.json();
      
      var filtered = trainersData;
      if (filter) {
        var lowerFilter = filter.toLowerCase();
        filtered = trainersData.filter(function (t) {
          return (t.name && t.name.toLowerCase().includes(lowerFilter)) ||
                 (t.role && t.role.toLowerCase().includes(lowerFilter));
        });
      }

      if (filtered.length === 0) {
        trainersGrid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 40px;">No trainers found</div>';
        return;
      }

      trainersGrid.innerHTML = filtered.map(function (trainer) {
        var statusClass = trainer.active ? 'active-trainer' : 'inactive-trainer';
        var statusBadge = trainer.active
          ? '<span class="status-badge active">Active</span>'
          : '<span class="status-badge inactive">Inactive</span>';
        
        var toggleBtn = trainer.active
          ? `<button class="btn-danger" onclick="adminToggleTrainer(${trainer.id})" style="padding: 6px 12px; font-size: 0.68rem;">Deactivate</button>`
          : `<button class="btn-view" onclick="adminToggleTrainer(${trainer.id})" style="padding: 6px 12px; font-size: 0.68rem;">Activate</button>`;
        
        return '<div class="trainer-admin-card">' +
          '<img src="' + (trainer.img || 'assets/images/photos/trainer-default.jpg') + '" alt="' + trainer.name + '" class="trainer-admin-avatar" onerror="this.src=\'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23f26a21%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%23fff%22 font-size=%2240%22 font-weight=%22bold%22>' + (trainer.name?.charAt(0) || '?') + '</text></svg>\'">' +
          '<div class="trainer-admin-info">' +
          '<h4>' + trainer.name + '</h4>' +
          '<p>' + (trainer.email || '') + '</p>' +
          '<span class="trainer-admin-role">' + (trainer.role || '') + '</span>' +
          ' ' + statusBadge +
          '</div>' +
          '<div class="trainer-admin-actions">' +
          toggleBtn +
          '<button class="btn-view" onclick="adminViewTrainer(' + trainer.id + ')" style="padding: 6px 12px;">View Profile</button>' +
          '</div>' +
          '</div>';
    }).join("");
    } catch (e) {
      console.warn('Admin: Error rendering trainers', e);
    }
  }

  // Render payments
  async function renderPayments(filter) {
    try {
      const response = await fetch(API_BASE + '/payments');
      paymentsData = await response.json();
      
      const tableBody = document.getElementById("payments-table-body");
      if (!tableBody) return;
      
      var filtered = paymentsData;
      if (filter) {
        var lowerFilter = filter.toLowerCase();
        filtered = paymentsData.filter(function (p) {
          return (p.memberName && p.memberName.toLowerCase().includes(lowerFilter)) ||
                 (p.memberEmail && p.memberEmail.toLowerCase().includes(lowerFilter)) ||
                 (p.plan && p.plan.toLowerCase().includes(lowerFilter));
        });
      }

      if (filtered.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9" class="empty-state">No payments found</td></tr>';
        return;
      }

      tableBody.innerHTML = filtered.map(function (payment) {
        var date = payment.paidAt ? new Date(payment.paidAt) : new Date();
        var dateStr = date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        });
        var statusBadge = payment.status === 'completed'
          ? '<span class="status-badge active">Completed</span>'
          : '<span class="status-badge inactive">Pending</span>';
        
        return '<tr>' +
          '<td style="font-family: monospace; font-size: 0.72rem;">' + payment.id + '</td>' +
          '<td><strong>' + escapeHtml(payment.memberName) + '</strong></td>' +
          '<td>' + escapeHtml(payment.memberEmail) + '</td>' +
          '<td>' + escapeHtml(payment.plan) + '</td>' +
          '<td>' + escapeHtml(payment.billing) + '</td>' +
          '<td style="font-weight: bold; color: #16a34a;">$' + parseFloat(payment.amount).toFixed(2) + '</td>' +
          '<td>' + escapeHtml(payment.paymentMethod || 'Card') + '</td>' +
          '<td>' + statusBadge + '</td>' +
          '<td>' + dateStr + '</td>' +
          '</tr>';
      }).join("");
      
      // Update total revenue
      const totalEl = document.getElementById("total-revenue-display");
      if (totalEl) {
        const total = paymentsData.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
        totalEl.textContent = "$" + total.toFixed(2);
      }
    } catch (e) {
      console.warn('Admin: Error rendering payments', e);
    }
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
    exportBtn.addEventListener("click", async function () {
      try {
        const data = await MemberData.exportMembers();
        const blob = new Blob([data], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "fitlife_members_export_" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (e) {
        alert("Error exporting members: " + e.message);
      }
    });
  }

  // Clear all members
  if (clearBtn) {
    clearBtn.addEventListener("click", async function () {
      if (confirm("Are you sure you want to delete all member data? This cannot be undone.")) {
        try {
          const cleared = await MemberData.clearAll();
          if (!cleared) {
            throw new Error("the server could not clear member records");
          }
          await renderMembers("");
          await updateStats();
          alert("All member data has been cleared.");
        } catch (e) {
          alert("Error clearing data: " + e.message);
        }
      }
    });
  }

  // Add trainer
  if (addTrainerBtn) {
    addTrainerBtn.addEventListener("click", async function () {
      var name = prompt("Trainer Name:");
      if (!name) return;
      var role = prompt("Trainer Role:");
      if (!role) return;
      var email = prompt("Email Address:");
      if (!email) return;
      
      try {
        const response = await fetch(API_BASE + '/trainers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            role: role,
            email: email,
            active: true
          })
        });
        
        if (response.ok) {
          await renderTrainers(trainerSearch ? trainerSearch.value : "");
          await updateStats();
          alert("Trainer added successfully!");
        } else {
          alert("Error adding trainer");
        }
      } catch (e) {
        alert("Error adding trainer: " + e.message);
      }
    });
  }

  // Settings - Save gym info
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener("click", async function () {
      var settings = {
        gymName: document.getElementById("setting-gym-name").value,
        phone: document.getElementById("setting-phone").value,
        email: document.getElementById("setting-email").value,
        location: document.getElementById("setting-location").value
      };
      
      try {
        const response = await fetch(API_BASE + '/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(settings)
        });
        
        if (response.ok) {
          alert("Settings saved successfully!");
        } else {
          // Fallback to localStorage
          localStorage.setItem("fitlife_settings", JSON.stringify(settings));
          alert("Settings saved locally!");
        }
      } catch (e) {
        localStorage.setItem("fitlife_settings", JSON.stringify(settings));
        alert("Settings saved locally (API unavailable): " + e.message);
      }
    });
  }

  // Pricing - Save pricing
  if (savePricingBtn) {
    savePricingBtn.addEventListener("click", async function () {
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
        const response = await fetch(API_BASE + '/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pricing: pricing })
        });
        
        if (response.ok) {
          alert("Pricing updated successfully!");
        } else {
          // Fallback to localStorage
          localStorage.setItem("fitlife_pricing", JSON.stringify(pricing));
          alert("Pricing saved locally!");
        }
      } catch (e) {
        localStorage.setItem("fitlife_pricing", JSON.stringify(pricing));
        alert("Pricing saved locally (API unavailable): " + e.message);
      }
    });
  }

  // Load saved settings
  async function loadSettings() {
    try {
      const response = await fetch(API_BASE + '/settings');
      if (response.ok) {
        const settings = await response.json();
        if (settings.gymName) document.getElementById("setting-gym-name").value = settings.gymName;
        if (settings.phone) document.getElementById("setting-phone").value = settings.phone;
        if (settings.email) document.getElementById("setting-email").value = settings.email;
        if (settings.location) document.getElementById("setting-location").value = settings.location;
        
        // Load pricing if available
        if (settings.pricing) {
          Object.keys(settings.pricing).forEach(function (plan) {
            var card = document.querySelector('.pricing-edit-card[data-plan="' + plan + '"]');
            if (card) {
              var priceInput = card.querySelector(".plan-price-input");
              var featuresInput = card.querySelector(".plan-features-input");
              if (priceInput) priceInput.value = settings.pricing[plan].price;
              if (featuresInput) featuresInput.value = settings.pricing[plan].features;
            }
          });
        }
      }
    } catch (e) {
      console.warn('Admin: Error loading settings from API', e);
    }
  }

  // Global functions for onclick handlers
  window.adminViewMember = async function (id) {
    try {
      const members = await MemberData.getMembers();
      const member = members.find(function (m) { return m.id === id; });
      if (member) {
        alert(
          "Member Details:\n\n" +
          "Name: " + member.fullname + "\n" +
          "Email: " + member.email + "\n" +
          "Phone: " + member.phone + "\n" +
          "Plan: " + member.plan + "\n" +
          "Billing: " + (member.billing || 'Monthly') + "\n" +
          "Goal: " + (member.goal || "Not specified") + "\n" +
          "Status: " + (member.active ? "Active" : "Inactive") + "\n" +
          "Registered: " + (member.registeredAt ? new Date(member.registeredAt).toLocaleString() : "N/A")
        );
      }
    } catch (e) {
      console.warn('Admin: Error viewing member', e);
    }
  };

  window.adminDeleteMember = async function (id) {
    if (confirm("Delete this member record?")) {
      try {
        await MemberData.deleteMember(id);
        const searchVal = memberSearch ? memberSearch.value : "";
        await renderMembers(searchVal);
        await updateStats();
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
        "Phone: " + (trainer.phone || "Not provided") + "\n" +
        "Status: " + (trainer.active ? "Active" : "Inactive")
      );
    }
  };

  window.adminToggleTrainer = async function (id) {
    try {
      const trainer = trainersData.find(t => t.id === id);
      if (!trainer) return;
      
      const newStatus = !trainer.active;
      const response = await fetch(API_BASE + '/trainers/' + id, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: newStatus })
      });
      
      if (response.ok) {
        await renderTrainers(trainerSearch ? trainerSearch.value : "");
        await updateStats();
      } else {
        alert("Error toggling trainer status");
      }
    } catch (e) {
      alert("Error toggling trainer status: " + e.message);
    }
  };

  window.adminToggleMemberStatus = async function (id) {
    try {
      const members = await MemberData.getMembers();
      const member = members.find(m => m.id === id);
      if (!member) return;
      
      const newStatus = !member.active;
      await MemberData.updateMember(id, { active: newStatus });
      const searchVal = memberSearch ? memberSearch.value : "";
      await renderMembers(searchVal);
      await updateStats();
    } catch (e) {
      alert("Error toggling member status: " + e.message);
    }
  };

  // Initialize
  async function init() {
    addPaymentsTab();
    await updateStats();
    await renderMembers("");
    await renderTrainers("");
    await loadSettings();
  }

  init();

})();
