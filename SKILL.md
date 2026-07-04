---
name: fc-ultimate-team
description: Automação de DMEs e pacotes no FC Ultimate Team Web App usando Paletools + MCP Playwright
category: gaming
tags: [fc, fifa, ultimate-team, paletools, dme, automation]
version: 1.0.0
---

# FC Ultimate Team - Automação DME & Pacotes

Automação completa do FC Web App via MCP Playwright com Paletools v26+.

## Pré-requisitos

1. **Usuário logado** — abre o navegador, loga na EA, ativa Paletools, deixa na aba de Favoritos
2. **MCP Playwright** — ferramentas `mcp_playwright_browser_*`
3. **URL:** `https://www.ea.com/ea-sports-fc/ultimate-team/web-app`

## ⚠️ PITFALLS CRÍTICOS

### 0. Strict mode violation em h1:has-text() — usar .first()

Quando a página tem múltiplos `h1` com o mesmo texto, `page.locator('h1:has-text("...")')` dá erro strict mode violation.

**SOLUÇÃO:** Sempre usar `.first()`:
```javascript
await page.locator('h1:has-text("Melhoria Bronze Diária")').first().click();
```

### 1. Botão "Enviar" — NÃO usar getByRole com nome substring

`page.getByRole('button', { name: 'Enviar' })` matcha "Enviar para o campo" PRIMEIRO.

**SOLUÇÃO:** Filtrar por innerText exato:
```javascript
const enviarBtns = page.locator('button').filter({ hasText: 'Enviar' });
const count = await enviarBtns.count();
for (let j = 0; j < count; j++) {
  const txt = await enviarBtns.nth(j).innerText();
  if (txt.trim() === 'Enviar') { await enviarBtns.nth(j).click(); break; }
}
```

### 2. Página trava após operações rápidas

O FC Web App é uma SPA React que trava após ~10-15 cliques rápidos.

**SOLUÇÃO:** Navegar de volta e reinjetar Paletools (ver Recovery Protocol).

### 3. evaluate .click() NÃO FUNCIONA no React

**Sempre usar cliques reais do Playwright:**
```javascript
// ✅ CORRETO
await page.locator('h1', { hasText: name }).first().click({timeout: 15000});

// ❌ ERRADO
await page.evaluate(() => { document.querySelector('h1').click(); });
```

### 4. run_code_unsafe tem timeout de 120s

Cada DME leva ~10-12s. Máximo recomendado: **10 DMEs por chamada**. Para 28+, dividir em 3 batches.

### 5. Refs são dinâmicos — sempre snapshot antes de clicar

### 6. Recovery após falha

```javascript
async function recover() {
  try { await page.getByRole('button', { name: 'DME' }).click(); await page.waitForTimeout(3000); } catch {}
  try { 
    await page.locator('button').filter({ hasText: 'Melhorias' }).first().click(); 
    await page.waitForTimeout(2000); 
  } catch {}
}
```

### 7. Construtor Inteligente trava após ~20+ DMEs

**SOLUÇÃO:** Reload → reinjetar Paletools → retomar (ver Recovery Protocol).

### 8. Construtor Inteligente falha sem jogadores do tipo necessário

Se o clube não tem jogadores do tipo exigido, precisa abrir pacotes na Loja pra repor.

### 9. NÃO usar browser_close

`mcp_playwright_browser_close` fecha a aba e perde todo o estado.

### 10. Navegar entre seções: SEMPRE voltar do DME antes

Clicar nav dentro de um DME aberto é ignorado. Clicar botão voltar primeiro.

### 11. SBCs com sub-desafios

Alguns SBCs têm múltiplos sub-desafios internos — precisa completar todos individualmente.

### 12. Itens Não Atribuídos após abrir pacotes

Usar "Envie não duplicado para o clube" em loop até acabar.

### 13. refs mudam após select_option

Sempre fazer `browser_snapshot` novo depois de qualquer `select_option`.

---

## Fluxo DME

```
1. Clicar no card do DME (h1:has-text("Nome do DME"))
2. Esperar 2s
3. Clicar "Construtor inteligente"
4. Esperar 3s
5. Enviar (filtro por innerText)
6. Esperar 3s
7. Clicar "Receber recompensas"
8. Esperar 2s → volta pra lista
9. Repetir
```

### Navegação inicial

