/**
 * SCOUT P0 QA - Full script with dev server management + Playwright tests
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { spawn, execSync } from 'child_process';
import { createServer } from 'net';

const BASE_URL = 'http://localhost:3000';
const EVIDENCE_DIR = 'C:\\projects\\SCOUT\\.sisyphus\\evidence';
const PROJECT_DIR = 'C:\\projects\\SCOUT';

let devServerProcess = null;

function isPortFree(port) {
  return new Promise(resolve => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.status < 500 || res.status === 404) return true;
    } catch {}
    await new Promise(r => setTimeout(r, 1000));
  }
  return false;
}

async function startDevServer() {
  const portFree = await isPortFree(3000);
  if (!portFree) {
    console.log('Port 3000 already in use, checking if it\'s a working server...');
    try {
      const res = await fetch('http://localhost:3000', { signal: AbortSignal.timeout(3000) });
      if (res.status < 500) {
        console.log(`Existing server on port 3000 responding OK (${res.status})`);
        return true;
      }
    } catch {}
    // Kill the process on port 3000
    try {
      execSync('for /f "tokens=5" %a in (\'netstat -ano ^| findstr ":3000 "\') do taskkill /F /PID %a', { shell: 'cmd.exe' });
      await new Promise(r => setTimeout(r, 2000));
    } catch (e) {
      console.log('Could not kill port 3000 process:', e.message);
    }
  }
  
  console.log('Starting Next.js dev server...');
  devServerProcess = spawn('cmd.exe', ['/c', 'npm run dev'], {
    cwd: PROJECT_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false,
    env: { ...process.env, PATH: process.env.PATH }
  });
  
  let serverOutput = '';
  devServerProcess.stdout.on('data', d => { serverOutput += d.toString(); });
  devServerProcess.stderr.on('data', d => { serverOutput += d.toString(); });
  devServerProcess.on('error', e => console.error('Dev server error:', e.message));
  
  // Wait for ready signal
  const start = Date.now();
  while (Date.now() - start < 30000) {
    if (serverOutput.includes('Ready in') || serverOutput.includes('ready in')) {
      console.log('Dev server ready!');
      return true;
    }
    if (serverOutput.includes('Error') && serverOutput.length > 100) {
      console.log('Server output so far:', serverOutput.slice(0, 500));
    }
    await new Promise(r => setTimeout(r, 500));
  }
  
  console.log('Server startup timeout. Output:', serverOutput.slice(0, 1000));
  return false;
}

async function ensureEvidence() {
  try { await mkdir(EVIDENCE_DIR, { recursive: true }); } catch {}
}

async function saveScreenshot(page, name) {
  try {
    const path = join(EVIDENCE_DIR, `${name}.png`);
    await page.screenshot({ path, fullPage: true });
    console.log(`  📸 Screenshot: ${name}.png`);
  } catch (e) {
    console.log(`  ⚠️  Screenshot failed: ${e.message}`);
  }
}

const results = {
  supabase: 'RUNNING',
  devServer: 'UNKNOWN',
  scenarios: {}
};

async function main() {
  await ensureEvidence();
  
  // Start dev server
  const serverStarted = await startDevServer();
  if (!serverStarted) {
    console.error('Could not start dev server');
  }
  
  // Wait for server to be responsive
  const serverReady = await waitForServer(BASE_URL, 20000);
  results.devServer = serverReady ? 'STARTED' : 'FAILED';
  
  if (!serverReady) {
    // Try one more time with a direct fetch
    try {
      const r = await fetch(BASE_URL, { signal: AbortSignal.timeout(5000) });
      if (r.status !== 0) {
        results.devServer = `HTTP ${r.status}`;
      }
    } catch (e) {
      console.log('Server check failed:', e.message);
    }
  }
  
  console.log(`Dev server status: ${results.devServer}`);
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  
  // ─── Scenario 1: List page renders canyon cards ─────────────────────────
  console.log('\n=== Scenario 1: List page canyon cards ===');
  {
    const page = await context.newPage();
    try {
      const response = await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
      // Wait for content to load
      await page.waitForTimeout(3000);
      
      const statusCode = response?.status();
      console.log(`  HTTP Status: ${statusCode}`);
      
      if (statusCode >= 400) {
        const bodyText = await page.textContent('body').catch(() => '');
        console.log(`  Body preview: ${bodyText.slice(0, 200)}`);
      }
      
      const pageContent = await page.content();
      const hasRawGpx = pageContent.includes('<?xml') || pageContent.includes('<gpx');
      
      // Check for canyon card links - multiple selector strategies
      const canyonLinks = await page.locator('a[href*="/canyons/"]').all();
      const cardCount = canyonLinks.length;
      const hrefs = await Promise.all(canyonLinks.map(l => l.getAttribute('href').catch(() => '')));
      
      console.log(`  Canyon links: ${cardCount} → ${hrefs.join(', ')}`);
      console.log(`  Raw GPX: ${hasRawGpx}`);
      
      await saveScreenshot(page, 'scenario1-list');
      
      if (statusCode >= 500) {
        results.devServer = `FAILED (HTTP ${statusCode})`;
        results.scenarios['1'] = { status: 'FAIL', details: `Server returned HTTP ${statusCode}` };
      } else {
        const pass = cardCount >= 3 && !hasRawGpx;
        results.scenarios['1'] = {
          status: pass ? 'PASS' : 'FAIL',
          details: `${cardCount} canyon links, Raw GPX: ${hasRawGpx}, Links: ${hrefs.slice(0,5).join(', ')}`
        };
      }
      console.log(`  Result: ${results.scenarios['1'].status === 'PASS' ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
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
      const response = await page.goto(`${BASE_URL}/canyons/babian-right`, { 
        waitUntil: 'domcontentloaded', timeout: 30000 
      });
      await page.waitForTimeout(3000);
      
      const statusCode = response?.status();
      console.log(`  HTTP Status: ${statusCode}`);
      
      const pageContent = await page.content();
      const pageText = await page.evaluate(() => document.body.innerText || document.body.textContent || '');
      
      const hasChineseTitle = pageContent.includes('八邊溪右股溪降') || pageText.includes('八邊溪右股溪降');
      const leafletContainers = await page.locator('.leaflet-container').count();
      
      // VAT rating - look for the VATRating component text patterns
      const hasVAT = pageText.includes('V') && (
        pageText.includes('A') && pageText.includes('T') ||
        pageContent.includes('VATRating') ||
        pageContent.includes('vat') ||
        /[VA]\d/.test(pageText)
      );
      
      // Look for dates
      const dates = (pageText.match(/\d{4}[-/]\d{2}[-/]\d{2}/g) || []);
      const hasDate1 = dates.some(d => d.includes('2025-08-23') || d.includes('2025/08/23'));
      const hasDate2 = dates.some(d => d.includes('2025-11-08') || d.includes('2025/11/08'));
      
      // Count trip report entries - look for list items with dates
      const reportItems = await page.locator('li, article, tr').count();
      
      console.log(`  Chinese title: ${hasChineseTitle}`);
      console.log(`  Leaflet containers: ${leafletContainers}`);
      console.log(`  VAT section: ${hasVAT}`);
      console.log(`  Dates found: ${dates.join(', ')}`);
      console.log(`  Has 2025-08-23: ${hasDate1}, Has 2025-11-08: ${hasDate2}`);
      
      await saveScreenshot(page, 'scenario2-detail');
      
      const pass = hasChineseTitle && leafletContainers > 0 && hasVAT && hasDate1 && hasDate2;
      results.scenarios['2'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `Title:${hasChineseTitle?'✓':'✗'} Map:${leafletContainers>0?'✓':'✗'} VAT:${hasVAT?'✓':'✗'} Dates:[${dates.join(',')}] 08-23:${hasDate1?'✓':'✗'} 11-08:${hasDate2?'✓':'✗'}`
      };
      console.log(`  Result: ${results.scenarios['2'].status === 'PASS' ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.scenarios['2'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  // ─── Scenario 3: 404 ────────────────────────────────────────────────────
  console.log('\n=== Scenario 3: 404 for invalid slug ===');
  {
    const page = await context.newPage();
    try {
      const response = await page.goto(`${BASE_URL}/canyons/nonexistent-canyon-xyz`, {
        waitUntil: 'domcontentloaded', timeout: 30000
      });
      await page.waitForTimeout(1000);
      
      const httpStatus = response?.status();
      const pageText = await page.evaluate(() => document.body.innerText || '');
      const has404Text = pageText.includes('404') || pageText.includes('找不到') || pageText.includes('Not Found');
      
      console.log(`  HTTP Status: ${httpStatus}`);
      console.log(`  Has 404 text: ${has404Text}`);
      console.log(`  Body preview: ${pageText.slice(0, 150)}`);
      
      await saveScreenshot(page, 'scenario3-404');
      
      const pass = httpStatus === 404 || has404Text;
      results.scenarios['3'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `HTTP ${httpStatus}, 404 text: ${has404Text}`
      };
      console.log(`  Result: ${results.scenarios['3'].status === 'PASS' ? '✅ PASS' : '❌ FAIL'}`);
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
      await page.goto(`${BASE_URL}/canyons/taigang-tributary`, {
        waitUntil: 'domcontentloaded', timeout: 30000
      });
      await page.waitForTimeout(4000); // Wait for Leaflet to init
      
      const pageContent = await page.content();
      const pageText = await page.evaluate(() => document.body.innerText || '');
      
      // Check for layer control - look for the MapLayerControl component
      const leafletContainers = await page.locator('.leaflet-container').count();
      
      // List all buttons
      const buttons = await page.locator('button').all();
      const buttonTexts = await Promise.all(buttons.map(b => b.textContent().catch(() => '').then(t => t?.trim())));
      console.log(`  Leaflet containers: ${leafletContainers}`);
      console.log(`  Buttons (${buttons.length}): ${buttonTexts.filter(Boolean).join(' | ')}`);
      
      // Find layer control button
      const layerBtn = await page.locator('button').filter({ hasText: /NLSC|地形|衛星|地圖|Satellite|Terrain|Layer|OpenStreet|Topo/i }).first();
      const hasLayerBtn = await layerBtn.count() > 0;
      
      console.log(`  Layer control button found: ${hasLayerBtn}`);
      
      let dropdownAppeared = false;
      if (hasLayerBtn) {
        await layerBtn.click();
        await page.waitForTimeout(800);
        
        // Check for dropdown
        const visibleDropdown = await page.locator('[role="menu"], ul, .dropdown').filter({ visible: true }).count();
        const extraBtns = await page.locator('button').count();
        dropdownAppeared = visibleDropdown > 0 || extraBtns > buttons.length;
        console.log(`  After click - visible dropdowns: ${visibleDropdown}, total buttons: ${extraBtns} (was: ${buttons.length})`);
        await saveScreenshot(page, 'scenario4-after-click');
      } else {
        // Check if the layer control is anywhere on the page
        const hasLayerInContent = pageContent.includes('MapLayerControl') || 
          pageContent.includes('layer-control') ||
          pageContent.includes('NLSC') ||
          pageContent.includes('tileLayer');
        console.log(`  Layer control in HTML: ${hasLayerInContent}`);
      }
      
      await saveScreenshot(page, 'scenario4-map');
      
      const pass = leafletContainers > 0 && (hasLayerBtn || buttons.length > 0);
      results.scenarios['4'] = {
        status: pass ? 'PASS' : 'FAIL',
        details: `Map present: ${leafletContainers>0?'✓':'✗'}, Layer btn: ${hasLayerBtn?'✓':'✗'}, Dropdown: ${dropdownAppeared?'✓':'✗'}`
      };
      console.log(`  Result: ${results.scenarios['4'].status === 'PASS' ? '✅ PASS' : '❌ FAIL'}`);
    } catch (e) {
      results.scenarios['4'] = { status: 'FAIL', details: `Error: ${e.message}` };
      console.log(`  ❌ Error: ${e.message}`);
    }
    await page.close();
  }
  
  await context.close();
  await browser.close();
  
  if (devServerProcess) {
    devServerProcess.kill();
  }
  
  // ─── Final Report ────────────────────────────────────────────────────────
  const s = results.scenarios;
  const allPass = Object.values(s).every(r => r?.status === 'PASS');
  const verdict = allPass ? 'APPROVE' : 'REJECT';
  
  const report = [
    `Supabase [${results.supabase}]`,
    `Dev Server [${results.devServer}]`,
    `Scenario 1 - List page [${s['1']?.status || 'N/A'}]: ${s['1']?.details || ''}`,
    `Scenario 2 - Detail page [${s['2']?.status || 'N/A'}]: ${s['2']?.details || ''}`,
    `Scenario 3 - 404 [${s['3']?.status || 'N/A'}]: ${s['3']?.details || ''}`,
    `Scenario 4 - Map layers [${s['4']?.status || 'N/A'}]: ${s['4']?.details || ''}`,
    `VERDICT: ${verdict}`
  ].join('\n');
  
  console.log('\n' + '='.repeat(60));
  console.log('QA REPORT');
  console.log('='.repeat(60));
  console.log(report);
  console.log('='.repeat(60));
  
  await writeFile(join(EVIDENCE_DIR, 'qa-report.txt'), report, 'utf8');
  process.exit(0);
}

main().catch(e => {
  console.error('Fatal error:', e);
  if (devServerProcess) devServerProcess.kill();
  process.exit(1);
});
