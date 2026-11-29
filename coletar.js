// Robô coletor de leilões: lê as APIs abertas do Leilo e do Superbid
// e grava tudo em dados/itens.csv
const fs = require('fs');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- MARCAS E MODELOS ----------
const MARCAS = ['M.Benz', 'M. Benz', 'MBenz', 'Volkswagem', 'Volksbus', 'Marcopolo', 'Bajaj', 'Kymco', 'MMC', 'Mercedes-Benz', 'Mercedes Benz', 'Land Rover', 'Alfa Romeo', 'Royal Enfield', 'Harley Davidson', 'Harley-Davidson', 'Caoa Chery', 'Caoa-Chery', 'Rolls-Royce', 'Chevrolet', 'Volkswagen', 'Mitsubishi', 'Mercedes', 'Peugeot', 'Citroën', 'Citroen', 'Hyundai', 'Renault', 'Renalt', 'Renaut', 'Kawasaki', 'Triumph', 'Harley', 'Shineray', 'Jincheng', 'Haojian', 'Kasinski', 'Sundown', 'Avelloz', 'Ssangyong', 'Maserati', 'Chrysler', 'Porsche', 'Jaguar', 'Toyota', 'Suzuki', 'Yamaha', 'Nissan', 'Subaru', 'Troller', 'Agrale', 'Iveco', 'Scania', 'Volvo', 'Honda', 'Fiat', 'Ford', 'Jeep', 'Audi', 'Dafra', 'Lexus', 'Chery', 'Caoa', 'Lifan', 'Dodge', 'Mazda', 'Tesla', 'Ducati', 'Aprilia', 'Piaggio', 'Vespa', 'Effa', 'Mini', 'BMW', 'BYD', 'JAC', 'GWM', 'Kia', 'Ram', 'GM', 'VW', 'DAF', 'MAN', 'Volks', 'Caio'];
const ALIAS = { 'm.benz': 'Mercedes-Benz', 'm. benz': 'Mercedes-Benz', mbenz: 'Mercedes-Benz', volkswagem: 'Volkswagen', volksbus: 'Volkswagen', mmc: 'Mitsubishi', gm: 'Chevrolet', vw: 'Volkswagen', volks: 'Volkswagen', mercedes: 'Mercedes-Benz', 'mercedes benz': 'Mercedes-Benz', 'caoa-chery': 'Caoa Chery', 'caoa chery': 'Caoa Chery', chery: 'Caoa Chery', caoa: 'Caoa Chery', renalt: 'Renault', renaut: 'Renault', harley: 'Harley-Davidson', 'harley davidson': 'Harley-Davidson', citroen: 'Citroën', kia: 'Kia', bmw: 'BMW', byd: 'BYD', jac: 'JAC', gwm: 'GWM', daf: 'DAF', man: 'MAN' };
const MODELOS_POR_MARCA = {
  Volkswagen: ['gol', 'voyage', 'fox', 'polo', 'saveiro', 'parati', 'santana', 'kombi', 'golf', 'jetta', 'amarok', 'virtus', 'nivus', 'tcross', 't-cross', 'tiguan', 'passat', 'fusca', 'crossfox', 'spacefox', 'quantum', 'brasilia', 'taos', 'delivery', 'constellation'],
  Fiat: ['uno', 'palio', 'siena', 'strada', 'mobi', 'argo', 'toro', 'fiorino', 'doblo', 'punto', 'bravo', 'idea', 'linea', 'cronos', 'weekend', 'stilo', 'tempra', 'elba', 'fastback', 'pulse', 'ducato', 'freemont'],
  Chevrolet: ['onix', 'prisma', 'celta', 'corsa', 'classic', 'astra', 'vectra', 'cobalt', 'spin', 's10', 'tracker', 'montana', 'agile', 'meriva', 'zafira', 'kadett', 'opala', 'chevette', 'camaro', 'cruze', 'equinox', 'captiva', 'blazer', 'silverado', 'trailblazer', 'sonic', 'omega'],
  Ford: ['fiesta', 'ka', 'focus', 'fusion', 'ecosport', 'ranger', 'courier', 'escort', 'verona', 'belina', 'edge', 'territory', 'maverick', 'f-250', 'f250', 'cargo', 'transit', 'mustang'],
  Honda: ['pop', 'civic', 'hrv', 'hr-v', 'crv', 'cr-v', 'accord', 'wrv', 'wr-v', 'cg', 'biz', 'bros', 'nxr', 'xre', 'pcx', 'cb', 'titan', 'xr', 'cbr', 'cbx', 'lead', 'elite', 'sh', 'nc'],
  Toyota: ['hilux', 'corolla', 'etios', 'yaris', 'sw4', 'camry', 'rav4', 'bandeirante', 'prius'],
  Renault: ['sandero', 'logan', 'duster', 'kwid', 'clio', 'megane', 'captur', 'fluence', 'master', 'symbol', 'oroch', 'kangoo', 'scenic'],
  Hyundai: ['hb20', 'hb20s', 'creta', 'tucson', 'ix35', 'i30', 'azera', 'santa', 'hr', 'veloster', 'elantra'],
  Nissan: ['kicks', 'versa', 'march', 'frontier', 'sentra', 'livina', 'tiida'],
  Peugeot: ['208', '207', '206', '307', '308', '408', '2008', '3008', 'partner', 'boxer', 'expert'],
  Citroën: ['c3', 'c4', 'c5', 'xsara', 'aircross', 'jumper', 'berlingo'],
  Jeep: ['renegade', 'compass', 'commander', 'wrangler', 'cherokee'],
  Yamaha: ['factor', 'fazer', 'ybr', 'xtz', 'lander', 'nmax', 'crypton', 'mt-03', 'mt-07', 'mt-09', 'tenere', 'xj6', 'fz25', 'fluo', 'neo'],
  'Mercedes-Benz': ['sprinter', 'atron', 'axor', 'actros', 'accelo', 'atego', 'classe', 'vito'],
  Marcopolo: ['volare', 'paradiso', 'viaggio', 'torino'],
  Suzuki: ['intruder', 'gsx', 'burgman', 'yes', 'hayabusa', 'bandit', 'vstrom', 'v-strom']
};
const MODELO_PARA_MARCA = {};
for (const [marca, lista] of Object.entries(MODELOS_POR_MARCA)) for (const m of lista) if (!MODELO_PARA_MARCA[m]) MODELO_PARA_MARCA[m] = marca;

