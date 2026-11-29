// Diagnóstico 9: Leilão Pro (Biasi/Bidgo) por HTTP simples (sem navegador): categoria veículos, lista de leilão, página de lote
const fs = require('fs');
const PASTA = 'diagnostico9';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '_').slice(0, 80);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function pegar(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 25000);
  try { const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal }); return { status: r.status, html: (await r.text()).slice(0, 400000) }; }
  catch (e) { return { status: 0, html: '', erro: String(e.message).slice(0, 60) }; }
  finally { clearTimeout(t); }
}
(async () => {
  const linhas = fs.readFileSync('diagnostico3/sites.csv', 'utf8').split(/\r?\n/).slice(1).map((l) => l.replace(/^"|"$/g, '').split('","')).filter((c) => /Leilão Pro/.test(c[2]) && c[1] === '200');
  const resumo = [`Sites Leilão Pro abertos: ${linhas.length}`];
  const amostra = linhas.slice(0, 8).map((c) => c[0]);
  for (const dom of amostra) {
    const base = 'https://www.' + dom.replace(/^www\./, '');
    resumo.push(`\n=== ${dom}`);
    const casos = [['home', '/'], ['veiculos', '/leilao/lotes/veiculos'], ['veiculos_p2', '/leilao/lotes/veiculos?page=2'], ['proximos', '/leilao/proximos'], ['venda_direta', '/venda-direta']];
    let htmlHome = '', htmlVeic = '';
    for (const [nome, caminho] of casos) {
      const r = await pegar(base + caminho);
      fs.writeFileSync(`${PASTA}/${slug(dom)}__${nome}.html`, r.html);
      const lotes = new Set(r.html.match(/\/leilao\/[^"'\s<>]+\/lote_id\/\d+/g) || []);
      const bens = new Set(r.html.match(/\/venda-direta\/bem_id\/\d+/g) || []);
      resumo.push(`  ${nome}: status ${r.status}${r.erro ? ' ' + r.erro : ''}, ${r.html.length} bytes, ${lotes.size} lotes, ${bens.size} bens venda direta`);
      if (nome === 'home') htmlHome = r.html; if (nome === 'veiculos') htmlVeic = r.html;
      await dormir(800);
    }
    const html = htmlVeic || htmlHome;
    const lote = (html.match(/\/leilao\/[^"'\s<>]+\/lote_id\/\d+/) || [])[0];
    if (lote) { const r = await pegar(base + lote); fs.writeFileSync(`${PASTA}/${slug(dom)}__lote.html`, r.html); resumo.push(`  lote ${lote}: status ${r.status}, ${r.html.length} bytes`); await dormir(800); }
    const sl = ((htmlHome.match(/\/leilao\/([^\/"'\s<>]+)\/lotes\/card/) || [])[1]);
    if (sl) { const r = await pegar(`${base}/leilao/${sl}/lotes/card`); fs.writeFileSync(`${PASTA}/${slug(dom)}__leilao_card.html`, r.html); const n = new Set(r.html.match(/\/lote_id\/\d+/g) || []).size; resumo.push(`  leilao ${sl}/lotes/card: status ${r.status}, ${r.html.length} bytes, ${n} lotes`); await dormir(800); }
  }
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
