// ============================================================
//  EINSTELLUNGEN – diese Datei könnt ihr direkt auf GitHub bearbeiten
//  (Datei öffnen → Stift-Symbol → ändern → "Commit changes").
//  Nach ca. 1 Minute ist die Änderung online.
// ============================================================

window.ACRO = {
  // --- Google Sheet (Datenbank) -------------------------------
  // Web-App-URL des Google Apps Script (Bereitstellen -> Web-App).
  scriptUrl: "https://script.google.com/macros/s/AKfycbwPnGkDD0WIVsHLL6dZfkgD6Hu0GcdyUGzYVe52mjXppIFwheEYW8mTxIqBs8Bvyf2cJg/exec",
  // Link zur Tabelle – erscheint im Trainer-Bereich
  sheetUrl: "https://docs.google.com/spreadsheets/d/1Oef0O4vuYQN4riITfIOiF-dkWmP1WB8De4-PkMCj9O0/edit",

  // --- Kontakt -----------------------------------------------
  email: "[EMAIL]",
  whatsapp: "#",   // Einladungslink zur WhatsApp-Gruppe
  instagram: "#",  // z. B. https://instagram.com/...

  // --- Preise ------------------------------------------------
  prices: {
    training: "5 €",        // freies Training
    beginnerCourse: "10 €", // Anfängerkurs montags
    punchCard: "[PREIS]"     // 10er-Karte
  },

  // --- Wochenplan (0 = Sonntag, 1 = Montag, 2 = Dienstag …) ---
  schedule: [
    {
      day: 1, dayName: "Montag", time: "18:00",
      place: "Blaichach", address: "Sonthofener Str. 41, 87544 Blaichach",
      maps: "https://www.google.com/maps/search/?api=1&query=Sonthofener+Str.+41,+87544+Blaichach",
      items: ["Offenes Training", "Anfängerkurs"]
    },
    {
      day: 2, dayName: "Dienstag", time: "20:15",
      place: "Alte Turnhalle Sonthofen", address: "[STRASSE, 87527 Sonthofen]",
      maps: "https://www.google.com/maps/search/?api=1&query=Alte+Turnhalle+Sonthofen",
      items: ["Offenes Training", "Wechselnde Kurse"]
    }
  ],

  // Kurse (z. B. Kurs mit Sophie) legt ihr im Trainer-Bereich an – mit Leitung,
  // Beschreibung, Level, Uhrzeit, Ort, Preis, Plätzen und Terminen.

  // Hinweise (Ausfälle, Ferien …) veröffentlicht ihr im Trainer-Bereich.
};