function limpar(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#?\w+;/g, ' ').replace(/\s+/g, ' ').trim();
}
function bonitoMarca(m) {
  const t = limpar(m);
  if (!t) return '';
  if (ALIAS[t.toLowerCase()]) return ALIAS[t.toLowerCase()];
  if (t.length <= 3) return t.toUpperCase();
  return t.split(/([\s-])/).map((p) => (p.length > 1 ? p[0].toUpperCase() + p.slice(1).toLowerCase() : p)).join('');
}
function bonitoModelo(m) {
  const t = limpar(m);
  if (!t) return '';
  return /[\d\-]/.test(t) ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1).toLowerCase();
}
function marcaModeloDoTitulo(titulo) {
  const t = limpar(titulo).replace(/\b(marca\s*\/\s*modelo|marca|modelo)\s*:?\s*/gi, '');
  for (const m of MARCAS) {
    const re = new RegExp('(?:^|[\\s/\\-\\\\])' + m.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&') + '(?:\\s*[/\\-\\\\]\\s*|\\s+)([A-Za-z0-9\\-\\.]+)', 'i');
    const x = t.match(re);
    if (x) return [bonitoMarca(m), bonitoModelo(x[1])];
  }
  // marca no fim do título (ex.: "CG150 FAN ESDI - HONDA, 2011")
  for (const m of MARCAS) {
    if (m.length <= 4 || /^mini$/i.test(m)) continue;
    if (new RegExp('(?:^|[\\s/\\-])' + m.replace(/[.*+?^${}()|[\]\\\-]/g, '\\$&') + '(?=[\\s,;.)]|$)', 'i').test(t)) return [bonitoMarca(m), bonitoModelo(t.split(/[\s,]+/)[0])];
  }
  // sem marca no título: tenta reconhecer pelo modelo (ex.: "GOL CL" -> Volkswagen)
  const palavras = t.toLowerCase().replace(/[^a-z0-9\- ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 8);
  for (const w of palavras) {
    const k = MODELO_PARA_MARCA[w] ? w : w.replace(/\d+[a-z]*$/, '');
    if (k && MODELO_PARA_MARCA[k]) return [MODELO_PARA_MARCA[k], bonitoModelo(w)];
  }
  return ['', ''];
}
function anoDoTitulo(titulo) {
  const t = String(titulo || '');
  let m = t.match(/\b((?:19[5-9]|20[0-3])\d)\s*\/\s*((?:19[5-9]|20[0-3])\d)\b/);
  if (m) return Number(m[2]);
  m = t.match(/\b((?:19[5-9]|20[0-3])\d)\b/);
  return m ? Number(m[1]) : '';
}
function slug(s) {
  return limpar(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
function bonitaCidade(c) {
  const t = limpar(c);
  if (t !== t.toUpperCase()) return t;
  return t.toLowerCase().split(' ').map((p, i) => (i > 0 && ['de', 'da', 'do', 'dos', 'das', 'e'].includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
}
function cidadeUF(texto) {
  const m = limpar(texto).match(/^(.+?)\s*[-\/]\s*([A-Z]{2})$/);
  return m ? [bonitaCidade(m[1]), m[2]] : [bonitaCidade(texto), ''];
}
const norm = (s) => limpar(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const RE_PECAS = /\b(pneu|pneus|roda|rodas|peca|pecas|capacete|bateria|escapamento|acessorio|acessorios|autopecas|reboque|semirreboque|carroceria|carrocerias|bascula|implemento rodoviario|impl\. rod)/;
const RE_QUADRI = /(quadric|triciclo|\butv\b|jet ?ski|lancha|barco|bicicleta|patinete|kart|golf cart)/;
const RE_MOTO = /(motocicleta|motoneta|ciclomotor|scooter|\bmoto\b|\bmotos\b)/;
const RE_ELETRO = /(geladeira|refrigerador|freezer|fogao|cooktop|microondas|micro-ondas|lavadora|lava e seca|lava-loucas|maquina de lavar|secadora|ar condicionado|ar-condicionado|televisao|televisor|\btv\b|smart tv|liquidificador|aspirador|ventilador|cafeteira|fritadeira|air fryer|airfryer|forno eletrico|batedeira|ferro de passar|processador de alimentos|purificador|bebedouro|adega|climatizador|eletrodomestic|depurador|coifa|panela eletrica|sanduicheira|espremedor)/;
const RE_NAO_ELETRO = /(alta pressao|industrial|rotor|mangueira|\bpiso\b|expositor|camara|exaustor|purificador de ar jd|pecas|sucata)/;
const RE_NAO_ARTE = /(eletric|pneumatic|distribuicao|empilhadeira|cabine|robo|tinta|eletrostatica|selador|esteira|calcado|maquina)/;
const RE_INFO = /(notebook|laptop|computador|desktop|\bservidor|servidores|data center|datacenter|monitor|impressora|\bswitch\b|roteador|\bnobreak|no-break|tablet|smartphone|celular|\bhd\b|\bssd\b|firewall|storage|teclado|projetor)/;
const RE_ARTE = /(antiguidade|antiquario|colecionismo|colecionavel|numismat|filatel|\bquadro\b|\bquadros\b|pintura|escultura|gravura|aquarela|obra de arte|litografia|serigrafia|\bartes\b|artista plastico|oleo sobre tela|acrilica sobre tela)/;
const RE_JOIAS = /(joia|joias|relogio|relogios|colar|\banel\b|aneis|brinco|pulseira|alianca|diamante|ouro 18|ouro 750|prata 925|bijuteria|caneta|\bbolsa\b|\bbolsas\b)/;
const RE_CASA = /(sofa|estofado|colchao|guarda-roupa|guarda roupa|armario|\bmesa\b|\bmesas\b|cadeira|poltrona|\brack\b|cortina|tapete|travesseiro|cabeceira|escrivaninha|comoda|criado-mudo|estante|banqueta|aparador|decoracao|cama box|\bcama\b|berco|buffet|penteadeira|\bbau\b|luminaria|lustre|espelho|vitrine|criado mudo)/;
const RE_FERR = /(ferramenta|rocadeira|\bsolda\b|soldagem|furadeira|parafusadeira|\bserra (circular|fita|tico|eletrica|de bancada|manual|sabre|marmore|copo)|esmerilhadeira|lixadeira|compressor|martelete|motosserra|politriz|soprador|lavadora de alta|\bgerador\b|plaina|tupia|\btorno\b|betoneira|marreta|chave de impacto|chave inglesa|alicate|multimetro|policorte|cortadora|aparador de grama|aparador de cerca|podador|furadeira de bancada|talhadeira|prensa hidraulica|maquina de solda|inversora)/;
const RE_AGRO = /(\btrator|\btratores|colheit|plantadeira|adubadora|adubadeira|pulverizador|rocadeira|implemento agricola|implementos agricola|grade aradora|\barado\b|semeadora|ensiladeira|distribuidor de calcario|ordenha|irrigacao|carreta agricola|graneleira|\bsilos?\b|subsolador|escarificador|enxada rotativa|enleirador|fenadora|ceifadeira|colhedora|retroescavadeira agricola|implementos? agricolas?)/;

// Devolve a categoria do site (ou '' se o item não interessa)
function classificarSuperbid(p) {
  const tipo = norm(p.productType && p.productType.description);
  const cat = norm(p.subCategory && p.subCategory.category && p.subCategory.category.description);
  const sub = norm(p.subCategory && p.subCategory.description);
  const titulo = norm(p.shortDesc);
  const cs = cat + ' ' + sub;
  const T = tipo + ' ' + cs + ' ' + titulo;
  const inicio = titulo.slice(0, 40);

  if (/imoveis/.test(tipo)) return 'Imóveis';
  if (/animais|sucatas|residuo/.test(tipo)) return '';
  // itens de almoxarifado industrial ("ANEL;VEDACAO;BOP ... CÓDIGO 30190180") não interessam
  if (!/carros|caminh/.test(tipo) && (/\bcodigo:? ?\d{6,}/.test(titulo) || (titulo.match(/;/g) || []).length >= 2)) return '';
  const PARTE_NO_INICIO = /^(\d+ |uma |um |jogo de |kit de |lote de )?(pneu|pneus|roda|rodas|peca|pecas|capacete|bateria|escapamento|cambio|cabine|eixo|chicote)/;
  if (/carros/.test(tipo)) {
    if (/cota de consorcio/.test(titulo)) return '';
    if (RE_PECAS.test(cs) || PARTE_NO_INICIO.test(inicio)) return 'Peças, Reboques e Acessórios';
    if (RE_QUADRI.test(cs) || RE_QUADRI.test(inicio)) return 'Quadriciclos e Outros Veículos';
    if (/sucata/.test(sub) || /\bsucata\b/.test(titulo)) return 'Sucatas de Veículos';
    if (RE_MOTO.test(cs) || /^(uma |um )?(moto|motocicleta|motoneta|ciclomotor|scooter)/.test(inicio)) return 'Motos';
    return 'Carros';
  }
  if (/caminh/.test(tipo)) {
    if (/partes e pecas|impl\. rod|carrocerias/.test(cat) || /pecas|sucata de pneus/.test(sub) || PARTE_NO_INICIO.test(inicio) || /^(\d+ )?(semirreboque|semi-reboque|reboque|carreta)\b/.test(inicio) && !/caminhao|cavalo/.test(inicio)) return 'Peças, Reboques e Acessórios';
    if (/sucata/.test(sub) || /\bsucata\b/.test(titulo)) return 'Sucatas de Veículos';
    return 'Caminhões e Ônibus';
  }
  if (/maquinas pesadas/.test(tipo)) {
    if (/rocadeira/.test(T) && /(manual|costal|lateral|stihl|husqvarna|gasolina|2 tempos)/.test(T)) return 'Ferramentas';
    return RE_AGRO.test(T) ? 'Implementos Agrícolas' : '';
  }
  if (/joias|bolsas/.test(tipo)) return 'Joias e Relógios';
  if (/^artes/.test(tipo)) return 'Arte';
  if (/tecnologia/.test(tipo)) return 'Informática';
  if (/eletrodomesticos/.test(tipo)) return /beleza|cosmetic/.test(sub + titulo) ? '' : 'Eletrodomésticos';
  if (/moveis/.test(tipo)) return RE_ELETRO.test(titulo) && !RE_NAO_ELETRO.test(titulo) ? 'Eletrodomésticos' : 'Casa e Decoração';
  // demais categorias: só reconhece pelo conteúdo quando NÃO é material industrial / peça / logística
  const generico = !/industrial|partes e pecas|movimentacao|tecnologia|materiais/.test(tipo);
  const CS = cs + ' ' + titulo;
  if (generico && RE_ARTE.test(CS) && !RE_NAO_ARTE.test(CS)) return 'Arte';
  if (generico && RE_INFO.test(CS)) return 'Informática';
  if (generico && RE_ELETRO.test(CS) && !RE_NAO_ELETRO.test(CS)) return 'Eletrodomésticos';
  if (generico && RE_JOIAS.test(CS)) return 'Joias e Relógios';
  if (/rocadeira/.test(T) && /(manual|costal|lateral|stihl|husqvarna)/.test(T)) return 'Ferramentas';
  if (RE_AGRO.test(CS)) return 'Implementos Agrícolas';
  if (RE_FERR.test(CS)) return 'Ferramentas';
  if (generico && RE_CASA.test(CS)) return 'Casa e Decoração';
  return '';
}
const VEICULOS = ['Carros', 'Motos', 'Utilitários', 'Caminhões e Ônibus', 'Quadriciclos e Outros Veículos', 'Sucatas de Veículos'];

// ---------- PERÍODO ----------
// Só entram leilões que terminam de hoje até DIAS_A_FRENTE dias. Para mudar, troque o número abaixo.
// Use 0 para NÃO limitar (traz todos os leilões abertos).
const DIAS_A_FRENTE = 0;
const HOJE = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10); // data de hoje no Brasil (UTC-3)
const DATA_LIMITE = DIAS_A_FRENTE ? new Date(Date.now() - 3 * 3600e3 + DIAS_A_FRENTE * 86400e3).toISOString().slice(0, 10) : '9999-12-31';
const LIMITE_MS = DIAS_A_FRENTE ? Date.parse(DATA_LIMITE + 'T23:59:59-03:00') : Infinity;
const MARCAS_CONHECIDAS = new Set(MARCAS.map((m) => bonitoMarca(m)));
// ---------- LEILO ----------
const TIPOS_LEILO = { Carros: 'Carros', Motos: 'Motos', Utilitarios: 'Utilitários' };
async function coletarLeilo(log) {
  const itens = [];
  for (const tipo of Object.keys(TIPOS_LEILO)) {
    for (let from = 0; from < 20000; from += 36) {
      const corpo = {
        from, size: 36,
        requisicoesBusca: [{ campo: 'tipo', tipo: 'exata', label: 'Tipo', valor: tipo, range: { min: 0, max: 0 }, itensSelecionadosMultiplaEscolha: [], itensSelecionadosMarca: [] }],
        listaOrdenacao: [{ campo: 'dataFim', tipoCampo: 'long', tipoOrdenacao: 'asc' }]
      };
      const r = await fetch('https://api.leilo.com.br/v1/lote/busca-elastic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': UA, Origin: 'https://leilo.com.br', Referer: 'https://leilo.com.br/' },
        body: JSON.stringify(corpo)
      });
      if (!r.ok) { log.push(`Leilo ${tipo}: HTTP ${r.status}`); break; }
      const lista = await r.json();
      if (!Array.isArray(lista) || lista.length === 0) break;
      let todosDepois = true;
      for (const x of lista) {
        const dFim = String(x.dataFim || '').slice(0, 10);
        if (!dFim || dFim <= DATA_LIMITE) todosDepois = false;
        if (dFim && (dFim > DATA_LIMITE || dFim < HOJE)) continue;
        if (x.tipoDocumento && x.tipoDocumento !== 'lote') continue;
        const v = x.veiculo || {};
        const loc = x.localizacao || {};
        let [marca, modelo] = [bonitoMarca(v.infocarMarca), bonitoModelo(String(v.infocarModelo || '').split(' ')[0])];
        if (!marca || !MARCAS_CONHECIDAS.has(marca)) {
          [marca, modelo] = marcaModeloDoTitulo(limpar(v.infocarMarca) + ' ' + limpar(v.infocarModelo));
          if (!marca) [marca, modelo] = marcaModeloDoTitulo(x.nome);
        }
        itens.push({
          marca, modelo, estado: loc.estado || '', cidade: bonitaCidade(loc.cidade),
          data: String(x.dataFim || '').slice(0, 10),
          imagem: (x.fotosUrls && x.fotosUrls[0]) || '',
          link: `https://leilo.com.br/lote/${x.id}/`,
          titulo: limpar(x.nome) + (v.anoModelo ? ` ${v.anoFabricacao || ''}/${v.anoModelo}` : ''),
          site: 'leilo.com.br',
          valor: x.valor && x.valor.minimo ? x.valor.minimo : '',
          fonte: 'Leilo',
          categoria: (TIPOS_LEILO[tipo] === 'Motos' && RE_QUADRI.test(norm(x.nome))) ? 'Quadriciclos e Outros Veículos' : TIPOS_LEILO[tipo],
          ano: v.anoModelo || anoDoTitulo(x.nome)
        });
      }
      if (lista.length < 36 || todosDepois) break;
      await dormir(300);
    }
  }
  log.push(`Leilo: ${itens.length} itens`);
  return itens;
}

// ---------- SUPERBID ----------
async function paginarSuperbid(filtro, rotulo, log, itens, tax, maxPaginas, opc) {
  opc = opc || {};
  const ordem = opc.ordem || 'endDate:asc';
  let total = null;
  for (let pagina = 1; pagina <= maxPaginas; pagina++) {
    const url = 'https://offer-query.superbid.net/offers/?' + (filtro ? 'filter=' + encodeURIComponent(filtro).replace(/%3A/g, ':') + '&' : '') +
      `locale=pt_BR&orderBy=${ordem}&pageNumber=${pagina}&pageSize=100&portalId=[2,15]&requestOrigin=marketplace&searchType=opened&timeZoneId=UTC`;
    let d;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (!r.ok) { if (!(opc.quieto && pagina > 1)) log.push(`Superbid ${rotulo} pág ${pagina}: HTTP ${r.status}`); break; }
      d = await r.json();
    } catch (e) { log.push(`Superbid ${rotulo} pág ${pagina}: erro ${String(e).slice(0, 80)}`); break; }
    if (total === null) { total = d.total; if (!opc.quieto) log.push(`Superbid ${rotulo}: total informado ${d.total}`); if (opc.quieto && d.total > 9900) log.push(`Superbid ${rotulo}: ${d.total} itens (acima do limite de 10 mil)`); }
    const ofertas = d.offers || [];
    let todosDepois = ofertas.length > 0;
    for (const o of ofertas) {
      if (!(o.endDateTime && o.endDateTime > LIMITE_MS)) todosDepois = false;
      if (opc.lojas && o.store && o.store.id) opc.lojas.set(o.store.id, o.store.name || '');
      const st = o.offerStatus || {};
      if (st.closed || st.sold || st.removed || st.closedToBids) continue; // lote já encerrado
      if (o.endDateTime && o.endDateTime < Date.now()) continue; // prazo já passou
      if (o.endDateTime && o.endDateTime > LIMITE_MS) continue; // fora da janela de dias
      const p = o.product || {};
      const categoria = classificarSuperbid(p);
      if (tax) {
        const k = [p.productType && p.productType.description, p.subCategory && p.subCategory.category && p.subCategory.category.description, p.subCategory && p.subCategory.description].join(' | ');
        tax[k] = tax[k] || { n: 0, cat: categoria || '(descartado)', ex: limpar(p.shortDesc).slice(0, 50) };
        tax[k].n++;
      }
      if (!categoria) continue;
      const loc = p.location || {};
      const [cidade, uf] = cidadeUF(loc.city);
      const veiculo = VEICULOS.includes(categoria);
      const [marca, modelo] = veiculo ? marcaModeloDoTitulo(p.shortDesc) : ['', ''];
      itens.push({
        marca, modelo, estado: uf, cidade,
        data: String(o.endDate || '').slice(0, 10),
        imagem: p.thumbnailUrl || '',
        link: `https://www.superbid.net/oferta/${slug(p.shortDesc)}-${o.id}`,
        titulo: limpar(p.shortDesc),
        site: (o.store && o.store.name) || 'Superbid',
        valor: o.price || '',
        fonte: 'Superbid',
        categoria,
        ano: veiculo ? anoDoTitulo(p.shortDesc) : ''
      });
    }
    if (ofertas.length < 100) break;
    if (todosDepois && ordem === 'endDate:asc') break; // o resto termina depois da janela
    if (pagina === maxPaginas && !opc.quieto) log.push(`Superbid ${rotulo}: parou na página ${maxPaginas} (limite)`);
    await dormir(200);
  }
  return total;
}
async function coletarSuperbid(log) {
  const itens = [];
  const tax = {};
  const lojas = new Map();
  // 1) as 10 mil ofertas que terminam primeiro e as 10 mil que terminam por último (limite do Superbid por busca)
  await paginarSuperbid('', 'todas', log, itens, tax, 100, { lojas, ordem: 'endDate:asc' });
  // 2) categorias já verificadas
  if (!DIAS_A_FRENTE) await paginarSuperbid('', 'todas (mais distantes)', log, itens, null, 100, { lojas, ordem: 'endDate:desc' });
  await paginarSuperbid('product.productType.description:carros-motos', 'carros-motos', log, itens, null, 100, { lojas });
  await paginarSuperbid('product.productType.description:caminhoes-onibus', 'caminhoes-onibus', log, itens, null, 100, { lojas });
  await paginarSuperbid('product.productType.description:imoveis', 'imoveis', log, itens, null, 100, { lojas });
  // 3) loja por loja, para não perder nada do que passou do limite
  log.push(`Superbid: ${lojas.size} lojas encontradas`);
  for (const [id] of Array.from(lojas.entries())) {
    const tot = await paginarSuperbid('stores.id:' + id, 'loja ' + id, log, itens, null, 100, { quieto: true });
    if (!DIAS_A_FRENTE && tot > 9900) await paginarSuperbid('stores.id:' + id, 'loja ' + id + ' (ordem inversa)', log, itens, null, 100, { quieto: true, ordem: 'endDate:desc' });
  }
  const linhas = Object.entries(tax).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${v.n}\t${k}\t=> ${v.cat}\t(ex.: ${v.ex})`);
  fs.mkdirSync('dados', { recursive: true });
  fs.writeFileSync('dados/taxonomia.txt', 'itens\ttipo | categoria | subcategoria\t=> nossa categoria\n' + linhas.join('\n'));
  log.push(`Superbid: ${itens.length} itens (com repetições, que são removidas depois)`);
  return itens;
}

function csv(itens) {
  const cab = ['Marca', 'Modelo', 'Estado', 'Cidade', 'Data do leilão', 'Link da imagem', 'Original do Leilão', 'Título', 'Site', 'Valor', 'Fonte', 'Categoria', 'Ano'];
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
  const linhas = itens.map((i) => [i.marca, i.modelo, i.estado, i.cidade, i.data, i.imagem, i.link, i.titulo, i.site, i.valor, i.fonte, i.categoria, i.ano].map(esc).join(','));
  return [cab.map(esc).join(','), ...linhas].join('\n');
}

async function principal() {
  const log = [DIAS_A_FRENTE ? `Período: de ${HOJE} até ${DATA_LIMITE} (${DIAS_A_FRENTE} dias)` : 'Período: sem limite de data'];
  let todos = [];
  for (const [nome, fn] of [['Leilo', coletarLeilo], ['Superbid', coletarSuperbid]]) {
    try { todos = todos.concat(await fn(log)); } catch (e) { log.push(`${nome}: ERRO ${String(e).slice(0, 200)}`); }
  }
  todos = todos.filter((i) => !i.data || i.data <= DATA_LIMITE);
  const vistos = new Set();
  todos = todos.filter((i) => i.link && !vistos.has(i.link) && vistos.add(i.link));
  const porCat = {};
  todos.forEach((i) => { porCat[i.categoria] = (porCat[i.categoria] || 0) + 1; });
  fs.mkdirSync('dados', { recursive: true });
  fs.writeFileSync('dados/itens.csv', csv(todos));
  fs.writeFileSync('dados/resumo.txt', [`Atualizado em ${new Date().toISOString()}`, `Total: ${todos.length}`, `Por categoria: ${JSON.stringify(porCat)}`, ...log].join('\n'));
  console.log(log.join('\n'), '\nTotal', todos.length, porCat);
}
if (require.main === module) principal();
module.exports = { coletarLeilo, coletarSuperbid, marcaModeloDoTitulo, anoDoTitulo, classificarSuperbid, csv };
