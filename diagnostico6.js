// Diagnóstico 6: descobre por que o Leilotech respondeu "forbidden" (guarda o pedido completo que o navegador faz)
const { chromium } = require('playwright');
const fs = require('fs');
const PASTA = 'diagnostico6';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const resumo = [];
const MIN = `query ($page: Int = 1, $perPage: Int) { leiloesHome(page: $page, perPage: $perPage) { items { id slug title status tipo startsAt coverImageUrl location { city uf } comitente { nome } pracas { ordem data realizado } lotesCount primaryLote { id slug titulo avaliacao coverImageUrl valores } } pagination { currentPage lastPage total hasMore } } }`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ userAgent: UA });
  const page = await ctx.newPage();
  const pedidos = [];
  page.on('request', (r) => { if (/graphql/.test(r.url())) pedidos.push({ url: r.url(), metodo: r.method(), cabecalhos: r.headers(), corpo: r.postData() || '' }); });
  try { await page.goto('https://arrematabem.com.br/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await dormir(10000); } catch (e) { resumo.push('erro ao abrir: ' + String(e).slice(0, 150)); }
  fs.writeFileSync(PASTA + '/pedidos.json', JSON.stringify(pedidos, null, 1));
  resumo.push(`pedidos graphql capturados: ${pedidos.length}`);
  pedidos.forEach((p, i) => resumo.push(`  #${i + 1} ${p.metodo} ${p.url} corpo ${p.corpo.length} bytes, cabeçalhos: ${Object.keys(p.cabecalhos).join(',')}`));

  // teste 1: minha consulta, dentro do navegador (com os cookies/cabeçalhos dele)
  try {
    const r1 = await page.evaluate(async (q) => {
      const resp = await fetch('/go/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operationName: null, query: q, variables: { page: 1, perPage: 5 } }) });
      return { status: resp.status, corpo: (await resp.text()).slice(0, 600) };
    }, MIN);
    resumo.push(`TESTE 1 (minha consulta, dentro do navegador): ${r1.status} ${r1.corpo.slice(0, 300)}`);
    fs.writeFileSync(PASTA + '/teste1.json', JSON.stringify(r1));
  } catch (e) { resumo.push('TESTE 1 erro ' + String(e).slice(0, 150)); }

  // teste 2: repetir EXATAMENTE o pedido do navegador, de fora (como o robô faria)
  const home = pedidos.find((p) => /HomeBootstrap/.test(p.corpo));
  if (home) {
    try {
      const h = { ...home.cabecalhos }; delete h['content-length']; delete h.host;
      const r2 = await fetch(home.url, { method: 'POST', headers: h, body: home.corpo });
      resumo.push(`TESTE 2 (mesmo pedido, de fora, com os mesmos cabeçalhos): ${r2.status} ${(await r2.text()).slice(0, 200)}`);
    } catch (e) { resumo.push('TESTE 2 erro ' + String(e).slice(0, 150)); }
    try {
      const r3 = await fetch(home.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': UA }, body: home.corpo });
      resumo.push(`TESTE 3 (mesmo texto da consulta, só com cabeçalhos simples): ${r3.status} ${(await r3.text()).slice(0, 200)}`);
    } catch (e) { resumo.push('TESTE 3 erro ' + String(e).slice(0, 150)); }
  } else resumo.push('pedido HomeBootstrap não encontrado');
  await browser.close();
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
