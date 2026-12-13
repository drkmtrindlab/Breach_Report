# Breach Report PWA
Responsive incident-reporting PWA using Google Sheets via Apps Script, local browser drafts, and browser print-to-PDF.

## Deploy
1. Google Sheet: run setup() in Code.gs (the Reports tab already exists in your workbook).
2. Apps Script deployment is configured in app.js. Test with non-sensitive sample data.
3. GitHub repository Settings → Pages → Deploy from branch → main → /(root).
4. Open the GitHub Pages HTTPS URL. Print / Save as PDF uses the browser print dialog.

## Notes
This starter stores administrative information and narratives only. It does not implement charge design/construction, firing-system instructions, explosive quantity calculations, TNT equivalence, standoff, or pressure calculations. Attachments are currently local file references; they are not uploaded to Drive or embedded in the PDF. Validate the access model and agency records requirements before entering real agency records.