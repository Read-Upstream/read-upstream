// Render a print HTML (scripts/print_edition_html.py) to PDF with page numbers: node scripts/print_edition_pdf.js in.html out.pdf
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const [inp, out] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto("file://" + path.resolve(inp), { waitUntil: "load", timeout: 120000 });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({
    path: out,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;text-align:center;font-family:Arial;font-size:7pt;color:#555"><span class="pageNumber"></span></div>',
    timeout: 600000,
  });
  await b.close();
})();
