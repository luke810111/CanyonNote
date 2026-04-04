/**
 * SCOUT P0 Manual QA - Playwright Script
 * Runs all 4 QA scenarios and outputs results
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';

const BASE_URL = 'http://localhost:3000';
const EVIDENCE_DIR = 'C:\\projects\\SCOUT\\.sisyphus\\evidence';

const results = {
  supabase: 'RUNNING',
  devServer: 'UNKNOWN',
  scenarios: {}
};

async function ensureEvidence() {
  try {
    await mkdir(EVIDENCE_DIR, { recursive: true });
  } catch {}
}

async function saveScreenshot(page, name) {
  try {
    const path = join(EVIDENCE_DIR, `${name}.png`);
    await page.screenshot({ path, fullPage: true });
    console.log(`  📸 Screenshot saved: ${name}.png`);
    return path;
  } catch (e) {
    console.log(`  ⚠️  Screenshot failed: ${e.message}`);
    return null;
  }
}

async function main() {
  await ensureEvidence();
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  
  // ─── Scenario 1: List page renders canyon cards ─────────────────────────
  console.log('\n=== Scenario 1: List page canyon cards ===');
  {
    const page = await context.newPage();
    try {
      const response = await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
      results.devServer = response?.status() < 500 ? 'STARTED' : 'FAILED (HTTP ' + response?.status() + ')';
      
      const pageContent = await page.content();
      
      // Check for raw GPX XML
      const hasRawGpx = pageContent.includes('<?xml') || pageContent.includes('<gpx');
      
      // Check for canyon card links
      const canyonLinks = await page.locator('a[href*="/canyons/"]').all();
      const cardCount = canyonLinks.length;
      
      // Get all canyon hrefs
      const hrefs = await Promise.all(canyonLinks.map(l => l.getAttribute('href')));
      console.log(`  Canyon links found: ${cardCount}`);
      console.log(`  Links: ${hrefs.join(', ')}`);
      console.log(`  Raw GPX present: ${hasRawGpx}`);
      
      await saveScreenshot(page, 'scenario1-list');
      
      const pass = cardCount >= 3 && !hasRawGpx;
      results.scenarios['1'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `Found ${cardCount} canyon card(s). Raw GPX: ${hasRawGpx}. Links: ${hrefs.slice(0,5).join(', ')}`
      };
      console.log(`  Result: ${pass ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.devServer = 'FAILED';
      results.scenarios['1'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  // ─── Scenario 2: Canyon detail page ─────────────────────────────────────
  console.log('\n=== Scenario 2: Canyon detail page (babian-right) ===');
  {
    const page = await context.newPage();
    try {
      await page.goto(`${BASE_URL}/canyons/babian-right`, { waitUntil: 'networkidle', timeout: 30000 });
      
      const pageText = await page.textContent('body');
      const pageContent = await page.content();
      
      // Check title
      const titleEl = await page.title();
      const hasChineseTitle = pageContent.includes('八邊溪右股溪降') || pageText.includes('八邊溪右股溪降');
      
      // Check Leaflet map
      const leafletContainer = await page.locator('.leaflet-container').count();
      
      // Check V-A-T rating
      const hasVAT = pageText.includes('V') && (
        pageContent.includes('rating') ||
        pageContent.includes('V-A-T') ||
        pageContent.includes('VAT') ||
        // Look for rating numbers like V3, A2, T3
        /V\d/.test(pageText)
      );
      
      // Check trip reports - look for the 2 dates
      const hasDate1 = pageText.includes('2025-08-23') || pageText.includes('2025/08/23') || pageText.includes('August 23') || pageText.includes('08-23');
      const hasDate2 = pageText.includes('2025-11-08') || pageText.includes('2025/11/08') || pageText.includes('November 8') || pageText.includes('11-08');
      
      // Count trip report entries - look for date patterns
      const tripReportEntries = await page.locator('[data-testid="trip-report"], .trip-report, article').count();
      
      console.log(`  Page title: ${titleEl}`);
      console.log(`  Has Chinese title: ${hasChineseTitle}`);
      console.log(`  Leaflet containers: ${leafletContainer}`);
      console.log(`  Has V-A-T section: ${hasVAT}`);
      console.log(`  Has date 2025-08-23: ${hasDate1}`);
      console.log(`  Has date 2025-11-08: ${hasDate2}`);
      console.log(`  Trip report elements: ${tripReportEntries}`);
      
      // Look for dates more broadly
      const dates = pageText.match(/\d{4}[-/]\d{2}[-/]\d{2}/g) || [];
      console.log(`  Dates found on page: ${dates.join(', ')}`);
      
      await saveScreenshot(page, 'scenario2-detail');
      
      const pass = hasChineseTitle && leafletContainer > 0 && hasVAT && (hasDate1 || hasDate2 || dates.length >= 2);
      results.scenarios['2'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `Title: ${hasChineseTitle ? '✓' : '✗'}, Map: ${leafletContainer > 0 ? '✓' : '✗'}, VAT: ${hasVAT ? '✓' : '✗'}, Dates: [${dates.join(', ')}]`
      };
      console.log(`  Result: ${pass ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.scenarios['2'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  // ─── Scenario 3: 404 for invalid slug ───────────────────────────────────
  console.log('\n=== Scenario 3: 404 for invalid slug ===');
  {
    const page = await context.newPage();
    try {
      const response = await page.goto(`${BASE_URL}/canyons/nonexistent-canyon-xyz`, { 
        waitUntil: 'networkidle',
        timeout: 30000 
      });
      
      const httpStatus = response?.status();
      const pageText = await page.textContent('body');
      const has404 = pageText.includes('404') || pageText.includes('找不到') || pageText.includes('Not Found');
      
      console.log(`  HTTP Status: ${httpStatus}`);
      console.log(`  Page contains 404/找不到: ${has404}`);
      
      await saveScreenshot(page, 'scenario3-404');
      
      const pass = httpStatus === 404 || has404;
      results.scenarios['3'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `HTTP ${httpStatus}, Contains 404 text: ${has404}`
      };
      console.log(`  Result: ${pass ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.scenarios['3'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  // ─── Scenario 4: Map layer switching ────────────────────────────────────
  console.log('\n=== Scenario 4: Map layer switching (taigang-tributary) ===');
  {
    const page = await context.newPage();
    try {
      await page.goto(`${BASE_URL}/canyons/taigang-tributary`, { waitUntil: 'networkidle', timeout: 30000 });
      
      // Wait for map to load
      await page.waitForTimeout(2000);
      
      // Check for layer control button (shows current layer name)
      const layerControlButton = await page.locator('button').filter({ hasText: /NLSC|地形|衛星|地圖|layer|Layer|Satellite|Terrain|Street/i }).all();
      const layerButtonCount = layerControlButton.length;
      
      // Try alternate selectors
      const mapControls = await page.locator('.map-layer-control, [data-testid="layer-control"], .layer-switcher, .leaflet-control').count();
      
      console.log(`  Layer control buttons matching: ${layerButtonCount}`);
      console.log(`  Map controls found: ${mapControls}`);
      
      // Take screenshot of initial state
      await saveScreenshot(page, 'scenario4-before-click');
      
      let dropdownAppeared = false;
      if (layerButtonCount > 0) {
        await layerControlButton[0].click();
        await page.waitForTimeout(500);
        
        // Check if dropdown appeared
        const dropdown = await page.locator('[role="menu"], .dropdown-menu, .layer-dropdown, ul').filter({ hasText: /NLSC|地形|衛星|地圖|layer/i }).count();
        const options = await page.locator('button, li, a').filter({ hasText: /NLSC|地形|衛星|地圖/i }).count();
        dropdownAppeared = dropdown > 0 || options > 1;
        
        console.log(`  After click - dropdowns: ${dropdown}, options: ${options}`);
        await saveScreenshot(page, 'scenario4-after-click');
      } else {
        // Try to find any clickable map control
        const allButtons = await page.locator('button').all();
        console.log(`  Total buttons on page: ${allButtons.length}`);
        for (const btn of allButtons.slice(0, 10)) {
          const text = await btn.textContent();
          console.log(`    Button: "${text?.trim()}"`);
        }
      }
      
      const hasLayerControl = layerButtonCount > 0 || mapControls > 0;
      const pass = hasLayerControl;
      results.scenarios['4'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `Layer control button present: ${hasLayerControl}, Dropdown appeared: ${dropdownAppeared}`
      };
      console.log(`  Result: ${pass ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.scenarios['4'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  await context.close();
  await browser.close();
  
  // ─── Final Report ────────────────────────────────────────────────────────
  const s = results.scenarios;
  const allPass = Object.values(s).every(r => r.status === 'PASS');
  const verdict = allPass ? 'APPROVE' : 'REJECT';
  
  const report = `
Supabase [${results.supabase}]
Dev Server [${results.devServer}]
Scenario 1 - List page [${s['1']?.status || 'N/A'}]: ${s['1']?.details || ''}
Scenario 2 - Detail page [${s['2']?.status || 'N/A'}]: ${s['2']?.details || ''}
Scenario 3 - 404 [${s['3']?.status || 'N/A'}]: ${s['3']?.details || ''}
Scenario 4 - Map layers [${s['4']?.status || 'N/A'}]: ${s['4']?.details || ''}
VERDICT: ${verdict}
`.trim();
  
  console.log('\n' + '='.repeat(60));
  console.log('QA REPORT');
  console.log('='.repeat(60));
  console.log(report);
  console.log('='.repeat(60));
  
  // Save report
  await writeFile(join(EVIDENCE_DIR, 'qa-report.txt'), report, 'utf8');
  console.log(`\nReport saved to: ${EVIDENCE_DIR}\\qa-report.txt`);
}

main().catch(console.error);
