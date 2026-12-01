[README.md](https://github.com/user-attachments/files/35689869/README.md)
# Screenshot to Offer Report

A static website for Render. Upload a dashboard screenshot, extract rows with browser-based Tesseract OCR, review/edit the extracted values, and automatically combine duplicate Offer IDs and calculate totals. The output contains Offer Id, Offer Name, Sent, Sp_Clicks, Clicks, Rev, and Conversions; Sponsor is omitted.

## Deploy on Render
1. Create a new **Static Site** on Render.
2. Connect the repository containing these files (or upload them to a Git repository).
3. Set **Build Command** to blank.
4. Set **Publish Directory** to `.`.
5. Deploy.

You can also test locally by opening `index.html` in a browser. OCR needs an internet connection to load Tesseract.js from its CDN.

## Important
- OCR may misread small or crowded text. Always review extracted values.
- Sponsor is completely removed from the output.
- Rows with the same Offer ID are always combined; numeric metrics are summed and a TOTAL row is appended. The OCR uses the screenshot table column positions and Offer ID anchors to detect rows.
- Screenshots are processed in the browser; this project does not upload them to a backend.


## Updated layout
The separate Final report section has been removed. Combine/calculate totals, Copy table, and Download CSV are all in the Extracted rows section. The combined rows and total line are displayed directly in that table.
