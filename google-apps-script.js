/**
 * GOOGLE APPS SCRIPT — Paste this into Extensions > Apps Script inside your Google Sheet.
 *
 * What it does:
 * 1. doGet(): Returns the list of Attending and Not Attending names whenever the
 *    website is opened or refreshed.
 * 2. doPost(e): Receives RSVP submissions from your GitHub Pages website.
 *    - If the guest is already in the sheet, it UPDATES their row (no duplicates!).
 *    - If the guest isn't in the sheet yet, it ADDS a new row.
 * 3. seedEntourageList(): Optional helper you can run once to pre-fill all 36
 *    entourage members as "Pending" in your sheet.
 */

const SHEET_NAME = "RSVP";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // Ensure header row exists
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Name", "Group", "Role", "Status", "Message", "Last Updated"]);
    sheet.getRange(1, 1, 1, 6).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * Called automatically when the website loads or refreshes (GET request).
 * Returns only names grouped into attending and notAttending.
 */
function doGet() {
  try {
    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    const attending = [];
    const notAttending = [];

    if (lastRow > 1) {
      // Columns A (Name) through D (Status)
      const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();

      rows.forEach((row) => {
        const name = String(row[0] || "").trim();
        const status = String(row[3] || "").trim().toLowerCase();
        if (!name) return;

        if (status === "attending" || status === "yes") {
          attending.push(name);
        } else if (status === "not attending" || status === "no") {
          notAttending.push(name);
        }
      });
    }

    attending.sort();
    notAttending.sort();

    return jsonResponse({
      ok: true,
      attending: attending,
      notAttending: notAttending
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

/**
 * Called when a guest submits their RSVP (POST request).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const payload = JSON.parse(e.postData.contents);
    const name = String(payload.name || "").trim();
    const group = String(payload.group || "").trim();
    const role = String(payload.role || "").trim();
    const status = String(payload.status || "").trim();
    const note = String(payload.note || "").trim();

    if (!name || !status) {
      return jsonResponse({ ok: false, error: "Missing name or status." });
    }

    const sheet = getOrCreateSheet();
    const timestamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      "yyyy-MM-dd hh:mm a"
    );

    const lastRow = sheet.getLastRow();
    let existingRow = -1;

    if (lastRow > 1) {
      const names = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      const target = name.toLowerCase();

      for (let i = 0; i < names.length; i++) {
        if (String(names[i][0]).trim().toLowerCase() === target) {
          existingRow = i + 2; // +2 because row 1 is header and array is 0-indexed
          break;
        }
      }
    }

    if (existingRow !== -1) {
      // Update existing guest row
      sheet.getRange(existingRow, 2, 1, 5).setValues([[group, role, status, note, timestamp]]);
    } else {
      // Append new guest row
      sheet.appendRow([name, group, role, status, note, timestamp]);
    }

    return jsonResponse({ ok: true, updated: existingRow !== -1 });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * OPTIONAL: Select `seedEntourageList` in the Apps Script toolbar and click "Run" ONCE
 * to pre-fill your Google Sheet with everyone listed as "Pending".
 */
function seedEntourageList() {
  const sheet = getOrCreateSheet();
  const existingNames = new Set();

  if (sheet.getLastRow() > 1) {
    sheet
      .getRange(2, 1, sheet.getLastRow() - 1, 1)
      .getValues()
      .forEach((row) => existingNames.add(String(row[0]).trim().toLowerCase()));
  }

  const entourage = [
    ["Mark Bueno", "Abay", "Best Man"],
    ["Sydney Divinagracia", "Abay", "Bridesmaid"],
    ["Glen Car Espique", "Abay", "Abay"],
    ["Jemilyn Bajo", "Abay", "Abay"],
    ["Lee Robin Rosal", "Abay", "Abay"],
    ["China Divinagracia", "Abay", "Abay"],
    ["Ivan San Andress", "Abay", "Abay"],
    ["Mehai Bajo", "Abay", "Abay"],
    ["Charles Kent", "Abay", "Abay"],
    ["Ashka Cotoner", "Abay", "Abay"],
    ["Aaliyah Star Zapanta", "Flower Girl / Ring Bearer", "Flower Girl / Ring Bearer"],
    ["Bryze Gideon Santos", "Flower Girl / Ring Bearer", "Flower Girl / Ring Bearer"],
    ["Norway", "Parents", "Parent"],
    ["Rodolfo", "Parents", "Parent"],
    ["Josephine", "Parents", "Parent"],
    ["Jimmy", "Parents", "Parent"],
    ["Edwin Briones", "Ninong", "Ninong"],
    ["Jelly Topacio", "Ninong", "Ninong"],
    ["Marcelo Lualhati", "Ninong", "Ninong"],
    ["Antonio Baranda", "Ninong", "Ninong"],
    ["Edwin Bustillos", "Ninong", "Ninong"],
    ["Roberto Garlit", "Ninong", "Ninong"],
    ["Seferino Pertubal", "Ninong", "Ninong"],
    ["Celestino Bajo", "Ninong", "Ninong"],
    ["Moises Austria Manaluz", "Ninong", "Ninong"],
    ["Frederick Acorda", "Ninong", "Ninong"],
    ["Paulina Carmona", "Ninang", "Ninang"],
    ["Grace Mendoza", "Ninang", "Ninang"],
    ["Carole Chula Garlit", "Ninang", "Ninang"],
    ["Corazon Rosal", "Ninang", "Ninang"],
    ["Elvie Estrada", "Ninang", "Ninang"],
    ["Conching Cabading", "Ninang", "Ninang"],
    ["Esmenia Rico", "Ninang", "Ninang"],
    ["Winalyn Urbano", "Ninang", "Ninang"],
    ["Tessie Moreno", "Ninang", "Ninang"],
    ["Wilda Eng", "Ninang", "Ninang"]
  ];

  const rowsToAdd = entourage
    .filter(([name]) => !existingNames.has(name.toLowerCase()))
    .map(([name, group, role]) => [name, group, role, "Pending", "", ""]);

  if (rowsToAdd.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAdd.length, 6).setValues(rowsToAdd);
  }
}
