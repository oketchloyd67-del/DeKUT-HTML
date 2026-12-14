(function () {
  "use strict";
  var toggle = document.getElementById("chat-toggle");
  var panel = document.getElementById("chat-panel");
  var closeBtn = document.getElementById("chat-close");
  var log = document.getElementById("chat-log");
  var form = document.getElementById("chat-form");
  var input = document.getElementById("chat-input");
  var quick = document.getElementById("chat-quick");
  if (!toggle || !panel || !closeBtn || !log || !form || !input) {
    return;
  }
  var greeted = false;
  var welcome =
    "Hi, welcome to FitLife Gym. I can help with membership plans, class times, trainers, opening hours, and joining. What would you like to know?";
  var responses = [
    {
      pattern: /(human|person|agent|staff|reception|someone)/,
      text:
        "A team member can help on +254 712 345 678 or hello@fitlifegym.co.ke. WhatsApp is usually fastest during the day.",
      links: [
        {
          label: "WhatsApp us",
          href: "https://wa.me/254712345678",
          external: true
        },
        { label: "Email", href: "mailto:hello@fitlifegym.co.ke" }
      ]
    },
    {
      pattern: /(plan|price|pricing|cost|membership|fee|pay|cheap|expensive)/,
      text:
        "We have three plans: Basic at Ksh 100 per month, Pro at Ksh 500, and Elite at Ksh 900. Yearly billing saves 20%, and Pro is the most popular if you want unlimited classes.",
      links: [
        { label: "Compare plans", href: "membership.html" },
        { label: "Join now", href: "join.html" }
      ]
    },
    {
      pattern: /(class|schedule|timetable|yoga|spin|boxing|crossfit|session|book)/,
      text:
        "Classes run from 7:00 AM to 6:30 PM, Monday to Saturday. We offer yoga, spin, boxing, and CrossFit, all led by certified coaches. The full timetable is on the classes page.",
      links: [
        { label: "View timetable", href: "classes.html" },
        { label: "Book a session", href: "join.html" }
      ]
    },
    {
      pattern: /(hour|open|close|closed|opening|time)/,
      text:
        "We are open Monday to Friday from 5:00 AM to 10:00 PM, Saturday from 6:00 AM to 8:00 PM, and Sunday from 8:00 AM to 6:00 PM. Coaches are on the floor during staffed hours."
    },
    {
      pattern: /(trainer|coach|sarah|brian|amina|david)/,
      text:
        "Sarah leads yoga and mobility, Brian handles CrossFit and strength, Amina runs boxing and HIIT, and David coaches spin and endurance. You can read their profiles and book an assessment on the trainers page.",
      links: [{ label: "Meet the trainers", href: "trainers.html" }]
    },
    {
      pattern: /(join|sign up|signup|register|registration|trial|assessment|enrol|enroll)/,
      text:
        "You can register online in about two minutes. Pick a plan, tell us your goal, and the team will follow up within one business day. Your first week includes a free fitness assessment.",
      links: [{ label: "Join FitLife", href: "join.html" }]
    },
    {
      pattern: /(where|location|address|direction|parking|nairobi|located)/,
      text:
        "We are in Nairobi, Kenya, with parking on site. Call +254 712 345 678 if you need directions to the entrance.",
      links: [{ label: "Call us", href: "tel:+254712345678" }]
    },
    {
      pattern: /(contact|phone|call|email|whatsapp|number|reach)/,
      text:
        "Call or WhatsApp +254 712 345 678, or email hello@fitlifegym.co.ke. The front desk is staffed from 6:00 AM to 8:00 PM on weekdays.",
      links: [
        { label: "Call", href: "tel:+254712345678" },
        { label: "Email", href: "mailto:hello@fitlifegym.co.ke" }
      ]
    },
    {
      pattern: /(cancel|freeze|pause|quit|leave|refund)/,
      text:
        "Memberships can be cancelled at any time with no penalty. Email hello@fitlifegym.co.ke and the team will confirm your end date and any final billing."
    },
    {
      pattern: /(thank|thanks|asante|appreciate)/,
      text: "You are welcome. If anything else comes up, just ask."
    },
    {
      pattern: /(hi|hello|hey|habari|jambo|morning|afternoon|evening)/,
      text:
        "Hello. Ask me about membership plans, class times, trainers, opening hours, or how to join."
    }
  ];
  var fallback =
    "I did not catch that one. Try asking about plans, classes, opening hours, trainers, or joining. You can also call +254 712 345 678.";
  var scrollLog = function () {
    log.scrollTop = log.scrollHeight;
  };
  var addMessage = function (text, sender, links) {
    var message = document.createElement("div");
    message.className = "chat-msg " + sender;
    var paragraph = document.createElement("span");
    paragraph.textContent = text;
    message.appendChild(paragraph);
    if (links && links.length) {
      var linkWrap = document.createElement("span");
      linkWrap.className = "chat-msg-links";
      links.forEach(function (link) {
        var anchor = document.createElement("a");
        anchor.href = link.href;
        anchor.textContent = link.label;
        if (link.external) {
          anchor.target = "_blank";
          anchor.rel = "noopener";
        }
        linkWrap.appendChild(anchor);
      });
      message.appendChild(linkWrap);
    }
    log.appendChild(message);
    scrollLog();
    return message;
  };
  var addTyping = function () {
    var typing = document.createElement("div");
    typing.className = "chat-msg bot";
    typing.innerHTML =
      '<span class="chat-typing" aria-label="Front desk is typing"><span></span><span></span><span></span></span>';
    log.appendChild(typing);
    scrollLog();
    return typing;
  };
  var findResponse = function (text) {
    var normalized = text.toLowerCase();
    for (var i = 0; i < responses.length; i += 1) {
      if (responses[i].pattern.test(normalized)) {
        return responses[i];
      }
    }
    return { text: fallback, links: [] };
  };
  var reply = function (text) {
    var typing = addTyping();
    var result = findResponse(text);
    window.setTimeout(function () {
      if (typing.parentNode) {
        typing.parentNode.removeChild(typing);
      }
      addMessage(result.text, "bot", result.links);
    }, 550);
  };
  var send = function (text) {
    var trimmed = text.trim();
    if (!trimmed) {
      return;
    }
    addMessage(trimmed, "user");
    reply(trimmed);
  };
  var openChat = function () {
    panel.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close chat assistant");
    window.setTimeout(function () {
      input.focus();
    }, 60);
    if (!greeted) {
      greeted = true;
      window.setTimeout(function () {
        addMessage(welcome, "bot");
      }, 250);
    }
  };
  var closeChat = function () {
    panel.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open chat assistant");
    toggle.focus();
  };
  toggle.addEventListener("click", function () {
    if (panel.hidden) {
      openChat();
    } else {
      closeChat();
    }
  });
  closeBtn.addEventListener("click", closeChat);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !panel.hidden) {
      closeChat();
    }
  });
  if (quick) {
    quick.addEventListener("click", function (event) {
      var button = event.target.closest("[data-chat-prompt]");
      if (button) {
        send(button.getAttribute("data-chat-prompt"));
      }
    });
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var text = input.value;
    if (!text.trim()) {
      return;
    }
    input.value = "";
    send(text);
    input.focus();
  });
})();
