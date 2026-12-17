// Render the print HTML to a 6x9 PDF: node scripts/print_edition_pdf.js (reads /tmp/print/bom.html, writes /tmp/print/bom.pdf)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file:///tmp/print/bom.html', { waitUntil: 'load', timeout: 120000 });
  await p.evaluate(() => document.fonts.ready);
  console.log(await p.evaluate(() => [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).join(',')));
  await p.pdf({ path: '/tmp/print/bom.pdf', preferCSSPageSize: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;text-align:center;font-family:Arial;font-size:7pt;color:#555"><span class="pageNumber"></span></div>' , timeout: 600000});
  await b.close();
})();
