window.DeskGateStore = (function () {
  var KEY = window.DeskGateData.storageKey;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function seed() {
    return {
      queue: clone(window.DeskGateData.queue),
      runbooks: clone(window.DeskGateData.runbooks),
      policies: clone(window.DeskGateData.defaultPolicies),
      audit: clone(window.DeskGateData.audit),
      selectedActionId: window.DeskGateData.queue[0].id,
      selectedRunbookId: window.DeskGateData.runbooks[0].id,
      activeRun: null
    };
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return seed();
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.queue || !parsed.runbooks || !parsed.policies) return seed();
      return parsed;
    } catch (err) {
      return seed();
    }
  }

  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }

  function reset() {
    var fresh = seed();
    save(fresh);
    return fresh;
  }

  function uid(prefix) {
    return prefix + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function appendAudit(state, entry) {
    state.audit.unshift({
      id: uid("aud"),
      time: new Date().toISOString(),
      actor: entry.actor,
      type: entry.type,
      action: entry.action,
      result: entry.result,
      detail: entry.detail || ""
    });
  }

  return {
    load: load,
    save: save,
    reset: reset,
    seed: seed,
    uid: uid,
    appendAudit: appendAudit
  };
})();
