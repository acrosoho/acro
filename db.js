// Verbindung zur Datenbank (Google Sheet über Google Apps Script).
(function () {
  var C = window.ACRO || {};

  async function call(action, data) {
    if (!C.scriptUrl) throw new Error("Keine Verbindung eingerichtet (scriptUrl fehlt in config.js).");
    var req = Object.assign({ action: action }, data || {});
    var r = await fetch(C.scriptUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(req), redirect: "follow" });
    var j = await r.json();
    if (!j.ok) throw new Error(j.error || "Fehler");
    return j.data;
  }

  window.API = { call: call };
})();
