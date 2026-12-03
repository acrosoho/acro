// Verbindung zur Datenbank (Google Sheet).
// Ohne scriptUrl in config.js läuft alles im Demo-Modus: gleiche Logik (core.js),
// aber gespeichert nur in diesem Browser.
(function () {
  var C = window.ACRO || {};
  var DEMO = !C.scriptUrl;
  var KEY = "acro-demo-v4";

  function localIso() {
    var d = new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()) + "T" + z(d.getHours()) + ":" + z(d.getMinutes()) + ":" + z(d.getSeconds());
  }
  function uid() { return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 32); }

  function nextDate(weekday) {
    var d = new Date(), z = function (n) { return (n < 10 ? "0" : "") + n; };
    d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7));
    return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate());
  }
  function seed() {
    var mo = nextDate(1), di = nextDate(2);
    var db = {};
    Object.keys(ACRO_TABLES).forEach(function (t) { db[t] = []; });
    var people = [["p1", "Lena Berger"], ["p2", "Max Huber"], ["p3", "Anna Schmid"], ["p4", "Jonas Keller"]];
    people.forEach(function (p) { db.Personen.push({ id: p[0], name: p[1], token: "", erstellt: "" }); });
    db.Karten.push({ personId: "p1", name: "Lena Berger", felder: "10", erstellt: "" }, { personId: "p2", name: "Max Huber", felder: "10", erstellt: "" }, { personId: "p3", name: "Anna Schmid", felder: "10", erstellt: "" });
    for (var i = 0; i < 9; i++) db.Checkins.push({ personId: "p2", name: "Max Huber", datum: "2026-11-01", termin: "2026-11-0" + (i + 1) });
    db.Checkins.push({ personId: "p1", name: "Lena Berger", datum: "2026-11-30", termin: "2026-11-30" });
    db.Anmeldungen.push({ termin: mo + "|training", personId: "p1", name: "Lena Berger", erstellt: "" }, { termin: mo + "|training", personId: "p2", name: "Max Huber", erstellt: "" }, { termin: di + "|training", personId: "p3", name: "Anna Schmid", erstellt: "" });
    db.Kurse.push({ id: "sophie", titel: "Kurs mit Sophie", leitung: "Sophie", beschreibung: "Partnerakrobatik für alle Level – vom ersten Flug bis zu fortgeschrittenen Flows.", level: "Alle Level", uhrzeit: "20:15", ort: "Alte Turnhalle Sonthofen", preis: "Preis folgt", plaetze: "12", aktiv: "ja" });
    var t = new Date(di + "T12:00:00");
    for (var w = 0; w < 3; w++) { var x = new Date(t.getTime() + w * 14 * 864e5); db.Kurstermine.push({ kursId: "sophie", datum: x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2) + "-" + ("0" + x.getDate()).slice(-2), plaetze: "" }); }
    db.Anmeldungen.push({ termin: db.Kurstermine[0].datum + "|kurs-sophie", personId: "p1", name: "Lena Berger", erstellt: "" });
    if (C.notice) db.Hinweise.push({ datum: localIso(), titel: "Hinweis", text: C.notice, art: "ferien" });
    db.Einstellungen.push({ schluessel: "trainerPin", wert: "2222" });
    return db;
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { return seed(); } }

  function demoStore() {
    var db = load();
    return {
      rows: function (t) { return db[t].slice(); },
      setting: function (k) { var r = db.Einstellungen.filter(function (x) { return x.schluessel === k; })[0]; return r ? r.wert : ""; },
      append: function (t, o) { var c = {}; ACRO_TABLES[t].forEach(function (k) { c[k] = o[k] === undefined ? "" : String(o[k]); }); db[t].push(c); },
      remove: function (t, fn) { db[t] = db[t].filter(function (r) { return !fn(r); }); },
      update: function (t, fn, patch) { db[t].forEach(function (r) { if (fn(r)) Object.keys(patch).forEach(function (k) { r[k] = String(patch[k]); }); }); },
      save: function () { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
    };
  }

  async function call(action, data) {
    var req = Object.assign({ action: action }, data || {});
    if (DEMO) {
      await new Promise(function (r) { setTimeout(r, 120); });
      var st = demoStore();
      var res = acroHandle(req, st, localIso(), uid);
      st.save();
      return JSON.parse(JSON.stringify(res));
    }
    var r = await fetch(C.scriptUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(req), redirect: "follow" });
    var j = await r.json();
    if (!j.ok) throw new Error(j.error || "Fehler");
    return j.data;
  }

  window.API = { demo: DEMO, call: call, resetDemo: function () { localStorage.removeItem(KEY); } };
})();
