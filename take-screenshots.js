const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  
  const pages = [
    { url: 'http://localhost:8000/laser-cut-screens/', name: 'laser-cut-screens' },
    { url: 'http://localhost:8000/retaining-walls/', name: 'retaining-walls' },
    { url: 'http://localhost:8000/thank-you/', name: 'thank-you' }
  ];
  
  const viewports = [
    { width: 1280, height: 1024, name: '1280px' },
    { width: 390, height: 844, name: '390px' }
  ];
  
  for (const viewport of viewports) {
    console.log(`\n=== Taking screenshots at ${viewport.name} ===`);
    
    for (const pageInfo of pages) {
      const page = await context.newPage();
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(pageInfo.url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(2000); // Let animations complete (1s animation + 1s buffer)
      
      const filename = `/opt/cursor/artifacts/${pageInfo.name}-${viewport.name}.png`;
      await page.screenshot({ path: filename, fullPage: false });
      console.log(`✓ ${pageInfo.name} at ${viewport.name}`);
      
      await page.close();
    }
  }
  
  await browser.close();
  console.log('\n✓ All screenshots saved to /opt/cursor/artifacts/');
})();
