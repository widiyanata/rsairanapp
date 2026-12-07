const puppeteer = require('./services/whatsapp/node_modules/puppeteer');
const path = require('path');
const fs = require('fs');

const OUTPUT_DIR = path.join(__dirname, 'manual_assets');
const PUBLIC_DIR = path.join(__dirname, 'frontend/ikp-mutu-react/public/manual/manual_assets');
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Pakai: $env:IKP_USER='admin'; $env:IKP_PASS='...'; node capture_screenshots.cjs [06 07 ...]
// Tanpa argumen = ambil semua; dengan argumen = hanya file berawalan nomor tsb.
const ONLY = process.argv.slice(2);
const API = 'http://10.30.0.12:8009';

async function run() {
  if (!process.env.IKP_USER || !process.env.IKP_PASS) {
    console.error('Set IKP_USER dan IKP_PASS (akun mutu/admin) terlebih dahulu.');
    process.exit(1);
  }
  console.log('Launching browser for comprehensive screenshots...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--window-size=1366,850'],
    defaultViewport: { width: 1366, height: 850 }
  });

  const page = await browser.newPage();

  // Tunggu spinner SweetAlert ("Loading") tertutup sebelum memotret
  const shot = async (name) => {
    if (ONLY.length && !ONLY.some((p) => name.startsWith(p))) return;
    await page.waitForFunction(() => !document.querySelector('.swal2-container'), { timeout: 20000 });
    await new Promise(r => setTimeout(r, 400));
    await page.screenshot({ path: path.join(OUTPUT_DIR, name) });
    fs.copyFileSync(path.join(OUTPUT_DIR, name), path.join(PUBLIC_DIR, name));
    console.log('   saved', name);
  };

  try {
    // 1. Login Page
    console.log('1. Capturing Login Page...');
    await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 600));
    await shot('01_login_page.png');

    // Login sungguhan: API butuh token Bearer
    const ok = await page.evaluate(async (api, username, password) => {
      const res = await fetch(api + '/loginMutu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!data.status?.success) return false;
      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('user', JSON.stringify(data.data[0]));
      return true;
    }, API, process.env.IKP_USER, process.env.IKP_PASS);
    if (!ok) throw new Error('Login gagal: periksa IKP_USER / IKP_PASS');

    // 2. Dashboard
    console.log('2. Capturing Dashboard...');
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    await shot('02_dashboard.png');

    // 3. Kronologi List
    console.log('3. Capturing Kronologi List...');
    await page.goto('http://localhost:5173/kronologi', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    await shot('03_kronologi_list.png');

    // 4. Kronologi Form (IKP-1)
    console.log('4. Capturing Kronologi Form (IKP-1)...');
    await page.goto('http://localhost:5173/kronologi/form', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    await shot('04_kronologi_form.png');

    // 5. Grading List (IKP-2)
    console.log('5. Capturing Grading List (IKP-2)...');
    await page.goto('http://localhost:5173/grading', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    await shot('05_grading_list.png');

    // 6. Click first item in Grading to open the form
    console.log('6. Capturing Grading Form Detail (Rincian Kejadian)...');
    try {
      const row = await page.$('.table-minimal tbody tr');
      if (row) {
        await row.click();
        // Tab baru muncul setelah data pasien selesai dimuat
        await page.waitForSelector('.mobile-tabs-container button', { timeout: 20000 });

        // Switch to Tab II. RINCIAN
        const buttons = await page.$$('.mobile-tabs-container button');
        for (const btn of buttons) {
          const text = await page.evaluate(el => el.textContent, btn);
          if (text && text.includes('RINCIAN')) {
            await btn.click();
            break;
          }
        }
        // Sorot matriks grading: scroll ke label "Grading Risiko" (judul panduan + matriks + hasil)
        await page.evaluate(() => {
          const d = document.querySelector('#formInsiden details');
          (d?.previousElementSibling || d)?.scrollIntoView({ block: 'start' });
        });
        await new Promise(r => setTimeout(r, 800));
        await shot('06_grading_rincian.png');
        await page.evaluate(() => window.scrollTo(0, 0));

        // Switch to Tab TTD & VERIFIKASI
        console.log('7. Capturing Grading Tab TTD & Verifikasi...');
        for (const btn of buttons) {
          const text = await page.evaluate(el => el.textContent, btn);
          if (text && text.includes('TTD & VERIFIKASI')) {
            await btn.click();
            break;
          }
        }
        await new Promise(r => setTimeout(r, 800));
        await shot('07_grading_verifikasi_kasie.png');
      }
    } catch (e) {
      console.warn('Could not click grading row:', e.message);
    }

    // 8. Investigasi Mutu (IKP-3)
    console.log('8. Capturing Investigasi Mutu (IKP-3)...');
    await page.goto('http://localhost:5173/investigasi', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1200));
    // Click first item in table if present
    try {
      const invRow = await page.$('table tbody tr');
      if (invRow) {
        await invRow.click();
        await new Promise(r => setTimeout(r, 1000));
      }
    } catch (e) {}
    await shot('08_investigasi_mutu.png');

    // 9. Profile Page
    console.log('9. Capturing Profile & WhatsApp Settings...');
    await page.goto('http://localhost:5173/profile', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await shot('09_profile_page.png');

    console.log('All detailed screenshots captured successfully!');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

run();
