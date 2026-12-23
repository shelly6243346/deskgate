(function () {
  var store = window.DeskGateStore;
  var state = store.load();
  var simTimer = null;
  var editingId = null;

  function $(id) { return document.getElementById(id); }
  function persist() { store.save(state); }
  function toast(message) {
    var el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    setTimeout(function () { el.classList.remove("show"); }, 2200);
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function pendingCount() {
    return state.queue.filter(function (item) { return item.status === "pending"; }).length;
  }
  function selectedAction() {
    return state.queue.find(function (item) { return item.id === state.selectedActionId; }) || state.queue[0];
  }
  function selectedRunbook() {
    return state.runbooks.find(function (item) { return item.id === state.selectedRunbookId; }) || state.runbooks[0];
  }
  function download(filename, content, type) {
    var blob = new Blob([content], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  function formatTime(iso) {
    try { return new Date(iso).toLocaleString(); } catch (err) { return iso; }
  }

  function setView(name) {
    document.querySelectorAll(".view").forEach(function (view) {
      view.classList.toggle("active", view.id === "view-" + name);
    });
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-view") === name);
    });
    location.hash = name;
  }

  function renderBadge() {
    $("pendingBadge").textContent = String(pendingCount());
    $("killPill").classList.toggle("on", !!state.policies.killSwitch);
  }

  function renderQueue() {
    var list = $("queueList");
    if (!state.queue.length) {
      list.innerHTML = '<div class="empty">No actions in the queue.</div>';
      $("inspector").innerHTML = '<div class="empty">Select an action to inspect it.</div>';
      return;
    }
    list.innerHTML = state.queue.map(function (item) {
      return (
        '<button class="queue-item' + (item.id === state.selectedActionId ? " active" : "") + '" data-id="' + item.id + '" type="button">' +
          "<strong>" + escapeHtml(item.title) + "</strong>" +
          '<div class="muted">' + escapeHtml(item.app) + " · " + escapeHtml(item.agent) + "</div>" +
          '<div class="meta-row">' +
            '<span class="chip ' + item.risk + '">' + escapeHtml(item.risk) + " risk</span>" +
            '<span class="chip pending">' + escapeHtml(item.status) + "</span>" +
          "</div>" +
        "</button>"
      );
    }).join("");
    list.querySelectorAll(".queue-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.selectedActionId = btn.getAttribute("data-id");
        persist();
        renderQueue();
      });
    });
    renderInspector();
  }

  function objectRows(obj) {
    return Object.keys(obj).map(function (key) {
      return '<div class="diff-row"><strong>' + escapeHtml(key) + ":</strong> " + escapeHtml(obj[key]) + "</div>";
    }).join("");
  }

  function renderInspector() {
    var item = selectedAction();
    var box = $("inspector");
    if (!item) {
      box.innerHTML = '<div class="empty">Select an action to inspect it.</div>';
      return;
    }
    var pending = item.status === "pending";
    box.innerHTML =
      "<h2>" + escapeHtml(item.title) + "</h2>" +
      '<p class="muted">' + escapeHtml(item.summary) + "</p>" +
      '<div class="inspector-grid">' +
        '<div class="screen">' +
          '<div class="screen-bar"><span>' + escapeHtml(item.screenTitle) + "</span><span>" + escapeHtml(item.agent) + "</span></div>" +
          '<div class="screen-body">' +
            item.screenRows.map(function (row) {
              return '<div class="fake-row"><span>' + escapeHtml(row[0]) + "</span><strong>" + escapeHtml(row[1]) + "</strong></div>";
            }).join("") +
            '<div class="target-box"><strong>Highlighted click target: ' + escapeHtml(item.clickTarget) + "</strong>The agent is paused on this control.</div>" +
          "</div>" +
        "</div>" +
        "<div>" +
          "<h3>Before / after diff</h3>" +
          '<div class="diff"><div class="diff-row"><strong>Before</strong></div>' + objectRows(item.before) +
          '<div class="diff-row"><strong>After</strong></div>' + objectRows(item.after) + "</div>" +
          "<h3>Policy checks</h3>" +
          '<div class="policy-list">' + item.policies.map(function (policy) {
            return '<div class="policy-row">' + escapeHtml(policy) + "</div>";
          }).join("") + "</div>" +
          '<p><span class="chip ' + item.risk + '">' + escapeHtml(item.risk) + " risk</span> · Domain " + escapeHtml(item.domain) + "</p>" +
        "</div>" +
      "</div>" +
      '<div class="inspector-actions">' +
        '<button class="btn btn-approve" id="approveBtn" type="button"' + (pending && !state.policies.killSwitch ? "" : " disabled") + ">Approve & Resume</button>" +
        '<button class="btn btn-gate" id="editBtn" type="button"' + (pending ? "" : " disabled") + ">Edit Action</button>" +
        '<button class="btn btn-kill" id="rejectBtn" type="button"' + (pending ? "" : " disabled") + ">Reject & Quarantine</button>" +
      "</div>";

    if ($("approveBtn")) $("approveBtn").addEventListener("click", function () { decide(item.id, "approved"); });
    if ($("editBtn")) $("editBtn").addEventListener("click", function () { openEdit(item); });
    if ($("rejectBtn")) $("rejectBtn").addEventListener("click", function () { decide(item.id, "rejected"); });
  }

  function decide(id, status) {
    var item = state.queue.find(function (entry) { return entry.id === id; });
    if (!item || item.status !== "pending") return;
    if (status === "approved" && state.policies.killSwitch) {
      toast("Kill switch is on. Resume is blocked.");
      return;
    }
    item.status = status;
    store.appendAudit(state, {
      actor: "Alex Rivera",
      type: "human",
      action: (status === "approved" ? "Approved & resumed: " : "Rejected & quarantined: ") + item.title,
      result: status,
      detail: item.summary
    });
    persist();
    renderAll();
    toast(status === "approved" ? "Action approved. Agent resumed." : "Action quarantined.");
    if (state.activeRun && state.activeRun.waitingActionId === id) {
      continueAfterDecision(status === "approved");
    }
  }

  function openEdit(item) {
    editingId = item.id;
    $("editSummary").value = item.summary;
    $("editTarget").value = item.clickTarget;
    $("editModal").classList.add("open");
  }

  function renderRunbooks() {
    $("runbookGrid").innerHTML = state.runbooks.map(function (rb) {
      return (
        '<article class="panel runbook-card">' +
          "<h3>" + escapeHtml(rb.name) + "</h3>" +
          '<p class="muted">' + escapeHtml(rb.description) + "</p>" +
          '<div class="meta-row"><span class="chip">' + escapeHtml(rb.owner) + '</span><span class="chip">' + escapeHtml(rb.agent) + "</span></div>" +
          '<ol class="step-list">' + rb.steps.map(function (step) {
            return "<li>" + escapeHtml(step.label) + "</li>";
          }).join("") + "</ol>" +
          '<div class="inspector-actions">' +
            '<button class="btn btn-primary" data-run="' + rb.id + '" type="button">Run Live Simulation</button>' +
          "</div>" +
        "</article>"
      );
    }).join("");
    $("runbookGrid").querySelectorAll("[data-run]").forEach(function (btn) {
      btn.addEventListener("click", function () { startSimulation(btn.getAttribute("data-run")); });
    });
  }

  function renderSim() {
    var panel = $("simPanel");
    var run = state.activeRun;
    if (!run) {
      panel.classList.remove("open");
      panel.innerHTML = "";
      return;
    }
    var rb = state.runbooks.find(function (item) { return item.id === run.runbookId; });
    panel.classList.add("open");
    panel.innerHTML =
      "<h2>Live simulation · " + escapeHtml(rb ? rb.name : "Runbook") + "</h2>" +
      '<p class="muted">Status: ' + escapeHtml(run.status) + "</p>" +
      '<div class="sim-steps">' + run.steps.map(function (step, index) {
        var cls = "sim-step";
        if (index < run.index) cls += " done";
        else if (index === run.index && run.status === "running") cls += " running";
        else if (index === run.index && run.status === "awaiting_approval") cls += " gate";
        else if (run.status === "halted" || run.status === "rejected") cls += index === run.index ? " halted" : "";
        return '<div class="' + cls + '"><strong>Step ' + (index + 1) + ".</strong> " + escapeHtml(step.label) + "</div>";
      }).join("") + "</div>" +
      (run.status === "awaiting_approval"
        ? '<div class="inspector-actions"><button class="btn btn-approve" id="simApprove" type="button">Approve & Resume</button><button class="btn btn-kill" id="simReject" type="button">Reject & Quarantine</button></div>'
        : "");
    if ($("simApprove")) $("simApprove").addEventListener("click", function () {
      var queued = run.waitingActionId && state.queue.find(function (item) { return item.id === run.waitingActionId; });
      if (queued && queued.status === "pending") decide(run.waitingActionId, "approved");
      else continueAfterDecision(true);
    });
    if ($("simReject")) $("simReject").addEventListener("click", function () {
      var queued = run.waitingActionId && state.queue.find(function (item) { return item.id === run.waitingActionId; });
      if (queued && queued.status === "pending") decide(run.waitingActionId, "rejected");
      else continueAfterDecision(false);
    });
  }

  function startSimulation(runbookId) {
    if (state.policies.killSwitch) {
      toast("Kill switch is on. Simulations are halted.");
      return;
    }
    var rb = state.runbooks.find(function (item) { return item.id === runbookId; });
    if (!rb) return;
    stopTimer();
    state.selectedRunbookId = runbookId;
    state.activeRun = {
      runbookId: runbookId,
      index: 0,
      status: "running",
      waitingActionId: null,
      steps: rb.steps
    };
    store.appendAudit(state, {
      actor: rb.agent,
      type: "agent_step",
      action: "Started live simulation: " + rb.name,
      result: "running",
      detail: rb.description
    });
    persist();
    setView("runbooks");
    renderAll();
    advanceSimulation();
  }

  function stopTimer() {
    if (simTimer) {
      clearTimeout(simTimer);
      simTimer = null;
    }
  }

  function advanceSimulation() {
    var run = state.activeRun;
    if (!run || run.status !== "running") return;
    if (state.policies.killSwitch) {
      haltActiveRun("Kill switch engaged");
      return;
    }
    var step = run.steps[run.index];
    if (!step) {
      run.status = "completed";
      store.appendAudit(state, {
        actor: "DeskGate",
        type: "system",
        action: "Simulation completed",
        result: "ok",
        detail: run.runbookId
      });
      persist();
      renderAll();
      return;
    }
    store.appendAudit(state, {
      actor: "Computer-use agent",
      type: "agent_step",
      action: step.label,
      result: step.kind === "gate" ? "gated" : "ok",
      detail: "Domain " + (step.domain || "n/a")
    });
    if (step.kind === "gate") {
      run.status = "awaiting_approval";
      run.waitingActionId = step.actionId || null;
      persist();
      renderAll();
      toast("Agent paused at the approval gate.");
      return;
    }
    persist();
    renderSim();
    simTimer = setTimeout(function () {
      run.index += 1;
      persist();
      advanceSimulation();
    }, 900);
  }

  function continueAfterDecision(approved) {
    var run = state.activeRun;
    if (!run) return;
    if (!approved) {
      run.status = "rejected";
      persist();
      renderAll();
      return;
    }
    run.status = "running";
    run.waitingActionId = null;
    run.index += 1;
    persist();
    renderAll();
    advanceSimulation();
  }

  function haltActiveRun(reason) {
    stopTimer();
    if (state.activeRun && (state.activeRun.status === "running" || state.activeRun.status === "awaiting_approval")) {
      state.activeRun.status = "halted";
      store.appendAudit(state, {
        actor: "DeskGate",
        type: "system",
        action: "Active run halted",
        result: "halted",
        detail: reason
      });
    }
  }

  function renderPolicies() {
    $("spendCap").value = state.policies.spendCap;
    $("approveEmails").checked = !!state.policies.approveEmails;
    $("approveDeletes").checked = !!state.policies.approveDeletes;
    $("approveExports").checked = !!state.policies.approveExports;
    $("allowedTags").innerHTML = state.policies.allowedDomains.map(function (domain) {
      return '<span class="tag">' + escapeHtml(domain) + ' <button type="button" data-remove-allowed="' + escapeHtml(domain) + '">×</button></span>';
    }).join("");
    $("blockedTags").innerHTML = state.policies.blockedDomains.map(function (domain) {
      return '<span class="tag blocked">' + escapeHtml(domain) + ' <button type="button" data-remove-blocked="' + escapeHtml(domain) + '">×</button></span>';
    }).join("");
    $("killSwitchBtn").textContent = state.policies.killSwitch ? "Release Kill Switch" : "Engage Kill Switch";
    $("allowedTags").querySelectorAll("[data-remove-allowed]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.policies.allowedDomains = state.policies.allowedDomains.filter(function (d) { return d !== btn.getAttribute("data-remove-allowed"); });
        persist();
        renderPolicies();
      });
    });
    $("blockedTags").querySelectorAll("[data-remove-blocked]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.policies.blockedDomains = state.policies.blockedDomains.filter(function (d) { return d !== btn.getAttribute("data-remove-blocked"); });
        persist();
        renderPolicies();
      });
    });
  }

  function filteredAudit() {
    var q = $("auditSearch").value.trim().toLowerCase();
    var type = $("auditFilter").value;
    return state.audit.filter(function (entry) {
      var matchesType = type === "all" || entry.type === type;
      var hay = [entry.actor, entry.action, entry.result, entry.detail, entry.type].join(" ").toLowerCase();
      return matchesType && (!q || hay.indexOf(q) !== -1);
    });
  }

  function renderAudit() {
    var rows = filteredAudit();
    $("auditBody").innerHTML = rows.map(function (entry) {
      return "<tr>" +
        "<td>" + escapeHtml(formatTime(entry.time)) + "</td>" +
        "<td>" + escapeHtml(entry.actor) + "</td>" +
        "<td>" + escapeHtml(entry.type) + "</td>" +
        "<td>" + escapeHtml(entry.action) + "</td>" +
        "<td>" + escapeHtml(entry.result) + "</td>" +
        "<td>" + escapeHtml(entry.detail) + "</td>" +
      "</tr>";
    }).join("") || '<tr><td colspan="6">No matching audit events.</td></tr>';
  }

  function yamlFor(rb) {
    var p = state.policies;
    return [
      "apiVersion: deskgate.noca/v1",
      "kind: ComputerUsePolicyBundle",
      "metadata:",
      "  name: " + rb.id,
      "  compatibleWith: [nvidia-noca, openai-skydive, claude-computer-use]",
      "spec:",
      "  runbook: " + JSON.stringify(rb.name),
      "  agent: " + JSON.stringify(rb.agent),
      "  spendCapUsd: " + Number(p.spendCap),
      "  requireApproval:",
      "    externalEmails: " + !!p.approveEmails,
      "    deletes: " + !!p.approveDeletes,
      "    exports: " + !!p.approveExports,
      "  domains:",
      "    allow: [" + p.allowedDomains.join(", ") + "]",
      "    block: [" + p.blockedDomains.join(", ") + "]",
      "  killSwitch: " + !!p.killSwitch,
      "  steps:"
    ].concat(rb.steps.map(function (step, i) {
      return "    - id: " + step.id + "\n      order: " + (i + 1) + "\n      action: " + JSON.stringify(step.label) + "\n      gate: " + (step.kind === "gate");
    })).join("\n");
  }

  function skillFor(rb) {
    var p = state.policies;
    return [
      "# " + rb.name,
      "",
      rb.description,
      "",
      "## Agent",
      rb.agent,
      "",
      "## Guardrails",
      "- Autonomous spend cap: $" + p.spendCap,
      "- Approve external emails: " + (p.approveEmails ? "yes" : "no"),
      "- Approve deletes: " + (p.approveDeletes ? "yes" : "no"),
      "- Approve exports: " + (p.approveExports ? "yes" : "no"),
      "- Allowed domains: " + p.allowedDomains.join(", "),
      "- Blocked domains: " + p.blockedDomains.join(", "),
      "- Kill switch: " + (p.killSwitch ? "engaged" : "released"),
      "",
      "## Steps"
    ].concat(rb.steps.map(function (step, i) {
      return (i + 1) + ". " + step.label + (step.kind === "gate" ? " **(approval gate)**" : "");
    })).join("\n");
  }

  function currentExportText() {
    var rb = selectedRunbook();
    return $("exportFormat").value === "skill" ? skillFor(rb) : yamlFor(rb);
  }

  function renderExport() {
    $("exportRunbook").innerHTML = state.runbooks.map(function (rb) {
      return '<option value="' + rb.id + '"' + (rb.id === state.selectedRunbookId ? " selected" : "") + ">" + escapeHtml(rb.name) + "</option>";
    }).join("");
    $("exportPreview").textContent = currentExportText();
  }

  function renderAll() {
    renderBadge();
    renderQueue();
    renderRunbooks();
    renderSim();
    renderPolicies();
    renderAudit();
    renderExport();
  }

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () { setView(btn.getAttribute("data-view")); });
  });

  $("resetSample").addEventListener("click", function () {
    stopTimer();
    state = store.reset();
    renderAll();
    toast("Sample data restored.");
  });

  $("savePolicies").addEventListener("click", function () {
    state.policies.spendCap = Number($("spendCap").value || 0);
    state.policies.approveEmails = $("approveEmails").checked;
    state.policies.approveDeletes = $("approveDeletes").checked;
    state.policies.approveExports = $("approveExports").checked;
    store.appendAudit(state, {
      actor: "Alex Rivera",
      type: "policy",
      action: "Updated guardrails",
      result: "saved",
      detail: "Spend cap $" + state.policies.spendCap
    });
    persist();
    renderExport();
    toast("Guardrails saved.");
  });

  $("addAllowed").addEventListener("click", function () {
    var value = $("allowedInput").value.trim().toLowerCase();
    if (!value) return;
    if (state.policies.allowedDomains.indexOf(value) === -1) state.policies.allowedDomains.push(value);
    $("allowedInput").value = "";
    persist();
    renderPolicies();
    renderExport();
  });
  $("addBlocked").addEventListener("click", function () {
    var value = $("blockedInput").value.trim().toLowerCase();
    if (!value) return;
    if (state.policies.blockedDomains.indexOf(value) === -1) state.policies.blockedDomains.push(value);
    $("blockedInput").value = "";
    persist();
    renderPolicies();
    renderExport();
  });

  $("killSwitchBtn").addEventListener("click", function () {
    state.policies.killSwitch = !state.policies.killSwitch;
    if (state.policies.killSwitch) haltActiveRun("Global Emergency Kill Switch");
    store.appendAudit(state, {
      actor: "Alex Rivera",
      type: "system",
      action: state.policies.killSwitch ? "Engaged Global Emergency Kill Switch" : "Released Global Emergency Kill Switch",
      result: state.policies.killSwitch ? "halted" : "ok",
      detail: "Workspace safety control"
    });
    persist();
    renderAll();
    toast(state.policies.killSwitch ? "Kill switch engaged." : "Kill switch released.");
  });

  $("auditSearch").addEventListener("input", renderAudit);
  $("auditFilter").addEventListener("change", renderAudit);
  $("exportJson").addEventListener("click", function () {
    download("deskgate-audit.json", JSON.stringify(filteredAudit(), null, 2), "application/json");
  });
  $("exportCsv").addEventListener("click", function () {
    var rows = filteredAudit();
    var csv = ["time,actor,type,action,result,detail"].concat(rows.map(function (entry) {
      return [entry.time, entry.actor, entry.type, entry.action, entry.result, entry.detail].map(function (value) {
        return '"' + String(value || "").replace(/"/g, '""') + '"';
      }).join(",");
    })).join("\n");
    download("deskgate-audit.csv", csv, "text/csv");
  });

  $("exportRunbook").addEventListener("change", function () {
    state.selectedRunbookId = $("exportRunbook").value;
    persist();
    renderExport();
  });
  $("exportFormat").addEventListener("change", renderExport);
  $("copyExport").addEventListener("click", function () {
    navigator.clipboard.writeText(currentExportText()).then(function () {
      toast("Copied to clipboard.");
    }).catch(function () {
      toast("Copy failed. Select the preview text instead.");
    });
  });
  $("downloadExport").addEventListener("click", function () {
    var skill = $("exportFormat").value === "skill";
    download(skill ? "SKILL.md" : "deskgate-policy.yaml", currentExportText(), skill ? "text/markdown" : "text/yaml");
  });

  $("newRunbookBtn").addEventListener("click", function () { $("runbookModal").classList.add("open"); });
  $("cancelRunbook").addEventListener("click", function () { $("runbookModal").classList.remove("open"); });
  $("saveRunbook").addEventListener("click", function () {
    var name = $("rbName").value.trim();
    var steps = $("rbSteps").value.split("\n").map(function (line) { return line.trim(); }).filter(Boolean);
    if (!name || !steps.length) {
      $("rbError").textContent = "Add a name and at least one step.";
      return;
    }
    var rb = {
      id: store.uid("rb"),
      name: name,
      owner: $("rbOwner").value.trim() || "Operations",
      agent: $("rbAgent").value.trim() || "Computer-use agent",
      description: $("rbDescription").value.trim() || "Custom runbook created in the preview cockpit.",
      steps: steps.map(function (label, index) {
        var gate = /^\[gate\]/i.test(label);
        return {
          id: "s" + (index + 1),
          label: label.replace(/^\[gate\]\s*/i, ""),
          kind: gate ? "gate" : (index === steps.length - 1 ? "complete" : "inspect"),
          domain: "custom.local"
        };
      })
    };
    state.runbooks.push(rb);
    state.selectedRunbookId = rb.id;
    store.appendAudit(state, {
      actor: "Alex Rivera",
      type: "human",
      action: "Created runbook: " + rb.name,
      result: "saved",
      detail: rb.steps.length + " steps"
    });
    persist();
    $("runbookModal").classList.remove("open");
    $("rbName").value = $("rbOwner").value = $("rbAgent").value = $("rbDescription").value = $("rbSteps").value = "";
    $("rbError").textContent = "";
    renderAll();
    toast("Runbook saved locally.");
  });

  $("cancelEdit").addEventListener("click", function () { $("editModal").classList.remove("open"); });
  $("saveEdit").addEventListener("click", function () {
    var item = state.queue.find(function (entry) { return entry.id === editingId; });
    if (!item) return;
    item.summary = $("editSummary").value.trim() || item.summary;
    item.clickTarget = $("editTarget").value.trim() || item.clickTarget;
    item.status = "pending";
    store.appendAudit(state, {
      actor: "Alex Rivera",
      type: "human",
      action: "Edited pending action: " + item.title,
      result: "edited",
      detail: item.summary
    });
    persist();
    $("editModal").classList.remove("open");
    renderAll();
    toast("Action updated. Still awaiting approval.");
  });

  var hash = (location.hash || "#queue").replace("#", "");
  if (["queue", "runbooks", "policies", "audit", "export"].indexOf(hash) !== -1) setView(hash);
  renderAll();
})();
