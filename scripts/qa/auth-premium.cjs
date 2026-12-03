/** Authentication UI checks. Real email sign-in is optional; never completes a registration. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.AUTH_QA_WEB || 'http://localhost:8094';
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const out = path.resolve('artifacts/auth-premium'); fs.mkdirSync(out, { recursive: true });
const checks = [], errors = []; let browser;
(async () => {
 browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
 const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
 const page = await context.newPage();
 page.on('pageerror', e => errors.push(e.message));
 page.on('console', m => { if (m.type() === 'error' && /non-boolean|Invalid hook|Maximum update|Each child/.test(m.text())) errors.push(m.text()); });
 const button = name => page.getByRole('button', { name, exact: true });
 const ready = async route => { await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 120000 }); await page.getByTestId('session-restoring').waitFor({ state: 'hidden' }); };
 const capture = async name => { await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' }); };
 await ready('/'); await page.getByTestId('continue-phone').waitFor(); await capture('welcome');
 await page.getByTestId('continue-phone').click(); await page.getByTestId('phone-input').fill('123'); await page.getByTestId('identifier-submit').click(); await page.getByText('Enter a valid Myanmar mobile phone number.', { exact: true }).waitFor();
 checks.push('Phone validation remains actionable without requesting an SMS');
 await page.getByTestId('auth-help').click(); await button('Got it').click();
 await button('Use your existing email account').click(); await page.getByTestId('email-input').fill('invalid'); await page.getByTestId('identifier-submit').click(); await page.getByText('Enter a valid email address.', { exact: true }).waitFor();
 await button('New to ZAWANA? Create account').click();await page.getByRole('heading',{name:'Join the club.',exact:true}).waitFor();await page.getByTestId('email-input').waitFor();await button('Already a member? Sign in').click();await page.getByTestId('email-input').waitFor();
 checks.push('Help, phone/email switching, email validation and sign-in/sign-up switching preserve the selected channel');
 if (process.env.MOBILE_QA_EMAIL && process.env.MOBILE_QA_PASSWORD) {
  await page.getByTestId('email-input').fill(process.env.MOBILE_QA_EMAIL); await page.getByTestId('identifier-submit').click(); await page.getByTestId('sign-in-password').waitFor();
  const input = page.getByTestId('sign-in-password'); await input.fill('Visibility-check-only1!'); assert.equal(await input.evaluate(el => el.type), 'password');
  await page.getByTestId('sign-in-password-visibility').click(); assert.equal(await input.evaluate(el => el.type), 'text'); await page.getByTestId('sign-in-password-visibility').click(); assert.equal(await input.evaluate(el => el.type), 'password'); await input.fill(process.env.MOBILE_QA_PASSWORD);
  const remember = page.getByRole('checkbox', { name: 'Remember this device' }); await remember.click(); 
  let count = 0; page.on('request', r => { if (r.url().endsWith('/auth/mobile/email-login') && r.method() === 'POST') count++; });
  const login = page.waitForResponse(r => r.url().endsWith('/auth/mobile/email-login') && r.request().method() === 'POST');
  await page.getByTestId('password-submit').dblclick(); const response = await login; assert.equal(response.status(), 200); assert.equal(response.request().postDataJSON().remember, false); const session = await response.json();
  try { await page.getByRole('tab', { name: 'Home', exact: true }).waitFor(); assert.equal(count, 1); checks.push('Real localhost email sign-in, password visibility, remember toggle and duplicate-tap protection passed'); }
  finally { await fetch('http://localhost:8000/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: session.refreshToken }) }); }
 }
 await context.close();
 const visual = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
 const p = await visual.newPage(); p.on('pageerror', e => errors.push(e.message));
 const go = async route => { await p.goto(origin + route, { waitUntil: 'networkidle', timeout: 120000 }); await p.getByTestId('session-restoring').waitFor({ state: 'hidden' }); };
 for (const [route, name, primary] of [['/sign-in','phone','identifier-submit'],['/sign-up','sign-up','identifier-submit'],['/verify','otp','verify-submit'],['/profile-setup','profile','profile-continue'],['/create-account','details','account-continue'],['/set-password','new-password','create-account-submit'],['/password','password','password-submit'],['/recover','recovery',null]]) {
  await p.setViewportSize({ width: 390, height: 844 }); await go(route); await p.screenshot({ path: path.join(out,name+'.png'), animations:'disabled' });
  if(route==='/verify'){ assert.equal(await p.getByTestId('verify-submit').isDisabled(),true); assert.equal(await p.getByRole('button',{name:'Call Me Instead'}).count(),0); }
  if(route==='/profile-setup'){ const interest=p.getByRole('checkbox',{name:'Badminton',exact:true});await interest.click();assert.equal(await interest.getAttribute('aria-checked'),'true');await interest.click();assert.equal(await interest.getAttribute('aria-checked'),'false');const choose=p.waitForEvent('filechooser');await p.getByRole('button',{name:'Add profile photo',exact:true}).click();await(await choose).setFiles(path.resolve('assets/brand/android/icon.png'));await p.getByRole('button',{name:'Add profile photo',exact:true}).locator('img').waitFor();checks.push('Optional profile photo picker renders the selected local image without creating an account'); }
  if(route==='/set-password'){await p.getByTestId('new-password').fill('ClubPass1!');await p.getByText('At least 8 characters ✓',{exact:true}).waitFor();await p.getByText('Include letters and numbers ✓',{exact:true}).waitFor();}
  await p.setViewportSize({width:320,height:568}); assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  if(primary){const b=await p.getByTestId(primary).boundingBox();assert(b&&b.y>=0&&b.y+b.height<=568,`${route} primary action must remain in viewport`);}
  await p.screenshot({path:path.join(out,name+'-320.png'),animations:'disabled'});
 }
 checks.push('All auth screens render at 390/320 pixels; primary actions stay visible at 320×568; profile selections and password rules respond');
 await go('/password');await p.setViewportSize({width:320,height:420});await p.getByTestId('sign-in-password').focus();let box=await p.getByTestId('password-submit').boundingBox();assert(box.y+box.height<=420);await p.screenshot({path:path.join(out,'password-short-viewport.png'),animations:'disabled'});
 checks.push('Password action remains visible in a keyboard-sized viewport; native IME verification is separate');
 await visual.close();assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({checks,errors,liveSms:'Requires native Firebase verification; no web SMS bypass added'},null,2));console.log(JSON.stringify({checks,errors}));await browser.close();
})().catch(async e=>{console.error(e.message);if(browser){for(const c of browser.contexts())for(const p of c.pages()){await p.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error((await p.locator('body').innerText()).slice(-1200));}await browser.close();}process.exitCode=1});
