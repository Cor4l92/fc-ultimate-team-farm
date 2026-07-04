/**
 * FC Ultimate Team — Rotina Diária Completa (28 DMEs)
 * 
 * Uso com MCP Playwright no Hermes Agent ou qualquer agente AI.
 * 
 * Divisão em 3 batches pra caber no timeout de 120s do run_code_unsafe:
 * - Batch 1: 7 Bronze Diária + 3 Prata Diária (10 DMEs)
 * - Batch 2: 4 Prata Diária + 7 Ouro Nv. Comum Diária (11 DMEs)
 * - Batch 3: 7 Ouro Nv. Raro Diária (7 DMEs)
 */

async function doDME(page, name) {
  const wait = ms => page.waitForTimeout(ms);
  
  await page.locator(`h1:has-text("${name}")`).first().click({ timeout: 15000 });
  await wait(2000);
  
  await page.getByRole('button', { name: 'Construtor inteligente' }).click({ timeout: 15000 });
  await wait(3000);
  
  const enviarBtns = page.locator('button').filter({ hasText: 'Enviar' });
  const count = await enviarBtns.count();
  for (let j = 0; j < count; j++) {
    const txt = await enviarBtns.nth(j).innerText();
    if (txt.trim() === 'Enviar') { await enviarBtns.nth(j).click(); break; }
  }
  await wait(3000);
  
  await page.getByRole('button', { name: 'Receber recompensas' }).click({ timeout: 15000 });
  await wait(2500);
}

async function recover(page) {
  const wait = ms => page.waitForTimeout(ms);
  try { await page.getByRole('button', { name: 'DME' }).click(); await wait(3000); } catch {}
  try { 
    await page.locator('button').filter({ hasText: 'Melhorias' }).first().click(); 
    await wait(2000); 
  } catch {}
}

async function loopDME(page, dmeNames) {
  const results = [];
  
  for (let i = 0; i < dmeNames.length; i++) {
    try {
      await doDME(page, dmeNames[i]);
      results.push(`✅ ${i+1}/${dmeNames.length}: ${dmeNames[i]}`);
    } catch (e) {
      results.push(`❌ ${i+1}/${dmeNames.length}: ${dmeNames[i]} - ${e.message?.substring(0,80)}`);
      await recover(page);
    }
  }
  
  return results.join('\n');
}

// Navegar pra DME > Melhorias antes de começar
async function navigateToDME(page) {
  const wait = ms => page.waitForTimeout(ms);
  await page.getByRole('button', { name: 'DME' }).click();
  await wait(3000);
  try {
    await page.locator('button').filter({ hasText: 'Melhorias' }).first().click();
    await wait(2000);
  } catch {}
}

// === BATCH 1: 7 Bronze + 3 Prata ===
const batch1 = [
  ...Array(7).fill('Melhoria de Bronze Diária'),
  ...Array(3).fill('Melhoria de Prata Diária')
];

// === BATCH 2: 4 Prata + 7 Ouro Comum ===
const batch2 = [
  ...Array(4).fill('Melhoria de Prata Diária'),
  ...Array(7).fill('Melhoria Ouro Nv. Comum Diária')
];

// === BATCH 3: 7 Ouro Raro ===
const batch3 = Array(7).fill('Melhoria Ouro Nv. Raro Diária');

// Uso:
// await navigateToDME(page);
// const r1 = await loopDME(page, batch1);
// const r2 = await loopDME(page, batch2);
// const r3 = await loopDME(page, batch3);
// return [r1, r2, r3].join('\n');
