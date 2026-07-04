/**
 * FC Ultimate Team — Loop Bronze → Prata → Ouro (Custo Zero)
 * 
 * Loop infinito que gera fodder usando apenas jogadores do clube.
 * Todos os DMEs são repetíveis ilimitados.
 * 
 * Fluxo:
 * 1. Melhoria Bronze → submete bronze → ganha Pacote Prata
 * 2. Melhoria Prata → submete prata → ganha 3 Ouro Comum
 * 3. Melhoria Ouro → submete ouro → ganha 2 Ouro Raro
 * 4. Repetir 🔁
 * 
 * Gera ouro raro de nota baixa (77-82), perfeito pra:
 * - Melhoria 5 Atletas 77+ (9 jogadores ouro, qualquer nota)
 * - Melhoria de Estoque (15 comum + 25 raro 80-)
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

/**
 * Loop Bronze → Prata → Ouro
 * @param {Page} page - Playwright page
 * @param {number} cycles - quantos ciclos completos (cada ciclo = 1 bronze + 1 prata + 1 ouro)
 */
async function loopBronzePrataOuro(page, cycles = 10) {
  const wait = ms => page.waitForTimeout(ms);
  let ok = 0;
  
  // Navegar pra DME > Melhorias
  await page.getByRole('button', { name: 'DME' }).click();
  await wait(3000);
  try {
    await page.locator('button').filter({ hasText: 'Melhorias' }).first().click();
    await wait(2000);
  } catch {}
  
  for (let i = 0; i < cycles; i++) {
    const seq = ['Melhoria Bronze', 'Melhoria Prata', 'Melhoria Ouro'];
    
    for (const name of seq) {
      try {
        await doDME(page, name);
        ok++;
      } catch (e) {
        // Recovery
        try { await page.getByRole('button', { name: 'DME' }).click(); await wait(2000); } catch {}
        try { 
          await page.locator('button').filter({ hasText: 'Melhorias' }).first().click(); 
          await wait(2000); 
        } catch {}
      }
    }
  }
  
  return `Loop Bronze→Prata→Ouro: ${ok}/${cycles * 3} DMEs completados`;
}

// Uso:
// await loopBronzePrataOuro(page, 10); // 10 ciclos = 30 DMEs
