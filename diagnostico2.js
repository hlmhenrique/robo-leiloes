// Diagnóstico 2: guarda as respostas completas das APIs de lotes e testa buscas
const { chromium } = require('playwright');
const fs = require('fs');
const PASTA = 'diagnostico2';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const IGNORAR = /sentry|hotjar|facebook|doubleclick|google|nr-data|clarity|rdstation|applicationinsights|wtfismyip|cdn-cgi|stats\./i;
fs.mkdirSync(PASTA, { recursive: true });
const alvo = (u) => (process.env.TESTE ? process.env.TESTE : u);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

async function capturar(browser, nome, url, acao) {
  const resumo = { nome, url, chamadas: [], erro: '' };
  const page = await browser.newPage({ userAgent: UA });
  let n = 0;
  page.on('response', async (r) => {
    try {
      if (!(r.headers()['content-type'] || '').includes('json')) return;
      if (IGNORAR.test(r.url())) return;
      const corpo = await r.text();
      const req = r.request();
      const item = { metodo: req.method(), url: r.url(), pedido: (req.postData() || '').slice(0, 3000), status: r.status(), tamanho: corpo.length };
      if (corpo.length > 150) { n++; item.arquivo = `${nome}_resp${n}.json`; fs.writeFileSync(`${PASTA}/${item.arquivo}`, corpo.slice(0, 400000)); }
      resumo.chamadas.push(item);
    } catch (e) {}
  });
  try {
    await page.goto(alvo(url), { waitUntil: 'networkidle', timeout: 60000 });
    await dormir(3000);
    if (acao) await acao(page);
    fs.writeFileSync(`${PASTA}/${nome}.html`, (await page.content()).slice(0, 250000));
  } catch (e) { resumo.erro = String(e).slice(0, 300); }
  fs.writeFileSync(`${PASTA}/${nome}_resumo.json`, JSON.stringify(resumo, null, 2));
  console.log(nome, resumo.chamadas.length, 'chamadas', resumo.erro);
  await page.close();
}

async function chamadaDireta(browser, nome, url) {
  const ctx = await browser.newContext({ userAgent: UA });
  try {
    const r = await ctx.request.get(url, { timeout: 60000 });
    const corpo = await r.text();
    fs.writeFileSync(`${PASTA}/${nome}.json`, corpo.slice(0, 400000));
    console.log(nome, r.status(), corpo.length);
  } catch (e) { console.log(nome, 'erro', String(e).slice(0, 200)); }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await capturar(browser, 'leilo', 'https://leilo.com.br/leilao/carros/');
  await capturar(browser, 'hoppe', 'https://www.hoppeleiloes.com.br/h/carros-motos?searchType=opened&pageNumber=1&pageSize=30&orderBy=price:desc');
  await capturar(browser, 'hoppe_busca', 'https://www.hoppeleiloes.com.br/', async (page) => {
    const campo = page.locator('input[type="search"], input[placeholder*="uscar" i], input[placeholder*="rocur" i]').first();
    await campo.fill('astra', { timeout: 8000 });
    await campo.press('Enter');
    await dormir(6000);
  });
  await capturar(browser, 'deonizia', 'https://www.deonizialeiloes.com.br/leilao/index/veiculos', async (page) => {
    const link = page.locator('a[href*="/leilao/"]:not([href$="#"]):not([href*="index"])').first();
    await link.click({ timeout: 8000 });
    await dormir(6000);
  });
  await capturar(browser, 'melhor', 'https://www.melhorleiloes.com.br/buscador?busca=astra', async (page) => { await dormir(5000); });
  await chamadaDireta(browser, 'superbid_loja', 'https://offer-query.superbid.net/offers/?filter=stores.id:16194&locale=pt_BR&orderBy=endDate:asc&pageNumber=1&pageSize=100&portalId=[2,15]&requestOrigin=store&searchType=opened&timeZoneId=UTC');
  await chamadaDireta(browser, 'superbid_geral', 'https://offer-query.superbid.net/offers/?locale=pt_BR&orderBy=endDate:asc&pageNumber=1&pageSize=20&portalId=[2,15]&requestOrigin=marketplace&searchType=opened&timeZoneId=UTC');
  await browser.close();
})();
