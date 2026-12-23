(function () {
  var WAITLIST_KEY = "deskgate_waitlist";

  function $(id) {
    return document.getElementById(id);
  }

  function readWaitlist() {
    try {
      var raw = localStorage.getItem(WAITLIST_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function writeWaitlist(entries) {
    localStorage.setItem(WAITLIST_KEY, JSON.stringify(entries));
  }

  function renderWaitlist() {
    var list = $("savedList");
    var entries = readWaitlist();
    if (!entries.length) {
      list.innerHTML = '<div class="saved-item">No local waitlist entries yet.</div>';
      return;
    }
    list.innerHTML = entries
      .map(function (entry) {
        return (
          '<div class="saved-item"><strong>' +
          escapeHtml(entry.name) +
          "</strong> · " +
          escapeHtml(entry.email) +
          "<br />" +
          escapeHtml(entry.workflow) +
          " · " +
          escapeHtml(entry.teamSize) +
          "</div>"
        );
      })
      .join("");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  $("menuToggle").addEventListener("click", function () {
    var nav = $("siteNav");
    var open = nav.classList.toggle("open");
    $("menuToggle").setAttribute("aria-expanded", open ? "true" : "false");
  });

  $("heroApprove").addEventListener("click", function () {
    $("heroStatus").textContent = "Approved · agent resumed";
    $("heroStatus").style.color = "#059669";
    $("heroStatus").style.background = "#ECFDF5";
    $("heroStatus").style.borderColor = "#A7F3D0";
    $("heroNote").textContent = "A reviewer approved the $1,420.00 payout. The agent can click Pay vendor.";
    $("heroTarget").style.borderColor = "#059669";
    $("heroTarget").style.background = "#ECFDF5";
  });

  $("heroReject").addEventListener("click", function () {
    $("heroStatus").textContent = "Rejected · quarantined";
    $("heroStatus").style.color = "#DC2626";
    $("heroStatus").style.background = "#FEF2F2";
    $("heroStatus").style.borderColor = "#FECACA";
    $("heroNote").textContent = "The payout was rejected. The agent is held and the click will not run.";
    $("heroTarget").style.borderColor = "#DC2626";
    $("heroTarget").style.background = "#FEF2F2";
  });

  document.querySelectorAll(".faq-item button").forEach(function (button) {
    button.addEventListener("click", function () {
      var item = button.parentElement;
      var open = item.classList.toggle("open");
      button.setAttribute("aria-expanded", open ? "true" : "false");
      button.querySelector("span").textContent = open ? "–" : "+";
    });
  });

  $("waitlistForm").addEventListener("submit", function (event) {
    event.preventDefault();
    var name = $("wlName").value.trim();
    var email = $("wlEmail").value.trim();
    var workflow = $("wlWorkflow").value;
    var teamSize = $("wlSize").value;
    var error = $("waitlistError");
    error.textContent = "";

    if (!name || !email || !workflow || !teamSize) {
      error.textContent = "Please complete every field.";
      return;
    }
    if (!validEmail(email)) {
      error.textContent = "Enter a valid work email address.";
      return;
    }

    var entries = readWaitlist();
    entries.push({
      name: name,
      email: email,
      workflow: workflow,
      teamSize: teamSize,
      createdAt: new Date().toISOString()
    });
    writeWaitlist(entries);
    $("waitlistForm").reset();
    $("waitlistConfirm").style.display = "block";
    renderWaitlist();
  });

  $("exportWaitlist").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(readWaitlist(), null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "deskgate-waitlist.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  $("clearWaitlist").addEventListener("click", function () {
    localStorage.removeItem(WAITLIST_KEY);
    renderWaitlist();
  });

  function openModal(id) {
    $(id).classList.add("open");
  }
  function closeModals() {
    document.querySelectorAll(".modal").forEach(function (modal) {
      modal.classList.remove("open");
    });
  }

  document.querySelectorAll("[data-modal]").forEach(function (button) {
    button.addEventListener("click", function () {
      openModal(button.getAttribute("data-modal") + "Modal");
    });
  });
  document.querySelectorAll("[data-close]").forEach(function (button) {
    button.addEventListener("click", closeModals);
  });
  document.querySelectorAll(".modal").forEach(function (modal) {
    modal.addEventListener("click", function (event) {
      if (event.target === modal) closeModals();
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeModals();
  });

  renderWaitlist();
})();
