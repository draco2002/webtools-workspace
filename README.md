[README.md](https://github.com/user-attachments/files/35688390/README.md)
# Screenshot to Offer Report

A static website for Render. Upload a dashboard screenshot, extract rows with browser-based Tesseract OCR, review/edit the extracted values, and generate a combined offer report with totals.

## Deploy on Render
1. Create a new **Static Site** on Render.
2. Connect the repository containing these files (or upload them to a Git repository).
3. Set **Build Command** to blank.
4. Set **Publish Directory** to `.`.
5. Deploy.

You can also test locally by opening `index.html` in a browser. OCR needs an internet connection to load Tesseract.js from its CDN.

## Important
- OCR may misread small or crowded text. Always review extracted values.
- Sponsor defaults to `ALL` because the sample source dashboard does not show the sponsor labels used in the target report. You can edit Sponsor in each extracted row.
- Rows with the same Offer ID are combined by default; uncheck the option if you want to keep them separate. The OCR uses the screenshot's table column positions and S.NO row starts to fill the report automatically.
- Screenshots are processed in the browser; this project does not upload them to a backend.


## Updated layout
The separate Final report section has been removed. Combine/calculate totals, Copy table, and Download CSV are all in the Extracted rows section. The combined rows and total line are displayed directly in that table.
