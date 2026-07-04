# 🎮 FC Ultimate Team — Farm Automatizado com AI Agent

Automação completa de DMEs (Desafios de Melhoria de Elenco) no FC Web App usando **MCP Playwright** + **Paletools**.

O agente de IA entende seu pedido em linguagem natural e executa o farm inteiro no navegador — CLI + browser rodando em paralelo.

---

## 📋 O que você precisa

### Pré-requisitos

1. **Hermes Agent** (ou qualquer agente AI com MCP Playwright)
2. **MCP Playwright** configurado no seu agente
3. **Paletools v26+** — bookmarklet ativo no FC Web App
4. **Conta EA** com Ultimate Team ativo

### Contas de serviço (OPCIONAL — só se usar Hermes)

- [OpenRouter](https://openrouter.ai/) — API key pra rodar o LLM
- [Playwright MCP Server](https://github.com/anthropics/playwright-mcp) — automação do navegador

> ⚠️ **NUNCA** exponha suas chaves de API. Use variáveis de ambiente ou arquivos `.env` (que devem estar no `.gitignore`).

---

## 🚀 Setup Passo a Passo

### 1. Instalar o Playwright MCP

```bash
# No Claude Desktop ou agente de sua escolha, adicione o MCP server:
# No Hermes:
hermes mcp add playwright -- npx -y @anthropic-ai/playwright-mcp@latest
```

### 2. Configurar o viewport

O FC Web App funciona melhor em **1280x720**. Configure no seu agente:

```javascript
// No Playwright, antes de navegar:
await page.setViewportSize({ width: 1280, height: 720 });
```

### 3. Abrir o FC Web App

```bash
# Navegue para:
https://www.ea.com/ea-sports-fc/ultimate-team/web-app
```

### 4. Login manual + Paletools

1. Faça login na sua conta EA pelo navegador
2. Abra `https://pale.tools/fifa/paletools.html` em outra aba
3. Clique no bookmarklet "Paletools" (ou ative via script — ver seção [Injeção Automática](#injeção-automática))
4. Volte pro FC Web App — botão "Paletools" deve aparecer na nav

### 5. Rodar o Farm

Pra seu agente AI, basta pedir em linguagem natural:

```
Faz 7 melhoria de bronze diária
Faz 7 melhoria de prata diária
Faz 7 melhoria ouro nv comum diária
Faz 7 melhoria ouro nv raro diária
```

O agente vai executar automaticamente usando MCP Playwright.

---

## 🔄 Fluxo de um DME (como funciona por dentro)

```
1. Clicar no card do DME (h1:has-text("Nome do DME"))
2. Esperar 2 segundos
3. Clicar "Construtor inteligente" (preenche o elenco automaticamente)
4. Esperar 3 segundos
5. Enviar o elenco
6. Esperar 3 segundos
7. Clicar "Receber recompensas"
8. Voltar pra lista → próximo DME
```

Cada DME leva ~10-12 segundos. Um batch de 21 DMEs roda em ~4 minutos.

---

## 📦 Rotina Diária Completa (28 DMEs)

| # | DME | Qtd | Recompensa |
|---|-----|-----|------------|
| 1 | Melhoria de Bronze Diária | 7 | Pacote bronze premium |
| 2 | Melhoria de Prata Diária | 7 | Pacote prata premium |
| 3 | Melhoria Ouro Nv. Comum Diária | 7 | Pacote 11 atletas ouro |
| 4 | Melhoria Ouro Nv. Raro Diária | 7 | Pacote 5 atletas ouro raro |

---

## ♻️ Loop Bronze → Prata → Ouro (Custo Zero)

Um loop infinito que gera fodder usando apenas jogadores do clube:

```
1. Melhoria Bronze → submete bronze → ganha Pacote Prata
2. Melhoria Prata → submete prata → ganha 3 Ouro Comum
3. Melhoria Ouro → submete ouro → ganha 2 Ouro Raro
4. Repetir 🔁
```

Todos são repetíveis ilimitados. Gera ouro raro de nota baixa (77-82), perfeito pra SBCs de Melhoria 5 Atletas 77+.

---

## ⚠️ Pitfalls e Troubleshooting

### 1. Construtor Inteligente trava após ~20+ DMEs

**Sintoma:** O botão "Construtor inteligente" para de responder (timeout 10s+).

**Solução (automática):**
```javascript
// 1. Reload da página
await page.goto('https://www.ea.com/ea-sports-fc/ultimate-team/web-app');
await page.waitForTimeout(12000);

// 2. Re-injetar Paletools (ver Injeção Automática abaixo)
// 3. Navegar DME → Melhorias → retomar
```

### 2. "Enviar" matcha o botão errado

`getByRole('button', { name: 'Enviar' })` pode clicar em "Enviar para o campo" em vez do submit.

**Solução:** Filtrar por innerText exato:
```javascript
const enviarBtns = page.locator('button').filter({ hasText: 'Enviar' });
const count = await enviarBtns.count();
for (let j = 0; j < count; j++) {
  const txt = await enviarBtns.nth(j).innerText();
  if (txt.trim() === 'Enviar') { await enviarBtns.nth(j).click(); break; }
}
```

### 3. h1:has-text() dá strict mode violation

**Solução:** Sempre usar `.first()`:
```javascript
await page.locator('h1:has-text("Melhoria Bronze Diária")').first().click();
```

### 4. Página trava após operações rápidas

**Solução:** Navegar de volta pro FC Web App e reinjetar Paletools.

### 5. Construtor Inteligente não preenche (clube sem jogadores)

O clube esgotou o tipo de jogador necessário. Precisa abrir pacotes na Loja pra repor.

### 6. Itens Não Atribuídos após abrir pacotes

Loop pra limpar:
```javascript
for (let i = 0; i < 100; i++) {
  // Tentar "Envie não duplicado para o clube"
  const enviarBtn = page.locator('button').filter({ hasText: 'Envie não duplicado para o clube' });
  if (await enviarBtn.count() > 0 && await enviarBtn.first().isVisible()) {
    await enviarBtn.first().click(); await page.waitForTimeout(1500); continue;
  }
  // Tentar "Próxima"
  const proximaBtn = page.locator('button').filter({ hasText: 'Próxima' });
  if (await proximaBtn.count() > 0 && await proximaBtn.first().isVisible()) {
    await proximaBtn.first().click(); await page.waitForTimeout(1000); continue;
  }
  // Tentar "Venda rápida" (duplicados)
  const vendaBtn = page.locator('button').filter({ hasText: 'Venda rápida' });
  if (await vendaBtn.count() > 0 && await vendaBtn.first().isVisible()) {
    await vendaBtn.first().click(); await page.waitForTimeout(1000); continue;
  }
  break;
}
```

### 7. evaluate .click() NÃO funciona no React

O FC Web App é SPA React — `element.click()` via `page.evaluate` é ignorado.

**Sempre usar cliques reais do Playwright:**
```javascript
// ✅ CORRETO
await page.locator('h1', { hasText: name }).first().click();

// ❌ ERRADO
await page.evaluate(() => document.querySelector('h1').click());
```

---

## 🛠️ Injeção Automática do Paletools

### Script de Injeção

```javascript
async function injectPaletools(page) {
  const wait = ms => page.waitForTimeout(ms);
  const context = page.context();
  const pages = context.pages();
  
  // 1. Encontrar a aba pale.tools
  const paletoolsPage = pages.find(p => p.url().includes('pale.tools'));
  if (!paletoolsPage) return false;
  
  // 2. Extrair o JS do bookmarklet
  const href = await paletoolsPage.evaluate(() => {
    const link = document.querySelector('a[href^="javascript:"]');
    return link ? link.href : null;
  });
  if (!href) return false;
  
  // 3. Decodificar URL-encoded JS
  const decodedJS = decodeURIComponent(href.replace(/^javascript:/, ''));
  
  // 4. Injetar via script tag
  await page.evaluate((js) => {
    const script = document.createElement('script');
    script.textContent = js;
    document.head.appendChild(script);
  }, decodedJS);
  
  await wait(5000);
  
  // 5. Verificar se ativou
  const ptBtn = page.locator('button').filter({ hasText: 'Paletools' });
  return await ptBtn.count() > 0 && await ptBtn.first().isVisible().catch(() => false);
}
```

### Recovery Completo

```javascript
async function fullRecovery(page) {
  const wait = ms => page.waitForTimeout(ms);
  
  // 1. Reload
  await page.goto('https://www.ea.com/ea-sports-fc/ultimate-team/web-app');
  await wait(12000);
  
  // 2. Verificar Paletools
  const ptBtn = page.locator('button').filter({ hasText: 'Paletools' });
  const hasPT = await ptBtn.count() > 0 && await ptBtn.first().isVisible().catch(() => false);
  
  if (!hasPT) {
    const success = await injectPaletools(page);
    if (!success) return 'RECOVERY FAILED — precisa ativar manualmente';
  }
  
  return 'RECOVERY OK — Paletools ativo!';
}
```

> **Requisito:** A aba `pale.tools` deve estar aberta pra extrair o JS do bookmarklet.

---

## 📁 Estrutura do Projeto

```
fc-ultimate-team-farm/
├── README.md                    # Este arquivo
├── SKILL.md                     # Skill completa pra agentes AI
├── .gitignore                   # Protege seus .env e tokens
├── demo/                        # Screenshots e vídeo do farm em ação
│   ├── screenshot_1_dme_results.png
│   ├── screenshot_2_squad_builder.png
│   ├── screenshot_3_farm_complete.png
│   └── farm_demo.mp4            # Vídeo completo da automação
├── references/
│   ├── paletools-injection.md   # Injeção automática do Paletools
│   ├── dme-mapping.md           # Mapeamento de DMEs e recompensas
│   ├── farm-strategies.md       # Estratégias de farm e odds
│   └── pack-research-sources.md # Fontes de pesquisa de pacotes
└── scripts/
    ├── farm-diario.js           # Script completo da rotina diária
    └── loop-bronze-prata-ouro.js # Loop infinito Bronze→Prata→Ouro
```

---

## 🧠 Como usar com Hermes Agent

### Criar a skill no Hermes

Copie o `SKILL.md` e os arquivos em `references/` para o diretório de skills:

```
~/.hermes/skills/gaming/fc-ultimate-team/
├── SKILL.md
└── references/
    ├── paletools-injection.md
    ├── dme-mapping.md
    └── farm-strategies.md
```

### Exemplo de comando

```
Hermes, faz a rotina diária completa: 7 bronze, 7 prata, 7 ouro comum, 7 ouro raro
```

---

## 🤝 Contribuindo

Issues e PRs são bem-vindos! Se você encontrou um novo pitfall ou melhoria, abre uma issue.

## 📜 Licença

MIT — use, modifique, compartilhe. Só não esquece de dar o 👍

---

Feito com 🤖 por um agente AI e seu humano de confiança.
