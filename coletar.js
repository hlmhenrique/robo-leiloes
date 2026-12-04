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

// ---------- TIPO DE LEILÃO ----------
const T_JUDICIAL = 'Judicial';
const T_PUBLICO = 'Público / Administrativo (prefeituras)';
const T_ORGAOS = 'Órgãos públicos (Detran, Junta Comercial…)';
const T_DIRETA = 'Venda direta';
const T_RECUP = 'Recuperado de financiamento';
const T_EXTRA = 'Extrajudicial / Empresas';
const RE_SEGURADORA = /(seguro|seguradora|sinistr)/;
const RE_FINANC = /(banco|financeira|financiamento|financiamentos|sicoob|sicredi|bradesco|santander|itau|omni|\bbv\b|creditas|cooperativa de credito|consorcio|leasing|arrendamento|cnh|servicos financeiros|gm fleet|stellantis)/;
const RE_PUBLICO = /(prefeitura|municipio|municipal|camara municipal|camara de vereadores)/;
const RE_ORGAOS = /(transito|detran|departamento estadual de transito|junta comercial|jucesp|jucemg|jucerja|jucepar|receita federal|policia|\bprf\b|exercito|marinha|aeronautica|ministerio|governo do estado|governo federal|secretaria de estado|secretaria da fazenda|tribunal de contas|correios|autarquia|universidade|\binss\b|uniao federal|empresa publica|fundacao|superintendencia|estado d[eoa]s? )/;
function montaDoTexto(t, padrao) {
  if (/grande monta/.test(t)) return 'Sinistrado - Grande monta';
  if (/(media|media) monta|monta media/.test(t)) return 'Sinistrado - Média monta';
  if (/pequena monta/.test(t)) return 'Sinistrado - Pequena monta';
  if (/sucata/.test(t)) return 'Sinistrado - Sucata';
  return padrao || 'Sinistrado - Monta não informada';
}
function tipoLeilaoSuperbid(o, categoria, p) {
  const a = o.auction || {};
  const subs = (a.subMarketplaces || []).map((x) => norm(x.subMarketplaceDesc)).join(' ');
  const quem = norm([o.seller && o.seller.name, o.manager && o.manager.name, o.store && o.store.name, a.desc].join(' | '));
  const texto = norm([p.shortDesc, a.desc, o.offerDescription && o.offerDescription.offerDescription].join(' ').slice(0, 2500));
  const veiculo = VEICULOS.includes(categoria);
  if (/judicial/.test(subs) || (p.judicial && p.judicial.processNumber) || (o.seller && o.seller.courtId) || /tribunal de justica|justica federal|vara (civel|do trabalho|federal)/.test(quem)) return T_JUDICIAL;
  if (/venda direta/.test(norm(a.modalityDesc) + ' ' + subs) || o.isShopping || o.shoppingOfferType) return T_DIRETA;
  const vendedorPublico = !RE_FINANC.test(quem);
  if (vendedorPublico && RE_PUBLICO.test(quem)) return T_PUBLICO;
  if (vendedorPublico && RE_ORGAOS.test(quem)) return T_ORGAOS;
  if (veiculo && (categoria === 'Sucatas de Veículos' || /sinistr|recuperad[oa] de seguradora/.test(texto) || RE_SEGURADORA.test(quem))) return montaDoTexto(texto, categoria === 'Sucatas de Veículos' ? 'Sinistrado - Sucata' : '');
  if (RE_FINANC.test(quem) || /recuperad[oa] de financiamento|retomad[oa]|busca e apreensao|alienacao fiduciaria/.test(texto)) return T_RECUP;
  if (RE_PUBLICO.test(quem) || /prefeitura/.test(texto)) return T_PUBLICO;
  if (RE_ORGAOS.test(quem) || /detran|receita federal|policia rodoviaria/.test(texto)) return T_ORGAOS;
  return T_EXTRA;
}
function tipoLeilaoLeilo(x, categoria) {
  const v = x.veiculo || {};
  const quem = norm([x.comitente && x.comitente.nome, x.leilao && x.leilao.nome, v.retomada].join(' | '));
  if (/judicial/.test(quem) || (x.leilao && x.leilao.dataPrimeiraPraca)) return T_JUDICIAL;
  if (x.somenteBuyNowProposta || /venda direta/.test(quem)) return T_DIRETA;
  if (categoria === 'Sucatas de Veículos') return 'Sinistrado - Sucata';
  if (/seguradora|sinistr/.test(quem) || RE_SEGURADORA.test(norm(x.comitente && x.comitente.nome))) return montaDoTexto(norm(x.nome));
  if (RE_FINANC.test(quem) || /financ|retomad/.test(norm(v.retomada))) return T_RECUP;
  if (RE_PUBLICO.test(quem)) return T_PUBLICO;
  if (RE_ORGAOS.test(quem)) return T_ORGAOS;
  return T_EXTRA;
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
const TIPOS_LEILO = { Carros: 'Carros', Motos: 'Motos', Utilitarios: 'Utilitários', Sucatas: 'Sucatas de Veículos', Pesados: 'Caminhões e Ônibus' };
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
          ano: v.anoModelo || anoDoTitulo(x.nome),
          tipoLeilao: tipoLeilaoLeilo(x, TIPOS_LEILO[tipo]),
          origem: String((x.comitente && x.comitente.nome) || '')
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

// ---------- CLASSIFICAÇÃO PARA SITES SEM CATEGORIAS PRÓPRIAS (só título) ----------
const RE_IMOVEL = /(\bcasa\b|casas|apartamento|\bapto?\b|terreno|imovel|imoveis|sala comercial|galpao|fazenda|\bsitio\b|chacara|\bgleba|\blote de terra|loteamento|cobertura|kitnet|edificio|condominio|\bponto comercial|\bpredio|barracao)/;
const RE_CAMINHAO = /(caminhao|cavalo mecanico|onibus|micro-?onibus|carreta|semirreboque|semi-reboque|reboque)/;
function classificarLivre(titulo) {
  const t = norm(titulo);
  const [marca] = marcaModeloDoTitulo(titulo);
  const temAno = /(19[5-9]\d|20[0-3]\d)/.test(t);
  if (RE_IMOVEL.test(t) && !/(movel|moveis)\b/.test(t.replace(/imovel|imoveis/g, ''))) return 'Imóveis';
  if (marca && (temAno || /placa|renavam|chassi/.test(t))) {
    if (/sucata/.test(t)) return 'Sucatas de Veículos';
    if (RE_QUADRI.test(t)) return 'Quadriciclos e Outros Veículos';
    if (RE_CAMINHAO.test(t)) return /(reboque|carreta)/.test(t) && !/caminhao|cavalo/.test(t) ? 'Peças, Reboques e Acessórios' : 'Caminhões e Ônibus';
    if (RE_MOTO.test(t) || (['Honda', 'Suzuki'].includes(marca) && /\b(cg ?\d*|biz|pop ?\d*|bros|titan|xre|nxr|cb ?\d+|cbr|cbx|pcx|nmax|intruder|burgman|sh ?\d+|gsx|dl ?\d+)\b/.test(t)) || ['Yamaha', 'Kawasaki', 'Harley-Davidson', 'Dafra', 'Shineray', 'Kasinski', 'Sundown', 'Triumph', 'Ducati', 'Royal Enfield', 'Haojian', 'Jincheng', 'Bajaj'].includes(marca)) return 'Motos';
    return 'Carros';
  }
  if (/sucata/.test(t) && /(moto|carro|veiculo|automovel|caminhao)/.test(t)) return 'Sucatas de Veículos';
  return classificarSuperbid({ productType: { description: 'Oportunidades' }, subCategory: { description: '', category: { description: '' } }, shortDesc: titulo });
}
function tipoLeilaoGenerico(judicial, quem, texto, categoria) {
  const q = norm(quem), t = norm(texto);
  const veiculo = VEICULOS.includes(categoria);
  if (judicial || /tribunal|vara (civel|do trabalho|federal|de familia)|justica/.test(q)) return T_JUDICIAL;
  if (/venda direta/.test(t)) return T_DIRETA;
  const ehFinanc = RE_FINANC.test(q);
  if (!ehFinanc && RE_PUBLICO.test(q)) return T_PUBLICO;
  if (!ehFinanc && RE_ORGAOS.test(q)) return T_ORGAOS;
  if (veiculo && (categoria === 'Sucatas de Veículos' || /sinistr/.test(t) || RE_SEGURADORA.test(q))) return montaDoTexto(t, categoria === 'Sucatas de Veículos' ? 'Sinistrado - Sucata' : '');
  if (ehFinanc || /recuperad[oa] de financiamento|retomad[oa]|busca e apreensao|alienacao fiduciaria/.test(t)) return T_RECUP;
  return T_EXTRA;
}


// ---------- LEILÃO PRO (Biasi/Bidgo): páginas por categoria, HTML simples ----------
const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const CATS_LEILAOPRO = ['veiculos', 'sucatas', 'imoveis', 'maquinas', 'eletronicos', 'equipamentos', 'diversos'];
function lerCartoesLeilaoPro(html, dom) {
  const out = [];
  const tira = (x) => limpar(String(x || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
  const partes = html.split('<div class="card-vertical').slice(1);
  for (let c of partes) {
    c = c.replace(/<script[\s\S]*?<\/script>/g, '');
    const link = (c.match(/href="(\/leilao\/[^"]+\/lote_id\/\d+)"/) || [])[1];
    if (!link) continue;
    let img = (c.match(/<img[^>]+src="([^"]+)"/) || [])[1] || '';
    if (!/^https?:\/\//.test(img) || /nopicture|no-image|semfoto/i.test(img)) img = '';
    let titulo = tira((c.match(/<h5 class="card-title">([\s\S]*?)<\/h5>/) || [])[1]);
    const alt = tira(((c.match(/<img[^>]+alt="([^"]*)"/) || [])[1] || '').replace(/^LOTE\s*\d+\s*-\s*/i, ''));
    if (alt.length > titulo.length && /\.\.\.$|…$/.test(titulo)) titulo = alt;
    const origem = tira((c.match(/<h6 class="info-title">([\s\S]*?)<\/h6>/) || [])[1]);
    const dt = ((c.match(/class="info-meta"[\s\S]*?<\/div>/) || [''])[0]).match(/(\d{2})\/(\d{2})\/(\d{4})/);
    const v = (c.match(/class="bid-value"[^>]*>\s*R\$\s*([\d.]+,\d{2})/) || [])[1];
    if (!titulo) continue;
    out.push({ link: `https://${dom}${link}`, imagem: img, titulo, data: dt ? `${dt[3]}-${dt[2]}-${dt[1]}` : '', valor: v ? parseFloat(v.replace(/\./g, '').replace(',', '.')) : '', origem });
  }
  return out;
}
async function coletarLeilaoPro(log, dominios) {
  const itens = [];
  dominios = dominios || dominiosDaPlataforma('Biasi/Bidgo/Leilão Pro');
  let sitesComLotes = 0, falhas = 0;
  for (const dom of dominios) {
    const host = 'www.' + dom.replace(/^www\./, '');
    let doSite = 0;
    for (const cat of CATS_LEILAOPRO) {
      let html = '';
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
        const r = await fetch(`https://${host}/leilao/lotes/${cat}`, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) { if (falhas++ < 5) log.push(`LeilaoPro ${dom}/${cat}: HTTP ${r.status}`); continue; }
        html = await r.text();
      } catch (e) { if (falhas++ < 5) log.push(`LeilaoPro ${dom}/${cat}: erro ${String(e).slice(0, 60)}`); break; }
      for (const x of lerCartoesLeilaoPro(html, host)) {
        if (x.data && (x.data < HOJE || x.data > DATA_LIMITE || x.data > '2035-12-31')) continue;
        let categoria = classificarLivre(x.titulo);
        if (cat === 'sucatas' && VEICULOS.includes(categoria)) categoria = 'Sucatas de Veículos';
        if (cat === 'imoveis') categoria = 'Imóveis';
        if ((cat === 'veiculos' || cat === 'sucatas') && !VEICULOS.includes(categoria)) continue;
        if (!categoria) continue;
        const veiculo = VEICULOS.includes(categoria);
        const [marca, modelo] = veiculo ? marcaModeloDoTitulo(x.titulo) : ['', ''];
        const uf = (x.origem.match(/[-\s\/]([A-Z]{2})\s*$/) || [])[1] || '';
        itens.push({
          marca, modelo, estado: UFS.includes(uf) ? uf : '', cidade: '', data: x.data, imagem: x.imagem, link: x.link,
          titulo: x.titulo, site: dom, valor: x.valor, fonte: 'Leilão Pro', categoria, ano: veiculo ? anoDoTitulo(x.titulo) : '',
          tipoLeilao: tipoLeilaoGenerico(/judicia/i.test(x.origem) && !/extra/i.test(x.origem), x.origem, x.titulo, categoria), origem: x.origem || dom
        });
        doSite++;
      }
      await dormir(600);
    }
    if (doSite) sitesComLotes++;
    if (process.env.ROBO_LOCAL) console.log(`Leilão Pro ${dominios.indexOf(dom) + 1}/${dominios.length} ${dom}: ${doSite} itens`);
  }
  log.push(`Leilão Pro: ${itens.length} itens em ${sitesComLotes} de ${dominios.length} sites`);
  return itens;
}


// ---------- SOLEON (plataforma de ~119 sites; só abre de computador comum, não do GitHub) ----------
const CATS_SOLEON = ['veiculo', 'imovel', 'diversos'];
function lerCartoesSoleon(html, host) {
  const out = [];
  const tira = (x) => limpar(String(x || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&atilde;/g, 'ã').replace(/&eacute;/g, 'é').replace(/&iacute;/g, 'í').replace(/&ccedil;/g, 'ç').replace(/&oacute;/g, 'ó').replace(/&aacute;/g, 'á').replace(/&ecirc;/g, 'ê').replace(/&uacute;/g, 'ú'));
  const partes = html.split(/<div class="lote\s*">/).slice(1);
  for (let c of partes) {
    c = c.replace(/<script[\s\S]*?<\/script>/g, '');
    const link = (c.match(/href="(https?:\/\/[^"]*\/item\/\d+\/detalhes)[^"]*"/) || [])[1];
    if (!link) continue;
    const img = (c.match(/background:\s*url\('(https?:\/\/[^']+)'\)/) || [])[1] || '';
    if (!img || /semfoto|sem-foto|nopicture/i.test(img)) continue;
    let titulo = tira((c.match(/<h5>([\s\S]*?)<\/h5>/) || [])[1]);
    const desc = tira((c.match(/<b>Descri[çc][ãa]o:\s*<\/b>([\s\S]*?)<\/div>/) || [])[1]).replace(/\s*-?\s*(CHASSIS?|RENAVAM?|RENAVAN|CRV)\b.*$/i, '');
    if (desc && (!titulo || titulo.length < 30)) titulo = (titulo ? titulo + ' - ' : '') + desc.slice(0, 200);
    if (!titulo) continue;
    const status = (c.match(/label_lote\s+([a-z_]+)/) || [])[1] || '';
    if (status && !/aberto_lance|aguarde_abertura|em_breve/.test(status)) continue; // só lotes ainda abertos
    const mm = tira((c.match(/<b>Marca\/Modelo:<\/b>([\s\S]*?)<br/) || [])[1]);
    const anoMod = (c.match(/<b>Ano\/Modelo:<\/b>\s*(\d{4})/) || [])[1];
    const local = tira((c.match(/<b>Local de Exposi[çc][ãa]o:<\/b>([\s\S]*?)<\/div>/) || [])[1]);
    const v = (c.match(/R\$\s*([\d.]+,\d{2})/) || [])[1];
    const cu = local.match(/-\s*([^-]+?)\s*-\s*([A-Z]{2})\s*$/);
    out.push({ link, imagem: img, titulo, mm, ano: anoMod ? Number(anoMod) : '', local, cidade: cu ? cu[1].trim() : '', uf: cu ? cu[2] : (c.match(/<b>UF:<\/b>\s*([A-Z]{2})/) || [])[1] || '', valor: v ? parseFloat(v.replace(/\./g, '').replace(',', '.')) : '' });
  }
  return out;
}

// Abre a página de cada lote Soleon para pegar cidade/UF, data do leilão e comitente (só no robô local)
function lerDetalheSoleon(html) {
  const b = html.replace(/<script[\s\S]*?<\/script>/g, '');
  const t = b.replace(/<[^>]+>/g, '|').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/(\| ?)+/g, '|');
  const pega = (re) => ((t.match(re) || [])[1] || '').trim();
  const comitente = pega(/Comitente:\|([^|]{1,80})/);
  let cu = pega(/\|Cidade:\|([^|]{1,60})/);
  let cidade = '', uf = '';
  let m = cu.match(/^(.+?)\s*[\/-]\s*([A-Z]{2})\s*$/);
  if (m) { cidade = m[1].trim(); uf = m[2]; }
  if (!uf) { const loc = pega(/Local de Exposi[^|]*\|([^|]{1,120})/); m = loc.match(/-\s*([^-|]+?)\s*-\s*([A-Z]{2})\s*$/); if (!m) m = loc.match(/([^-|]+?)\s*-\s*([A-Z]{2})\s*$/); if (m) { cidade = m[1].trim(); uf = m[2]; } }
  const datas = [];
  for (const mm of t.matchAll(/Data[^|]{0,40}:\|(\d\d)\/(\d\d)\/(\d{4})/g)) datas.push(`${mm[3]}-${mm[2]}-${mm[1]}`);
  const futuras = datas.filter((d) => d >= HOJE).sort();
  return { comitente, cidade, uf, data: futuras[0] || '', encerrado: datas.length > 0 && futuras.length === 0 };
}
async function enriquecerSoleon(itens, log) {
  let i = 0, ok = 0, falhas = 0, encerrados = 0;
  async function trabalhador() {
    while (i < itens.length) {
      const it = itens[i++];
      try {
        const ctl = new AbortController(); const tmo = setTimeout(() => ctl.abort(), 12000);
        const r = await fetch(it.link, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal });
        clearTimeout(tmo);
        if (!r.ok) { falhas++; continue; }
        const d = lerDetalheSoleon(await r.text());
        if (d.encerrado) { it.descartar = true; encerrados++; continue; }
        if (d.uf && UFS.includes(d.uf)) { it.estado = d.uf; if (d.cidade) it.cidade = d.cidade; }
        if (d.data) it.data = d.data;
        if (d.comitente) { it.origem = d.comitente + ' ' + (it.origem || ''); it.tipoLeilao = tipoLeilaoGenerico(/\bjudicial\b|tribunal|\bvara\b/i.test(d.comitente), d.comitente + ' ' + (it.origem || ''), it.titulo, it.categoria); }
        ok++;
      } catch (e) { falhas++; }
      if (process.env.ROBO_LOCAL && i % 100 === 0) console.log(`Detalhes ${i}/${itens.length}`);
      await dormir(250);
    }
  }
  await Promise.all([1, 2, 3, 4, 5].map(trabalhador));
  log.push(`Soleon detalhes: ${ok} de ${itens.length} lotes completados, ${falhas} falhas, ${encerrados} descartados por data vencida`);
  return itens.filter((x) => !x.descartar);
}
async function coletarSoleon(log, dominios, detalhes) {
  const itens = [];
  let sitesComLotes = 0, falhas = 0;
  for (const dom of dominios) {
    let doSite = 0;
    for (const cat of CATS_SOLEON) {
      let html = '';
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
        const r = await fetch(`https://${dom}/lotes/${cat}`, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: ctl.signal });
        clearTimeout(t);
        if (!r.ok) { if (falhas++ < 8) log.push(`Soleon ${dom}/${cat}: HTTP ${r.status}`); continue; }
        html = await r.text();
      } catch (e) { if (falhas++ < 8) log.push(`Soleon ${dom}/${cat}: erro ${String(e).slice(0, 60)}`); break; }
      for (const x of lerCartoesSoleon(html, dom)) {
        const texto = x.titulo + ' ' + x.mm;
        let categoria = cat === 'imovel' ? 'Imóveis' : classificarLivre(texto);
        if (!categoria && cat === 'veiculo') { // a página já é de veículos: usa pistas simples quando o título é pouco claro
          const t = norm(texto);
          if (/semirreboque|semi reboque|reboque|carreta|carroceria/.test(t)) categoria = 'Peças, Reboques e Acessórios';
          else if (/scania|volvo|iveco|caminh|onibus|\bmb \d|mercedes|man tgx|cavalo mecanico|\bfh\b/.test(t)) categoria = 'Caminhões e Ônibus';
          else if (marcaModeloDoTitulo(x.mm ? x.mm.replace(/\//g, ' ') : x.titulo)[0]) categoria = 'Carros';
        }
        if (!categoria) continue;
        if (cat === 'veiculo' && !VEICULOS.includes(categoria) && categoria !== 'Peças, Reboques e Acessórios') continue;
        const veiculo = VEICULOS.includes(categoria);
        let marca = '', modelo = '';
        if (veiculo) { [marca, modelo] = marcaModeloDoTitulo(x.mm ? x.mm.replace(/\//g, ' ') : x.titulo); if (!marca) [marca, modelo] = marcaModeloDoTitulo(x.titulo); }
        itens.push({
          marca, modelo, estado: UFS.includes(x.uf) ? x.uf : '', cidade: x.cidade, data: '', imagem: x.imagem, link: x.link,
          titulo: x.titulo, site: dom, valor: x.valor, fonte: 'Soleon', categoria, ano: veiculo ? (x.ano || anoDoTitulo(x.titulo)) : '',
          tipoLeilao: tipoLeilaoGenerico(false, x.local, x.titulo, categoria), origem: x.local || dom
        });
        doSite++;
      }
      await dormir(600);
    }
    if (doSite) sitesComLotes++;
    if (process.env.ROBO_LOCAL) console.log(`Soleon ${dominios.indexOf(dom) + 1}/${dominios.length} ${dom}: ${doSite} itens`);
  }
  log.push(`Soleon: ${itens.length} itens em ${sitesComLotes} de ${dominios.length} sites`);
  if (detalhes) return await enriquecerSoleon(itens, log);
  return itens;
}

// ---------- LEILOTECH: DESLIGADO ----------
// Os sites Leilotech assinam cada pedido com uma chave que só a própria página recebe (proteção contra robôs).
// Não reproduzimos essa assinatura; por isso esta função não é chamada.
function dominiosDaPlataforma(nome) {
  try {
    return fs.readFileSync('diagnostico3/sites.csv', 'utf8').split(/\r?\n/).slice(1)
      .map((l) => l.replace(/^"|"$/g, '').split('","'))
      .filter((c) => c[2] === nome && c[1] === '200').map((c) => c[0]);
  } catch (e) { return []; }
}
const Q_LEILOTECH = "query HomeBootstrap($page: Int = 1, $perPage: Int, $destaquesLimit: Int) {\n  site {\n    ...SiteFields\n    __typename\n  }\n  banners {\n    id\n    type\n    image\n    url\n    __typename\n  }\n  leiloesHome(page: $page, perPage: $perPage) {\n    items {\n      ...LeilaoListItem\n      __typename\n    }\n    pagination {\n      ...PaginationFields\n      __typename\n    }\n    __typename\n  }\n  destaques(limit: $destaquesLimit) {\n    modoDestaque\n    items {\n      ...DestaqueLoteItem\n      __typename\n    }\n    __typename\n  }\n}\n\nfragment LoteCardFromEntity on LoteEntity {\n  id\n  slug\n  numero\n  titulo\n  status\n  avaliacao\n  lanceAtual\n  lanceUserApelido\n  coverImageUrl\n  valores\n  infoBox\n  siteLabel {\n    text\n    backgroundColor\n    __typename\n  }\n  visitsCount\n  location {\n    city\n    uf\n    __typename\n  }\n  categoria {\n    id\n    nome\n    __typename\n  }\n  primeiraFoto {\n    id\n    url\n    alt\n    __typename\n  }\n  __typename\n}\n\nfragment SiteFields on SiteData {\n  appName\n  branding {\n    primaryLogoUrl\n    menuLogoUrl\n    footerLogoUrl\n    faviconUrl\n    hasCustomPrimaryLogo\n    hasCustomMenuLogo\n    hasCustomFooterLogo\n    hasCustomFavicon\n    __typename\n  }\n  footer {\n    copyright\n    endereco\n    cidade\n    uf\n    fone1\n    fone2\n    email\n    facebook\n    instagram\n    twitter\n    youtube\n    linkedin\n    __typename\n  }\n  head {\n    scriptsHeadStart\n    scriptsHeadEnd\n    scriptsBodyStart\n    scriptsBodyEnd\n    scriptsAnalyticsHead\n    scriptsAnalyticsBody\n    defaultTitle\n    defaultDescription\n    __typename\n  }\n  topBar {\n    text\n    __typename\n  }\n  leiloeiros {\n    nome\n    registrations {\n      junta\n      matricula\n      __typename\n    }\n    __typename\n  }\n  __typename\n}\n\nfragment LeilaoListItem on LeilaoEntity {\n  id\n  slug\n  code\n  title\n  description\n  status\n  modalidade\n  tipo\n  isTeste\n  startsAt\n  endsAt\n  dataControle\n  dataDisponibilizar\n  local\n  isModoPreparacao\n  logoUrl\n  coverImageUrl\n  coverImageSource\n  cidadeUfMascara\n  categoriaMascara\n  location {\n    city\n    uf\n    __typename\n  }\n  comitente {\n    id\n    nome\n    __typename\n  }\n  pracas {\n    id\n    ordem\n    modalidade\n    data\n    mascara\n    realizado\n    __typename\n  }\n  lotesCount\n  lotesAtivosCount\n  visitsCount\n  primaryLote {\n    id\n    slug\n    numero\n    titulo\n    status\n    avaliacao\n    coverImageUrl\n    valores\n    infoBox\n    siteLabel {\n      text\n      backgroundColor\n      __typename\n    }\n    visitsCount\n    location {\n      city\n      uf\n      __typename\n    }\n    categoria {\n      id\n      nome\n      __typename\n    }\n    __typename\n  }\n  __typename\n}\n\nfragment PaginationFields on Pagination {\n  currentPage\n  perPage\n  total\n  lastPage\n  hasMore\n  __typename\n}\n\nfragment DestaqueLoteItem on DestaqueLoteEntity {\n  lote {\n    ...LoteCardFromEntity\n    __typename\n  }\n  leilao {\n    id\n    slug\n    title\n    status\n    modalidade\n    tipo\n    isTeste\n    startsAt\n    endsAt\n    dataControle\n    dataDisponibilizar\n    isModoPreparacao\n    logoUrl\n    lotesCount\n    lotesAtivosCount\n    location {\n      city\n      uf\n      __typename\n    }\n    comitente {\n      id\n      nome\n      cidade\n      uf\n      __typename\n    }\n    pracas {\n      id\n      ordem\n      modalidade\n      data\n      mascara\n      realizado\n      __typename\n    }\n    __typename\n  }\n  __typename\n}";
async function coletarLeilotech(log, dominios) {
  const itens = [];
  dominios = dominios || dominiosDaPlataforma('Leilotech');
  let sitesOk = 0, erros = 0;
  for (const dom of dominios) {
    let pagina = 1, ultima = 1, doSite = 0;
    while (pagina <= ultima && pagina <= 40) {
      let d;
      try {
        const r = await fetch(`https://${dom}/go/graphql`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, */*', 'X-Requested-With': 'XMLHttpRequest', 'X-Trace-Id': `${Date.now()}.${[...Array(64)].map(() => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('')}`, 'User-Agent': UA, Origin: 'https://' + dom, Referer: `https://${dom}/` }, body: JSON.stringify({ operationName: 'HomeBootstrap', variables: { page: pagina, perPage: 12 }, query: Q_LEILOTECH }) });
        d = await r.json();
      } catch (e) { if (erros++ < 5) log.push(`Leilotech ${dom}: erro ${String(e).slice(0, 80)}`); break; }
      if (!d || !d.data || !d.data.leiloesHome) { if (erros++ < 5) log.push(`Leilotech ${dom}: resposta sem dados ${JSON.stringify(d && d.errors || d).slice(0, 220)}`); break; }
      const lh = d.data.leiloesHome;
      ultima = (lh.pagination && lh.pagination.lastPage) || 1;
      for (const a of lh.items || []) {
        if (a.status && !/ABERTO|ATIVO|EM_ANDAMENTO/i.test(a.status)) continue;
        // próxima data de praça/encerramento que ainda não passou
        const agora = Date.now();
        const datas = [...(a.pracas || []).filter((x) => !x.realizado).map((x) => x.data), a.endsAt, a.startsAt].filter(Boolean).map((x) => Date.parse(x)).filter((x) => x >= agora - 3600e3).sort((x, y) => x - y);
        if (!datas.length) continue;
        const dataIso = new Date(datas[0] - 3 * 3600e3).toISOString().slice(0, 10);
        if (dataIso > DATA_LIMITE || dataIso < HOJE) continue;
        const pl = a.primaryLote || {};
        const titulo = limpar(pl.titulo || a.title);
        const categoria = classificarLivre(titulo);
        if (!categoria) continue;
        const veiculo = VEICULOS.includes(categoria);
        const loc = a.location || pl.location || {};
        const [marca, modelo] = veiculo ? marcaModeloDoTitulo(titulo) : ['', ''];
        const valor = (pl.valores || []).find((v) => v > 0) || pl.avaliacao || '';
        itens.push({
          marca, modelo, estado: loc.uf || '', cidade: bonitaCidade(loc.city || ''),
          data: dataIso, imagem: pl.coverImageUrl || a.coverImageUrl || '',
          link: a.lotesCount > 1 || !pl.id ? `https://${dom}/leilao/${a.id}/${a.slug}` : `https://${dom}/lote/${pl.id}/${pl.slug}`,
          titulo, site: dom, valor, fonte: 'Leilotech', categoria, ano: veiculo ? anoDoTitulo(titulo) : '',
          tipoLeilao: tipoLeilaoGenerico(/JUDICIAL/i.test(a.tipo || '') && !/EXTRA/i.test(a.tipo || ''), (a.comitente && a.comitente.nome) || '', titulo, categoria),
          origem: (a.comitente && a.comitente.nome) || dom
        });
        doSite++;
      }
      pagina++;
      await dormir(150);
    }
    if (doSite) sitesOk++;
  }
  log.push(`Leilotech: ${itens.length} itens de ${sitesOk} sites (${dominios.length} sites na lista)`);
  return itens;
}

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
        ano: veiculo ? anoDoTitulo(p.shortDesc) : '',
        tipoLeilao: tipoLeilaoSuperbid(o, categoria, p),
        origem: String((o.seller && o.seller.name) || (o.manager && o.manager.name) || (o.store && o.store.name) || '')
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
  const cab = ['Marca', 'Modelo', 'Estado', 'Cidade', 'Data do leilão', 'Link da imagem', 'Original do Leilão', 'Título', 'Site', 'Valor', 'Fonte', 'Categoria', 'Ano', 'Tipo de leilão'];
  const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""').replace(/[\r\n]+/g, ' ') + '"';
  const linhas = itens.map((i) => [i.marca, i.modelo, i.estado, i.cidade, i.data, i.imagem, i.link, i.titulo, i.site, i.valor, i.fonte, i.categoria, i.ano, i.tipoLeilao].map(esc).join(','));
  return [cab.map(esc).join(','), ...linhas].join('\n');
}


// ---------- ITENS DO ROBÔ LOCAL (rodado no computador do dono; o GitHub não consegue abrir esses sites) ----------
function lerCsvSimples(texto) {
  const linhas = []; let campo = '', linha = [], aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) { if (ch === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += ch; }
    else if (ch === '"') aspas = true;
    else if (ch === ',') { linha.push(campo); campo = ''; }
    else if (ch === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (ch !== '\r') campo += ch;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  return linhas;
}
function itensDoRoboLocal(log) {
  try {
    if (!fs.existsSync('dados/itens_local.csv')) return [];
    let dias = 0;
    try { dias = (Date.now() - Date.parse(fs.readFileSync('dados/itens_local_data.txt', 'utf8').trim())) / 86400e3; } catch (e) { dias = 99; }
    if (!(dias <= 10)) { log.push(`Robô local: arquivo com mais de 10 dias (${Math.round(dias)}); itens ignorados`); return []; }
    const l = lerCsvSimples(fs.readFileSync('dados/itens_local.csv', 'utf8')).slice(1).filter((c) => c.length >= 14);
    const out = l.map((c) => ({ marca: c[0], modelo: c[1], estado: c[2], cidade: c[3], data: c[4], imagem: c[5], link: c[6], titulo: c[7], site: c[8], valor: c[9], fonte: c[10], categoria: c[11], ano: c[12], tipoLeilao: c[13], origem: c[8] }));
    log.push(`Robô local: ${out.length} itens (arquivo de ${Math.round(dias * 10) / 10} dias atrás)`);
    return out;
  } catch (e) { log.push('Robô local: erro ' + String(e).slice(0, 100)); return []; }
}


// Corrige motos que vieram marcadas como Carros/Utilitários (acontece em vários leiloeiros)
const MARCAS_SO_MOTO = /^(yamaha|dafra|sundown|kasinski|shineray|haojue|kawasaki|harley|harley-davidson|triumph|ducati|royal enfield|avelloz|traxx|bajaj|kymco|vespa|piaggio|mv agusta|aprilia|ktm|husqvarna|benelli|zontes|voltz)$/;
const MODELO_MOTO = /^(cg\d*|cb\d*r?|cbr\d*|cbx\d*|xre\d*|nxr\d*|bros|biz|pop|pcx|titan|fan|xr\d*|xl\d*|twister|turuna|sahara|tornado|elite|lead|nc\d+|nx\d*|hornet|shadow|sh\d+|adv|falcon|intruder|en\d+|yes|gs\d+|gsx\w*|burgman|vstrom|dr\d*|address|125|150|160|250|300)$/;
function ehMoto(i) {
  const marca = norm(i.marca), modelo = norm(i.modelo).split(' ')[0];
  const t = norm(i.titulo);
  if (/\b(moto|motocicleta|ciclomotor|motoneta|scooter|triciclo)\b/.test(t) && !/\b(caminhao|carreta|reboque)\b/.test(t)) return true;
  if (MARCAS_SO_MOTO.test(marca)) return true;
  if (/^(honda|suzuki)$/.test(marca) && MODELO_MOTO.test(modelo)) return true;
  return false;
}
function corrigeCategorias(itens) {
  let n = 0;
  for (const i of itens) if ((i.categoria === 'Carros' || i.categoria === 'Utilitários') && ehMoto(i)) { i.categoria = 'Motos'; n++; }
  return n;
}

async function principal() {
  const log = [DIAS_A_FRENTE ? `Período: de ${HOJE} até ${DATA_LIMITE} (${DIAS_A_FRENTE} dias)` : 'Período: sem limite de data'];
  let todos = [];
  for (const [nome, fn] of [['Leilo', coletarLeilo], ['Superbid', coletarSuperbid], ['LeilaoPro', coletarLeilaoPro]]) {
    try { todos = todos.concat(await fn(log)); } catch (e) { log.push(`${nome}: ERRO ${String(e).slice(0, 200)}`); }
  }
  todos = todos.concat(itensDoRoboLocal(log));
  log.push(`Motos corrigidas (estavam como Carros/Utilitários): ${corrigeCategorias(todos)}`);
  todos = todos.filter((i) => !i.data || i.data <= DATA_LIMITE);
  const semFoto = todos.filter((i) => !String(i.imagem || '').trim()).length;
  todos = todos.filter((i) => String(i.imagem || '').trim()); // só entram itens com foto
  log.push(`Itens sem foto descartados: ${semFoto}`);
  const vistos = new Set();
  todos = todos.filter((i) => i.link && !vistos.has(i.link) && vistos.add(i.link));
  const porCat = {};
  todos.forEach((i) => { porCat[i.categoria] = (porCat[i.categoria] || 0) + 1; });
  const porTipo = {};
  const origens = {};
  todos.forEach((i) => {
    porTipo[i.tipoLeilao] = (porTipo[i.tipoLeilao] || 0) + 1;
    const k = i.tipoLeilao + ' | ' + (i.origem || '(sem nome)');
    origens[k] = (origens[k] || 0) + 1;
  });
  fs.mkdirSync('dados', { recursive: true });
  fs.writeFileSync('dados/tipos.txt', 'itens\ttipo de leilão | quem vende\n' + Object.entries(origens).sort((a, b) => b[1] - a[1]).slice(0, 400).map(([k, n]) => `${n}\t${k}`).join('\n'));
  fs.writeFileSync('dados/itens.csv', csv(todos));
  fs.writeFileSync('dados/resumo.txt', [`Atualizado em ${new Date().toISOString()}`, `Total: ${todos.length}`, `Por categoria: ${JSON.stringify(porCat)}`, `Por tipo de leilão: ${JSON.stringify(porTipo)}`, ...log].join('\n'));
  console.log(log.join('\n'), '\nTotal', todos.length, porCat);
}
if (require.main === module) principal();
module.exports = { ehMoto, corrigeCategorias, lerDetalheSoleon, itensDoRoboLocal, lerCsvSimples, coletarSoleon, lerCartoesSoleon, coletarLeilaoPro, lerCartoesLeilaoPro, coletarLeilotech, classificarLivre, tipoLeilaoSuperbid, tipoLeilaoLeilo, coletarLeilo, coletarSuperbid, marcaModeloDoTitulo, anoDoTitulo, classificarSuperbid, csv };
