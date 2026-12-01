/**
 * GOOGLE APPS SCRIPT — Paste this into Extensions > Apps Script inside your Google Sheet.
 *
 * Sheet tab: "Attendees" (auto-created with headers on first run!)
 * Columns:
 *   A: Full Name
 *   B: First Name
 *   C: Last Name
 *   D: Message
 *   E: Submitted At
 *
 * What it does:
 * 1. doGet(): Returns everyone listed in the "Attendees" sheet so the website's
 *    "Who's Attending" section updates whenever the page is opened or refreshed.
 * 2. doPost(e):
 *    - action === "add" (default): Adds the guest to "Attendees" (or updates their
 *      existing row if the same Full Name submits again — no duplicates!).
 *    - action === "remove": Finds the guest by Full Name and deletes their row.
 */

const SHEET_NAME = "Attendees";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // Ensure header row exists
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Full Name", "First Name", "Last Name", "Message", "Submitted At"]);
    sheet.getRange(1, 1, 1, 5).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * Called automatically when the website loads or refreshes (GET request).
 * Returns all attending guest names (messages stay private in your sheet).
 */
function doGet() {
  try {
    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    const attending = [];

    if (lastRow > 1) {
      // Columns A (Full Name), B (First Name), C (Last Name)
      const rows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();

      rows.forEach((row) => {
        let fullName = String(row[0] || "").trim();
        if (!fullName) {
          fullName = `${String(row[1] || "").trim()} ${String(row[2] || "").trim()}`.trim();
        }
        if (fullName) {
          attending.push(fullName);
        }
      });
    }

    attending.sort();

    return jsonResponse({
      ok: true,
      attending: attending
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

/**
 * Called when a guest confirms attendance or removes their name (POST request).
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const payload = JSON.parse(e.postData.contents);
    const action = String(payload.action || "add").trim().toLowerCase();
    const firstName = String(payload.firstName || "").trim().replace(/\s+/g, " ");
    const lastName = String(payload.lastName || "").trim().replace(/\s+/g, " ");
    const fullName = String(payload.fullName || `${firstName} ${lastName}`).trim().replace(/\s+/g, " ");
    const note = String(payload.note || "").trim();

    if (!fullName) {
      return jsonResponse({ ok: false, error: "Please provide both first and last name." });
    }

    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    let existingRow = -1;

    if (lastRow > 1) {
      const rows = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
      const target = fullName.toLowerCase();

      for (let i = 0; i < rows.length; i++) {
        let rowFull = String(rows[i][0] || "").trim().replace(/\s+/g, " ");
        if (!rowFull) {
          rowFull = `${String(rows[i][1] || "").trim()} ${String(rows[i][2] || "").trim()}`.trim();
        }
        if (rowFull.toLowerCase() === target) {
          existingRow = i + 2; // +2 because row 1 is header and array is 0-indexed
          break;
        }
      }
    }

    if (action === "remove") {
      if (existingRow !== -1) {
        sheet.deleteRow(existingRow);
        return jsonResponse({ ok: true, removed: true });
      }
      return jsonResponse({ ok: true, removed: false });
    }

    const timestamp = Utilities.formatDate(
      new Date(),
      Session.getScriptTimeZone(),
      "yyyy-MM-dd hh:mm a"
    );

    if (existingRow !== -1) {
      // Update existing guest row (avoids duplicates)
      sheet.getRange(existingRow, 1, 1, 5).setValues([[fullName, firstName, lastName, note, timestamp]]);
    } else {
      // Add new attending guest row
      sheet.appendRow([fullName, firstName, lastName, note, timestamp]);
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
