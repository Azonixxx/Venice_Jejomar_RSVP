# Venice & Jejomar — Wedding RSVP Website

An elegant black-and-white, mobile-friendly wedding RSVP website built for **GitHub Pages** that saves and reads responses directly from **Google Sheets** using **Google Apps Script**.

## Project Files
- `index.html` — Main wedding page (black-and-white hero, dress code image, live name search, Attending / Not Attending lists, RSVP modal)
- `styles.css` — Monochrome editorial mobile-first styling
- `app.js` — Guest list, search logic, RSVP submission (`POST`), and page-refresh attendance loader (`GET`)
- `google-apps-script.js` — Script to paste into your Google Sheet (`doGet` + `doPost` + `seedEntourageList`)
- `images/dress-code-placeholder.svg` — Temporary placeholder; swap in your dress code image

---

## Step 1: Connect Your Google Sheet

1. Go to [Google Sheets](https://sheets.new) and create a new spreadsheet (e.g., **Venice & Jejomar RSVP**).
2. Click **Extensions → Apps Script**.
3. Delete any starter code in `Code.gs` and paste the entire contents of `google-apps-script.js`.
4. Click **Save** (`Ctrl + S`).
5. *(Optional, recommended)* In the toolbar dropdown next to **Run**, select **`seedEntourageList`** and click **Run** once (approve the Google permissions prompt). This pre-fills a sheet tab named `RSVP` with all 36 names set to `Pending`.
6. Click **Deploy → New deployment**:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** *(required so guests don't need a Google login)*
7. Click **Deploy**, authorize permissions if prompted, and copy the **Web app URL** (ends in `/exec`).
8. Open `app.js`, find line 6, and paste your URL:
   ```js
   const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec";
   ```

> **Important:** If you updated `google-apps-script.js` after already deploying once, go to **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy** so the live URL activates the new `doGet()` function.

---

## Step 2: Add Your Dress Code Image

1. Save your dress code image (`.jpg`, `.png`, or `.webp`) inside the `images/` folder — for example: `images/dress-code.jpg`.
2. Open `index.html`, find the `<img>` tag inside `<!-- Dress Code Section -->`, and change `src`:
   ```html
   <img
     src="images/dress-code.jpg"
     alt="Wedding dress code guide"
     class="dress-code-img"
     loading="lazy"
   />
   ```
3. Make sure the `images/` folder (with your image inside it) is uploaded to your GitHub repo alongside `index.html`, `styles.css`, and `app.js`.

---

## Step 3: Host Free on GitHub Pages

1. Create a public repository on GitHub (e.g., `venice-jejomar-rsvp`).
2. Upload `index.html`, `styles.css`, `app.js`, and the `images/` folder.
3. Go to **Settings → Pages**, set **Branch** to `main` and folder to `/ (root)`, and click **Save**.
4. Open your live link (`https://<your-username>.github.io/venice-jejomar-rsvp/`). Whenever anyone opens or refreshes the page, it automatically pulls the latest **Attending** and **Not Attending** lists from your Google Sheet.
