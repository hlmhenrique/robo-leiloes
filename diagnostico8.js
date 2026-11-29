// Diagnóstico 8: olha a página pública de busca dos sites Suporte Leilões (lista de lotes com foto/valor?) e o robots.txt
const fs = require('fs');
const PASTA = 'diagnostico8';
fs.mkdirSync(PASTA, { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '_').slice(0, 70);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
async function pegar(url) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
  try { const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal }); return { status: r.status, html: (await r.text()).slice(0, 250000) }; }
  catch (e) { return { status: 0, html: '', erro: String(e.message).slice(0, 60) }; }
  finally { clearTimeout(t); }
}
(async () => {
  const linhas = fs.readFileSync('diagnostico3/sites.csv', 'utf8').split(/\r?\n/).slice(1).map((l) => l.replace(/^"|"$/g, '').split('","')).filter((c) => c[2] === 'Suporte Leilões' && c[1] === '200');
  const resumo = [`Sites Suporte Leilões abertos no diagnóstico 3: ${linhas.length}`];
  const amostra = linhas.slice(0, 6).map((c) => c[0]);
  for (const dom of amostra) {
    const base = 'https://' + dom;
    const robots = await pegar(base + '/robots.txt');
    fs.writeFileSync(`${PASTA}/${slug(dom)}__robots.txt`, robots.html.slice(0, 3000));
    resumo.push(`\n${dom} | robots.txt ${robots.status} | ${robots.html.replace(/\s+/g, ' ').slice(0, 200)}`);
    for (const [nome, caminho] of [['busca1', '/buscador?tipo=todos'], ['busca2', '/buscador?tipo=todos&page=2'], ['busca_veic', '/buscador?busca=carro']]) {
      const r = await pegar(base + caminho);
      fs.writeFileSync(`${PASTA}/${slug(dom)}__${nome}.html`, r.html);
      const cards = (r.html.match(/<article/g) || []).length;
      const lotes = new Set((r.html.match(/href="[^"]*\/lote\/\d+[^"]*"/g) || []));
      resumo.push(`  ${nome} ${caminho}: status ${r.status}, ${cards} cartões, ${lotes.size} links de lote, ${r.html.length} bytes`);
      await dormir(700);
    }
  }
  fs.writeFileSync(PASTA + '/resumo.txt', resumo.join('\n'));
  console.log(resumo.join('\n'));
})();