```
1. Clicar "DME" na nav lateral
2. Esperar 3s
3. Aba "Favoritos" já ativa
4. Pronto pra começar
```

---

## Código Base (pronto pra usar)

```javascript
async function doDME(page, name) {
  const wait = ms => page.waitForTimeout(ms);
  
  // 1. Clicar no card
  await page.locator(`h1:has-text("${name}")`).first().click({ timeout: 15000 });
  await wait(2000);
  
  // 2. Construtor inteligente
  await page.getByRole('button', { name: 'Construtor inteligente' }).click({ timeout: 15000 });
  await wait(3000);
  
  // 3. Enviar (filtro por innerText)
  const enviarBtns = page.locator('button').filter({ hasText: 'Enviar' });
  const count = await enviarBtns.count();
  for (let j = 0; j < count; j++) {
    const txt = await enviarBtns.nth(j).innerText();
    if (txt.trim() === 'Enviar') { await enviarBtns.nth(j).click(); break; }
  }
  await wait(3000);
  
  // 4. Receber recompensas
  await page.getByRole('button', { name: 'Receber recompensas' }).click({ timeout: 15000 });
  await wait(2500);
}

async function loopDME(page, dmeName, total) {
  const wait = ms => page.waitForTimeout(ms);
  let ok = 0;
  
  for (let i = 1; i <= total; i++) {
    try {
      await doDME(page, dmeName);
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
  return `${dmeName}: ${ok}/${total}`;
}
```

---

## Rotina Diária (28 DMEs — 2 batches)

### Batch 1 (10 DMEs):
```javascript
const batch1 = [
  ...Array(7).fill('Melhoria de Bronze Diária'),
  ...Array(3).fill('Melhoria de Prata Diária')
];
```

### Batch 2 (11 DMEs):
```javascript
const batch2 = [
  ...Array(4).fill('Melhoria de Prata Diária'),
  ...Array(7).fill('Melhoria Ouro Nv. Comum Diária')
];
```

### Batch 3 (7 DMEs):
```javascript
// Melhoria Ouro Nv. Raro Diária × 7
```

---

## Loop Bronze → Prata → Ouro (Custo Zero)

```
1. Melhoria Bronze → submete bronze → ganha Pacote Prata
2. Melhoria Prata → submete prata → ganha 3 Ouro Comum
3. Melhoria Ouro → submete ouro → ganha 2 Ouro Raro
4. Repetir 🔁
```

Todos repetíveis ilimitados. Gera ouro raro 77-82.

---

## Fluxo Pacotes (Paletools)

```
1. Clicar "Loja" na nav → Esperar 10s
2. Clicar "Pacotes" → Esperar 8s
3. Selecionar tipo de mochila no combobox
4. Esperar 3s — botão "Open Packs" aparece
5. Clicar "Open Packs"
6. Dialog: Velocidade "Rápido", preencher quantidade
7. Clicar "OK"
8. Esperar ~5s × N pacotes
9. Modal resultado → "OK"
10. PODE cair em "Não Atribuídos" → usar fluxo de limpeza
```

---

## Mapeamento de Botões

### Navegação
| Botão | Tipo |
|-------|------|
| `DME` | nav button |
| `Loja` | nav button |
| `Favoritos` | tab button |

### DME
| Botão | Clique funciona com |
|-------|---------------------|
| Card do DME | `h1:has-text("Nome")` |
| `Construtor inteligente` | getByRole ✓ |
| `Enviar` | innerText filter |
| `Receber recompensas` | getByRole ✓ |

---

## Recovery Protocol (Automático)

Quando a página trava/buga e o Paletools some:

1. Reload da página
2. Esperar 12 segundos
3. Re-injetar Paletools via bookmarklet injection
4. Verificar botão "Paletools" na nav
5. Navegar DME → Melhorias → retomar

Código completo da injeção: ver `references/paletools-injection.md`

---

## Paletools v26+ — Notas

- Compatível com FC 26 Ultimate Team Web App
- Bookmarklet disponível em `https://pale.tools/fifa/paletools.html`
- Features: Construtor Inteligente, Open Packs, filtros de mochila
- Injeção automática via Playwright (sem intervenção manual)

---

## Notas

- FC Ultimate Team = projeto pessoal (não profissional)
- Tags: #gaming #fc26 #paletools #automation
