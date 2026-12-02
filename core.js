// Gemeinsame Logik für Anmeldungen, 10er-Karten und Hinweise.
// Läuft im Browser (Demo-Modus) UND im Google Apps Script (echter Betrieb).
// store: { rows(table), append(table, obj), remove(table, fn), setting(key) }

var ACRO_TABLES = {
  Personen: ["id", "name", "token", "erstellt"],
  Anmeldungen: ["termin", "personId", "name", "erstellt"],
  Karten: ["personId", "name", "felder", "erstellt"],
  Checkins: ["personId", "name", "datum", "termin"],
  Hinweise: ["datum", "titel", "text", "art"],
  Kurstermine: ["datum", "plaetze"],
  Einstellungen: ["schluessel", "wert"]
};

function acroHandle(req, store, nowIso, newId) {
  var today = nowIso.slice(0, 10);
  function short(name) {
    var p = String(name).trim().split(/\s+/);
    return p.length > 1 ? p[0] + " " + p[p.length - 1].charAt(0).toUpperCase() + "." : p[0];
  }
  function person(token) {
    var p = store.rows("Personen").filter(function (r) { return r.token && r.token === token; })[0];
    if (!p) throw new Error("UNKNOWN_DEVICE");
    return p;
  }
  function checkPin(pin) {
    var real = String(store.setting("trainerPin") || "");
    if (!real || real === "BITTE-AENDERN") throw new Error("Bitte zuerst im Google Sheet (Blatt „Einstellungen“) eine eigene Trainer-PIN eintragen.");
    if (String(pin) !== real) throw new Error("Falsche PIN.");
  }
  function cardOf(pid) {
    var total = store.rows("Karten").filter(function (k) { return k.personId === pid; })
      .reduce(function (a, k) { return a + (parseInt(k.felder, 10) || 0); }, 0);
    var ch = store.rows("Checkins").filter(function (c) { return c.personId === pid; });
    return { left: Math.max(0, total - ch.length), total: total, history: ch.map(function (c) { return c.datum; }).sort().reverse() };
  }
  function courseDates() {
    return store.rows("Kurstermine").filter(function (k) { return k.datum >= today; })
      .sort(function (a, b) { return a.datum < b.datum ? -1 : 1; })
      .map(function (k) { return { datum: k.datum, plaetze: parseInt(k.plaetze, 10) || 12 }; });
  }
  function capacityFor(key) {
    var parts = key.split("|");
    if (parts[1] !== "sophie") return 0;
    var k = store.rows("Kurstermine").filter(function (r) { return r.datum === parts[0]; })[0];
    if (!k) throw new Error("Diesen Kurstermin gibt es nicht.");
    return parseInt(k.plaetze, 10) || 12;
  }
  function attendees(key) { return store.rows("Anmeldungen").filter(function (a) { return a.termin === key; }); }
  function notices() {
    return store.rows("Hinweise").slice().sort(function (a, b) { return a.datum < b.datum ? 1 : -1; }).slice(0, 15);
  }
  function findPerson(id) {
    var p = store.rows("Personen").filter(function (r) { return r.id === id; })[0];
    if (!p) throw new Error("Person nicht gefunden.");
    return p;
  }
  function cleanName(n) {
    n = String(n || "").replace(/\s+/g, " ").trim();
    if (n.length < 2 || n.length > 40) throw new Error("Bitte einen Namen mit 2–40 Zeichen eingeben.");
    return n;
  }

  switch (req.action) {
    case "register": {
      var name = cleanName(req.name);
      var p = { id: newId().slice(0, 8), name: name, token: newId(), erstellt: nowIso };
      store.append("Personen", p);
      return { id: p.id, token: p.token, name: p.name };
    }
    case "overview": {
      var me = person(req.token);
      var sessions = {};
      (req.keys || []).forEach(function (key) {
        var list = attendees(key);
        sessions[key] = { count: list.length, names: list.map(function (a) { return short(a.name); }),
          mine: list.some(function (a) { return a.personId === me.id; }) };
      });
      var course = courseDates().map(function (k) {
        var list = attendees(k.datum + "|sophie");
        return { datum: k.datum, plaetze: k.plaetze, count: list.length, mine: list.some(function (a) { return a.personId === me.id; }) };
      });
      return { me: { id: me.id, name: me.name }, card: cardOf(me.id), sessions: sessions, course: course, notices: notices() };
    }
    case "toggle": {
      var me2 = person(req.token), key = String(req.key || "");
      if (!/^\d{4}-\d{2}-\d{2}\|(training|sophie)$/.test(key)) throw new Error("Ungültiger Termin.");
      if (key.slice(0, 10) < today) throw new Error("Dieser Termin ist vorbei.");
      var mine = attendees(key).some(function (a) { return a.personId === me2.id; });
      if (mine) { store.remove("Anmeldungen", function (a) { return a.termin === key && a.personId === me2.id; }); return { joined: false }; }
      var cap = capacityFor(key);
      if (cap && attendees(key).length >= cap) throw new Error("Leider ausgebucht.");
      store.append("Anmeldungen", { termin: key, personId: me2.id, name: me2.name, erstellt: nowIso });
      return { joined: true };
    }
    case "rename": {
      var me3 = person(req.token), nn = cleanName(req.name);
      store.update("Personen", function (r) { return r.id === me3.id; }, { name: nn });
      return { name: nn };
    }

    // ----- Trainer:innen (PIN) -----
    case "adminOverview": {
      checkPin(req.pin);
      var allCh = store.rows("Checkins"), allCards = store.rows("Karten"), allBook = store.rows("Anmeldungen");
      var from = new Date(new Date(today + "T12:00:00").getTime() - 14 * 864e5).toISOString().slice(0, 10);
      var persons = store.rows("Personen").map(function (p) {
        var c = cardOf(p.id);
        return { id: p.id, name: p.name, hasPhone: !!p.token, erstellt: p.erstellt, left: c.left, total: c.total, last: c.history[0] || "",
          checkins: allCh.filter(function (x) { return x.personId === p.id; }).map(function (x) { return x.termin; }).sort().reverse(),
          cards: allCards.filter(function (x) { return x.personId === p.id; }).map(function (x) { return { felder: parseInt(x.felder, 10) || 0, erstellt: x.erstellt }; }),
          bookings: allBook.filter(function (x) { return x.personId === p.id && x.termin.slice(0, 10) >= today; }).map(function (x) { return x.termin; }).sort() };
      }).sort(function (a, b) { return a.name.localeCompare(b.name, "de"); });
      var bookings = {};
      allBook.filter(function (x) { return x.termin.slice(0, 10) >= from; }).forEach(function (x) {
        (bookings[x.termin] = bookings[x.termin] || []).push({ personId: x.personId, name: x.name });
      });
      var stamped = {};
      allCh.forEach(function (c) { (stamped[c.termin] = stamped[c.termin] || []).push(c.personId); });
      return { persons: persons, bookings: bookings, stamped: stamped,
        course: courseDates().map(function (k) { return { datum: k.datum, plaetze: k.plaetze, count: attendees(k.datum + "|sophie").length }; }),
        notices: notices() };
    }
    case "addPerson": {
      checkPin(req.pin);
      var n2 = cleanName(req.name);
      if (store.rows("Personen").some(function (r) { return r.name.toLowerCase() === n2.toLowerCase(); }) && !req.force) throw new Error("„" + n2 + "“ gibt es schon.");
      var p2 = { id: newId().slice(0, 8), name: n2, token: "", erstellt: nowIso };
      store.append("Personen", p2);
      return { id: p2.id, name: p2.name };
    }
    case "updatePerson": {
      checkPin(req.pin);
      var pu = findPerson(req.personId), nn2 = cleanName(req.name);
      ["Personen", "Anmeldungen", "Karten", "Checkins"].forEach(function (t) {
        store.update(t, function (r) { return (t === "Personen" ? r.id : r.personId) === pu.id; }, { name: nn2 });
      });
      return true;
    }
    case "deletePerson": {
      checkPin(req.pin);
      var pd = findPerson(req.personId);
      store.remove("Anmeldungen", function (r) { return r.personId === pd.id; });
      store.remove("Karten", function (r) { return r.personId === pd.id; });
      store.remove("Checkins", function (r) { return r.personId === pd.id; });
      store.remove("Personen", function (r) { return r.id === pd.id; });
      return true;
    }
    case "mergePerson": {
      // fromId wird in toId übernommen (z. B. neues Handy)
      checkPin(req.pin);
      var pf = findPerson(req.fromId), pt = findPerson(req.toId);
      if (pf.id === pt.id) throw new Error("Bitte zwei verschiedene Personen wählen.");
      ["Anmeldungen", "Karten", "Checkins"].forEach(function (t) {
        store.update(t, function (r) { return r.personId === pf.id; }, { personId: pt.id, name: pt.name });
      });
      if (pf.token && !pt.token) store.update("Personen", function (r) { return r.id === pt.id; }, { token: pf.token });
      store.remove("Personen", function (r) { return r.id === pf.id; });
      return true;
    }
    case "addCard": {
      checkPin(req.pin);
      var pp = findPerson(req.personId), f = parseInt(req.felder, 10);
      if (!f || f < -50 || f > 50) throw new Error("Bitte eine Zahl zwischen -50 und 50 angeben.");
      store.append("Karten", { personId: pp.id, name: pp.name, felder: f, erstellt: nowIso });
      return cardOf(pp.id);
    }
    case "checkinMany": {
      checkPin(req.pin);
      var dayM = String(req.datum || today).slice(0, 10), done = [], skipped = [];
      (req.personIds || []).forEach(function (pid) {
        var pm = store.rows("Personen").filter(function (r) { return r.id === pid; })[0];
        if (!pm) return;
        if (store.rows("Checkins").some(function (c) { return c.personId === pm.id && c.termin === dayM; })) { skipped.push(pm.name + " (schon abgestempelt)"); return; }
        if (cardOf(pm.id).left < 1) { skipped.push(pm.name + " (keine Felder frei – bar zahlen)"); return; }
        store.append("Checkins", { personId: pm.id, name: pm.name, datum: today, termin: dayM });
        done.push(pm.name);
      });
      return { done: done, skipped: skipped };
    }
    case "undoCheckin": {
      checkPin(req.pin);
      store.remove("Checkins", function (c) { return c.personId === req.personId && c.termin === String(req.datum).slice(0, 10); });
      return true;
    }
    case "adminBook": {
      checkPin(req.pin);
      var pb = findPerson(req.personId), kb = String(req.key || "");
      if (!/^\d{4}-\d{2}-\d{2}\|(training|sophie)$/.test(kb)) throw new Error("Ungültiger Termin.");
      if (attendees(kb).some(function (x) { return x.personId === pb.id; })) return true;
      store.append("Anmeldungen", { termin: kb, personId: pb.id, name: pb.name, erstellt: nowIso });
      return true;
    }
    case "adminUnbook": {
      checkPin(req.pin);
      store.remove("Anmeldungen", function (x) { return x.termin === req.key && x.personId === req.personId; });
      return true;
    }
    case "addNotice": {
      checkPin(req.pin);
      if (!req.titel || !req.text) throw new Error("Titel und Text fehlen.");
      store.append("Hinweise", { datum: nowIso, titel: String(req.titel).slice(0, 80), text: String(req.text).slice(0, 600), art: req.art || "info" });
      return true;
    }
    case "deleteNotice": {
      checkPin(req.pin);
      store.remove("Hinweise", function (h) { return h.datum === req.datum; });
      return true;
    }
    case "addCourseDate": {
      checkPin(req.pin);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(req.datum)) throw new Error("Datum fehlt.");
      store.remove("Kurstermine", function (k) { return k.datum === req.datum; });
      store.append("Kurstermine", { datum: req.datum, plaetze: parseInt(req.plaetze, 10) || 12 });
      return true;
    }
    case "deleteCourseDate": {
      checkPin(req.pin);
      store.remove("Kurstermine", function (k) { return k.datum === req.datum; });
      return true;
    }
  }
  throw new Error("Unbekannte Aktion.");
}
