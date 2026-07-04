# Paletools Auto-Injection via Playwright

## How It Works

The Paletools bookmarklet at `https://pale.tools/fifa/paletools.html` is a `javascript:` URL (~978KB) that injects the full Paletools script into the current page. By extracting this JS and injecting it via a `<script>` tag, we can automate the activation without user intervention.

## Prerequisites

- A tab open at `https://pale.tools/fifa/paletools.html` (the source of the bookmarklet)
- The FC Web App tab loaded at `https://www.ea.com/ea-sports-fc/ultimate-team/web-app/`

## Full Injection Script

```javascript
async function injectPaletools(page) {
  const wait = ms => page.waitForTimeout(ms);
  const context = page.context();
  const pages = context.pages();
  
  // 1. Find the Paletools page
  const paletoolsPage = pages.find(p => p.url().includes('pale.tools'));
  if (!paletoolsPage) return false;
  
  // 2. Extract the bookmarklet JS
  const href = await paletoolsPage.evaluate(() => {
    const link = document.querySelector('a[href^="javascript:"]');
    return link ? link.href : null;
  });
  if (!href) return false;
  
  // 3. Decode URL-encoded JS
  const decodedJS = decodeURIComponent(href.replace(/^javascript:/, ''));
  
  // 4. Inject via script tag
  await page.evaluate((js) => {
    const script = document.createElement('script');
    script.textContent = js;
    document.head.appendChild(script);
  }, decodedJS);
  
  await wait(5000);
  
  // 5. Verify
  const ptBtn = page.locator('button').filter({ hasText: 'Paletools' });
  return await ptBtn.count() > 0 && await ptBtn.first().isVisible().catch(() => false);
}
```

## Complete Recovery Flow

When the site crashes/bugs and Paletools disappears:

```javascript
async function fullRecovery(page) {
  const wait = ms => page.waitForTimeout(ms);
  
  // 1. Reload the page
  await page.goto('https://www.ea.com/ea-sports-fc/ultimate-team/web-app');
  await wait(12000);
  
  // 2. Check if Paletools is already loaded
  const ptBtn = page.locator('button').filter({ hasText: 'Paletools' });
  const hasPT = await ptBtn.count() > 0 && await ptBtn.first().isVisible().catch(() => false);
  
  if (!hasPT) {
    const success = await injectPaletools(page);
    if (!success) return 'RECOVERY FAILED - need manual activation';
  }
  
  return 'RECOVERY OK - Paletools active!';
}
```

## Pitfalls

1. **Tab order matters**: After `run_code_unsafe`, the `page` variable points to whichever tab was last active. If you were on the Paletools page, switch back to the FC tab first.

2. **Injection doesn't survive page reloads**: If the page reloads, injected Paletools is lost and must be re-injected.

3. **Paletools tab must stay open**: The extraction reads the `href` from the Paletools page DOM. If that tab is closed, you can't extract the JS.

4. **Features may not initialize immediately**: After injection, some Paletools features require navigating to the relevant section first. The DME "Construtor inteligente" only appears inside a challenge, not on the list view.
