// Diagnóstico 3: visita a página principal de cada site da lista e descobre qual plataforma ele usa
const fs = require('fs');
const PASTA = 'diagnostico3';
fs.mkdirSync(PASTA + '/amostras', { recursive: true });
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const urls = fs.readFileSync('sites.txt', 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

const PLATAFORMAS = [
  ['Superbid (loja)', /offer-query\.superbid|superbid\.net|s4bdigital|sbwebservices/i],
  ['Leilotech', /v2-seo-snapshot|leilotech/i],
  ['Suporte Leilões', /suporteleiloes/i],
  ['Leilo', /leilo\.com\.br/i],
  ['Leilões Judiciais / Deonizia', /leiloesjudiciais\.com\.br|deonizia/i],
  ['Leilões BR', /leiloesbr/i],
  ['Vip Leilões', /vipleiloes/i],
  ['Sold', /sold\.com\.br/i],
  ['Lance no Leilão', /lancenoleilao/i],
  ['Mega Leilões', /megaleiloes/i],
  ['Zukerman', /zukerman/i],
  ['Freitas Leiloeiro', /freitasleiloeiro/i],
  ['Biasi/Bidgo/Leilão Pro', /leilaopro|bidgo|biasileiloes/i],
];
const slug = (s) => s.replace(/[^a-z0-9]+/gi, '_').slice(0, 60);
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

async function visitar(url) {
  const r = { url, dominio: host(url), status: '', final: '', plataforma: 'não identificada', hosts: [], titulo: '', tamanho: 0, erro: '', html: '' };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal });
    r.status = resp.status;
    r.final = resp.url;
    const html = (await resp.text()).slice(0, 400000);
    r.tamanho = html.length;
    r.html = html.slice(0, 70000);
    r.titulo = ((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    const achados = PLATAFORMAS.filter(([, re]) => re.test(html) || re.test(r.final)).map(([n]) => n);
    if (achados.length) r.plataforma = achados[0];
    else if (resp.status === 403 || resp.status === 503 || /cloudflare|attention required|just a moment/i.test(html.slice(0, 5000))) r.plataforma = 'bloqueado (Cloudflare/anti-robô)';
    else if (resp.status >= 400) r.plataforma = 'site com erro (' + resp.status + ')';
    const meu = host(r.final) || r.dominio;
    const hs = new Set();
    for (const m of html.matchAll(/(?:src|href)=["'](https?:)?\/\/([^\/"'?#]+)/gi)) {
      const h = m[2].replace(/^www\./, '');
      if (h && h !== meu && !/google|facebook|instagram|whatsapp|youtube|twitter|linkedin|gstatic|doubleclick|jquery|bootstrap|fontawesome|cloudflare|cdnjs|jsdelivr|unpkg|googleapis|wp\.com|gravatar|w\.org/i.test(h)) hs.add(h);
    }
    r.hosts = [...hs].slice(0, 12);
    const gen = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || [])[1];
    if (gen) r.hosts.push('generator:' + gen.slice(0, 40));
    const dev = (html.match(/(?:desenvolvid[oa]|criado|powered)\s+(?:por|by)[:\s]*<?[^>]*>?\s*([A-Za-zÀ-ú0-9 .\-]{3,40})/i) || [])[1];
    if (dev) r.hosts.push('dev:' + dev.trim().slice(0, 40));
  } catch (e) {
    r.erro = String(e.name === 'AbortError' ? 'demorou demais' : e.message || e).slice(0, 80);
    r.plataforma = 'site fora do ar / não abriu';
  } finally { clearTimeout(timer); }
  return r;
}

(async () => {
  const resultados = [];
  let i = 0;
  const trabalhadores = Array.from({ length: 20 }, async () => {
    while (i < urls.length) { const u = urls[i++]; resultados.push(await visitar(u)); }
  });
  await Promise.all(trabalhadores);

  const porPlat = {};
  resultados.forEach((r) => { (porPlat[r.plataforma] = porPlat[r.plataforma] || []).push(r); });
  const linhas = [`Sites visitados: ${resultados.length}`, '', 'Plataforma | quantidade de sites'];
  Object.entries(porPlat).sort((a, b) => b[1].length - a[1].length).forEach(([p, l]) => linhas.push(`${p} | ${l.length}`));

  // endereços de terceiros que aparecem em muitos sites = plataformas ainda desconhecidas
  const contagem = {};
  resultados.filter((r) => r.plataforma === 'não identificada').forEach((r) => r.hosts.forEach((h) => { (contagem[h] = contagem[h] || []).push(r.dominio); }));
  linhas.push('', 'Endereços compartilhados entre sites não identificados (podem ser plataformas novas):');
  const comuns = Object.entries(contagem).filter(([, l]) => l.length >= 4).sort((a, b) => b[1].length - a[1].length).slice(0, 60);
  comuns.forEach(([h, l]) => linhas.push(`${l.length} | ${h} | ex.: ${l.slice(0, 3).join(', ')}`));
  fs.writeFileSync(PASTA + '/resumo.txt', linhas.join('\n'));

  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  fs.writeFileSync(PASTA + '/sites.csv', ['dominio,status,plataforma,titulo,hosts,erro', ...resultados.map((r) => [r.dominio, r.status, r.plataforma, r.titulo, r.hosts.join(' '), r.erro].map(esc).join(','))].join('\n'));

  // amostras de HTML: 3 por plataforma conhecida e 2 por endereço compartilhado
  const guardadas = new Set();
  const guardar = (r, rotulo) => { if (guardadas.has(r.dominio) || !r.html) return; guardadas.add(r.dominio); fs.writeFileSync(`${PASTA}/amostras/${slug(rotulo)}__${slug(r.dominio)}.html`, r.html); };
  Object.entries(porPlat).forEach(([p, l]) => { if (!/fora do ar|erro/.test(p)) l.filter((r) => r.html).slice(0, p === 'não identificada' ? 0 : 3).forEach((r) => guardar(r, p)); });
  comuns.slice(0, 15).forEach(([h, l]) => l.slice(0, 2).forEach((d) => { const r = resultados.find((x) => x.dominio === d); if (r) guardar(r, 'host_' + h); }));
  console.log(linhas.join('\n'));
})();
