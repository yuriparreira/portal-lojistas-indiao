// Portal Lojistas Indião Store v1.4 · 26/11/2026 (v1.4: grade do Instagram com produtos marcados; produtos todos com os da loja primeiro; convite sem CRM)
// Área do Lojista (conteúdo para as redes, por SKU, "na minha loja") + painel do Marketing.
// Estático (GitHub Pages) sobre o Supabase "CRM IS". Tabelas portal_*; regras no banco (RLS e triggers).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';

var SUPABASE_URL = 'https://lnihrsdpogrtoqodbmtu.supabase.co';
var SUPABASE_KEY = 'sb_publishable_4IH9InQvatRxrUMX34yrZg_s8bzaEFS';
var sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
var BUCKET = 'portal';
var WA_REP = '5519936197085';
var MAX_BYTES = 50 * 1024 * 1024;
var PIXEL_ID = '1691999068866486';
var PX = false;
// v1.3.1: pixel só depois do "Aceitar" (opt-in). A escolha fica no aparelho do lojista.
var CK_CHAVE = 'indiao_portal_cookies';
function ckLer() { try { return localStorage.getItem(CK_CHAVE); } catch (e) { return null; } }
function ckGravar(v) { try { localStorage.setItem(CK_CHAVE, v); } catch (e) { } }
function pixelIniciar() {
  if (PX || !isLojista() || ckLer() !== 'aceito') return;
  PX = true;
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('consent', 'grant');
  window.fbq('init', PIXEL_ID);
}
function cookiesIniciar() {
  if (!isLojista()) return;
  $('#rodape').classList.remove('hidden');
  $('#ckPref').onclick = cookiesBanner;
  if (ckLer() === 'aceito') pixelIniciar(); else if (!ckLer()) cookiesBanner();
}
function cookiesBanner() {
  var b = $('#ckBox');
  if (!b) { b = document.createElement('div'); b.id = 'ckBox'; b.className = 'ckbox'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookies'); document.body.appendChild(b); }
  b.innerHTML = '<p><b>Cookies de medição</b><br>Com a sua autorização, usamos o pixel da Meta para saber quais conteúdos e produtos são mais úteis para as lojas. Não enviamos seu nome, e-mail nem telefone. Você pode mudar a escolha em "Preferências de cookies", no fim da página.</p>' +
    '<div class="ckbtns"><button class="btn ghost" id="ckNao">Recusar</button><button class="btn p" id="ckSim">Aceitar</button></div>';
  $('#ckSim').onclick = function () { ckGravar('aceito'); b.remove(); var novo = !PX; pixelIniciar(); if (novo) px('PageView'); toast('Obrigado! Preferência salva.'); };
  $('#ckNao').onclick = function () { ckGravar('recusado'); b.remove(); if (PX && window.fbq) window.fbq('consent', 'revoke'); PX = false; toast('Preferência salva. Nada de medição.'); };
}
function px(ev, params, custom) {
  if (!PX || !window.fbq) return;
  var p = Object.assign({ origem: 'portal_lojistas', loja_id: (S.me.conta && S.me.conta.id) || '' }, params || {});
  window.fbq(custom ? 'trackCustom' : 'track', ev, p);
}

var S = { me: null, produtos: [], produtosTodos: [], compras: [], comprasTodas: [], insta: [], preview: null, conteudos: [], materiais: [], urls: {}, sel: {}, f: { tema: 'tudo', prod: null, cat: 'Todas', adm: 'todos', busca: '' }, draft: null };
var FMT = { feed_4x5: 'Feed 4:5', quadrado_1x1: 'Quadrado', stories_9x16: 'Stories', reels_9x16: 'Reels', outro: 'Outro' };
var TEMA = { campanha: 'Campanha', produto: 'Produto', data: 'Data comemorativa', shows: 'Indião nos shows', outro: 'Outro' };
var STATUS = { rascunho: ['Rascunho', ''], aguardando_aprovo: ['Aguardando aprovo do Yuri', 'w'], liberado: ['Liberado', 'ok'], expirado: ['Expirado', 'l'], ignorado: ['Ignorado', ''] };

var $ = function (s, el) { return (el || document).querySelector(s); };
var view = $('#view');
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function toast(m, ms) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, ms || 2600); }
function hoje() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function fmtData(s) { if (!s) return '—'; var d = new Date(s.length <= 10 ? s + 'T12:00:00' : s); return d.toLocaleDateString('pt-BR'); }
function papel() { return S.me && S.me.papel; }
function isStaff() { return papel() === 'gestor' || papel() === 'marketing'; }
function isGestor() { return papel() === 'gestor'; }
function isLojista() { return papel() === 'lojista'; }
function produto(sku) { return S.produtos.find(function (p) { return p.sku_base === sku; }); }
function chk(r) { if (r && r.error) { throw r.error; } return r ? r.data : null; }
function erro(e) { console.error(e); toast('Erro: ' + (e && (e.message || e.error_description) || e), 5000); }

// ---------- dados ----------
async function boot() {
  var me = chk(await sb.rpc('portal_boot'));
  S.me = me;
  if (!me || !me.papel) { renderSemAcesso(me && me.email); return; }
  $('#sair').classList.remove('hidden');
  $('#whoBox').textContent = (me.conta && me.conta.nome) || me.nome || me.email;
  await carregar();
  cookiesIniciar();
  window.addEventListener('hashchange', render);
  render();
}

async function carregar() {
  var r = await Promise.all([
    sb.from('portal_produtos').select('*').order('ordem').order('sku_base'),
    sb.from('portal_conteudos').select('*, portal_arquivos(*), portal_conteudo_skus(sku_base)').order('criado_em', { ascending: false }),
    sb.from('portal_compras').select('*').order('data', { ascending: false }),
    sb.from('portal_materiais').select('*').order('ordem').order('criado_em', { ascending: false }),
    sb.from('portal_instagram').select('*').order('ordem').order('criado_em', { ascending: false })
  ]);
  S.produtosTodos = chk(r[0]) || [];
  S.produtos = S.produtosTodos.filter(function (p) { return p.ativo; });
  S.conteudos = (chk(r[1]) || []).map(function (c) {
    c.arquivos = (c.portal_arquivos || []).sort(function (a, b) { return a.ordem - b.ordem || (a.criado_em < b.criado_em ? -1 : 1); });
    c.skus = (c.portal_conteudo_skus || []).map(function (x) { return x.sku_base; });
    return c;
  });
  S.comprasTodas = chk(r[2]) || [];
  S.compras = isLojista() ? S.comprasTodas : [];
  S.materiais = chk(r[3]) || [];
  S.insta = (chk(r[4]) || []).filter(function (x) { return x.ativo || isStaff(); });
  await assinar(S.conteudos.flatMap(function (c) { return c.arquivos.map(function (a) { return a.path; }); })
    .concat(S.produtosTodos.map(function (p) { return p.foto; }).filter(function (f) { return f && f.indexOf('img/') !== 0; }))
    .concat(S.insta.map(function (x) { return x.capa; }).filter(function (f) { return f && f.indexOf('img/') !== 0; })));
}

async function assinar(paths) {
  paths = paths.filter(function (p) { return p && !S.urls[p]; });
  for (var i = 0; i < paths.length; i += 100) {
    var r = await sb.storage.from(BUCKET).createSignedUrls(paths.slice(i, i + 100), 3600 * 6);
    (chk(r) || []).forEach(function (x) { if (x.signedUrl) S.urls[x.path] = x.signedUrl; });
  }
}

function visivel(c) {
  var h = hoje();
  return c.status === 'liberado' && (!c.publicar_em || c.publicar_em <= h) && (!c.expira_em || c.expira_em >= h);
}
function conteudosLojista() { return S.conteudos.filter(visivel); }
function comprasAtuais() { return isLojista() ? S.compras : (S.preview ? S.comprasTodas.filter(function (c) { return c.conta_id === S.preview.id; }) : []); }
function contaAtual() { return (S.me && S.me.conta) || S.preview || null; }
function fotoUrl(p) { if (!p || !p.foto) return ''; return p.foto.indexOf('img/') === 0 ? p.foto : (S.urls[p.foto] || ''); }
function minhasSkus() { var s = {}; comprasAtuais().forEach(function (c) { s[c.sku_base] = true; }); return s; }

function logEv(tipo, extra) {
  if (!isLojista()) return;
  var row = Object.assign({ email: (S.me.email || '').toLowerCase(), conta_id: S.me.conta ? S.me.conta.id : null, tipo: tipo }, extra || {});
  sb.from('portal_eventos').insert(row).then(function (r) { if (r.error) console.warn(r.error); });
  var mapa = { repor: 'LojistaRepor', quero: 'LojistaQuero', download: 'LojistaDownload', kit: 'LojistaDownload' };
  if (mapa[tipo]) px(mapa[tipo], { sku: row.sku_base || '', conteudo_id: row.conteudo_id || '' }, true);
}

// ---------- utilidades de mídia ----------
function capa(c) {
  var img = c.arquivos.find(function (a) { return a.tipo === 'imagem' && a.formato === 'feed_4x5'; }) || c.arquivos.find(function (a) { return a.tipo === 'imagem'; });
  if (img) return { tipo: 'imagem', url: S.urls[img.path] };
  var v = c.arquivos.find(function (a) { return a.tipo === 'video'; });
  if (v) return { tipo: 'video', url: S.urls[v.path] };
  return null;
}
function phHtml(c, cls) {
  var k = capa(c);
  if (!k) return '<div class="ph ' + (cls || '') + '"></div>';
  if (k.tipo === 'video') return '<div class="ph ' + (cls || '') + '"><video src="' + esc(k.url) + '#t=0.5" muted playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover"></video><div class="play">▶</div></div>';
  return '<div class="ph ' + (cls || '') + '" style="background-image:url(\'' + esc(k.url) + '\')"></div>';
}
function nomeArquivo(a, c) {
  var ext = (a.path.split('.').pop() || 'jpg').toLowerCase();
  var base = (c.skus[0] || 'indiao') + (a.cor ? '-' + nomeSeguro(a.cor) : '') + '-' + (FMT[a.formato] || 'arquivo').replace(/[^A-Za-z0-9]+/g, '') + '-' + a.id.slice(0, 4);
  return 'Indiao-' + base + '.' + ext;
}
async function baixarArquivo(a, c) {
  try {
    var r = chk(await sb.storage.from(BUCKET).createSignedUrl(a.path, 600, { download: nomeArquivo(a, c) }));
    var el = document.createElement('a'); el.href = r.signedUrl; el.rel = 'noopener'; document.body.appendChild(el); el.click(); el.remove();
    logEv('download', { conteudo_id: c.id, arquivo_id: a.id, sku_base: c.skus[0] || null });
  } catch (e) { erro(e); }
}
async function baixarKit(lista) {
  if (!window.JSZip) { toast('Não foi possível montar o arquivo .zip agora. Baixe item por item.'); return; }
  var zip = new JSZip(), n = 0, tot = lista.reduce(function (s, c) { return s + c.arquivos.length; }, 0);
  toast('Preparando o kit (' + tot + ' arquivos)…', 60000);
  try {
    for (var c of lista) {
      for (var a of c.arquivos) {
        var u = S.urls[a.path]; if (!u) continue;
        var b = await (await fetch(u)).blob();
        zip.file(nomeArquivo(a, c), b); n++;
      }
    }
    var blob = await zip.generateAsync({ type: 'blob' });
    var el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = 'Indiao-kit-' + hoje() + '.zip';
    document.body.appendChild(el); el.click(); el.remove();
    toast('Kit baixado (' + n + ' arquivos).');
    lista.forEach(function (c) { logEv('kit', { conteudo_id: c.id }); });
  } catch (e) { erro(e); }
}
function legendaPronta(c) {
  var conta = contaAtual() || {};
  return (c.legenda || '').replace(/\[nome da loja\]/gi, conta.nome || '[nome da loja]').replace(/\[cidade\]/gi, conta.cidade || '[cidade]');
}
function waRep(sku, tipo) {
  var p = produto(sku), loja = (contaAtual() || {}).nome || '';
  var txt = 'Olá! Sou da ' + loja + '. ' + (tipo === 'repor' ? 'Quero repor ' : 'Tenho interesse em ') + (p ? p.nome + ' ' + (p.cores ? '(' + p.cores + ') ' : '') : '') + '— REF ' + sku + '. Vi na Área do Lojista.';
  return 'https://wa.me/' + WA_REP + '?text=' + encodeURIComponent(txt);
}

// ---------- navegação ----------
function rota() { var h = location.hash.replace(/^#/, '') || '/'; return h.split('/').filter(Boolean); }
function navTabs() {
  var r = rota(), cur = r[0] === 'admin' ? 'admin/' + (r[1] || '') : (r[0] || '');
  var t = [];
  if (papel() !== 'vendas' || true) t.push(['', 'Início'], ['produtos', 'Produtos'], ['materiais', 'Materiais']);
  if (isStaff()) t.push(['admin/', 'Conteúdos'], ['admin/produtos', 'Produtos (admin)'], ['admin/instagram', 'Instagram'], ['admin/materiais', 'Mat. (admin)']);
  if (isGestor() || papel() === 'vendas') t.push(['admin/lojistas', 'Lojistas']);
  if (isStaff() || papel() === 'vendas') t.push(['admin/relatorio', 'Relatório']);
  function on(k) { return (k === cur || (k === '' && (cur === 'conteudo')) || (k === 'produtos' && cur === 'produto')) ? ' on' : ''; }
  $('#tabs').innerHTML = t.map(function (x) { return '<a class="' + on(x[0]) + '" href="#/' + x[0] + '">' + x[1] + '</a>'; }).join('');
  var b = [['', 'Início'], ['produtos', 'Produtos'], ['materiais', 'Materiais']];
  if (isStaff()) b.push(['admin/', 'Painel']);
  else if (papel() === 'vendas') b.push(['admin/lojistas', 'Lojistas']);
  var bn = $('#bnav'); bn.classList.remove('hidden');
  bn.innerHTML = b.map(function (x) { return '<a class="' + on(x[0]) + '" href="#/' + x[0] + '"><b>' + x[1] + '</b></a>'; }).join('');
  $('#brandSub').textContent = isStaff() ? 'Lojistas · Painel' : 'Área do Lojista';
}
function render() {
  if (!S.me || !S.me.papel) return;
  navTabs();
  var r = rota();
  px('PageView');
  window.scrollTo(0, 0);
  try {
    if (r[0] === 'conteudo') { renderConteudo(r[1]); return bannerPreview(); }
    if (r[0] === 'produtos') { renderProdutos(); return bannerPreview(); }
    if (r[0] === 'produto') { renderProduto(decodeURIComponent(r[1] || '')); return bannerPreview(); }
    if (r[0] === 'insta') { renderInsta(r[1]); return bannerPreview(); }
    if (r[0] === 'materiais') return renderMateriais();
    if (r[0] === 'admin') {
      if (r[1] === 'lojistas' && (isGestor() || papel() === 'vendas')) return renderLojistas();
      if (r[1] === 'relatorio' && (isStaff() || papel() === 'vendas')) return renderRelatorio();
      if (!isStaff()) { location.hash = '#/'; return; }
      if (r[1] === 'novo') return renderEditor(null);
      if (r[1] === 'editar') return renderEditor(r[2]);
      if (r[1] === 'lote') return renderLote();
      if (r[1] === 'materiais') return renderMatAdmin();
      if (r[1] === 'instagram') return renderInstagram();
      if (r[1] === 'produtos') return renderProdAdmin(r[2] ? decodeURIComponent(r[2]) : null);
      return renderAdmin();
    }
    renderInicio(); bannerPreview();
  } catch (e) { erro(e); }
}

// ---------- login ----------
function renderLogin(msg) {
  $('#bnav').classList.add('hidden'); $('#tabs').innerHTML = ''; $('#sair').classList.add('hidden'); $('#whoBox').textContent = ''; $('#rodape').classList.add('hidden');
  view.innerHTML = '<div class="login"><h1>Área do Lojista</h1><p class="sub">Conteúdo pronto para a sua loja postar a Indião.</p>' +
    '<div class="card"><label class="f">E-mail cadastrado</label><input class="inp" id="em" type="email" autocomplete="email" placeholder="seu@email.com">' +
    '<button class="btn p block" id="go" style="margin-top:12px">Receber link de acesso</button>' +
    '<div id="codeBox" class="hidden"><p class="sub" style="margin:12px 0 4px">Enviamos um link para o seu e-mail. Abra o link neste aparelho. Se o e-mail trouxer um código, digite abaixo:</p>' +
    '<input class="inp" id="cod" inputmode="numeric" maxlength="10" placeholder="Código"><button class="btn block" id="ok" style="margin-top:8px">Entrar com o código</button></div>' +
    (msg ? '<p class="warnbox">' + esc(msg) + '</p>' : '') +
    '<p class="sub" style="margin-top:14px;font-size:13px">Sem senha. Área para lojistas parceiros e convidados da Indião. Depois de entrar, pedimos sua autorização antes de usar cookies de medição. Ainda não é? <a href="https://indiaostore.com.br/pages/b2b">Quero revender</a></p></div></div>';
  $('#go').onclick = async function () {
    var em = $('#em').value.trim().toLowerCase(); if (!em) return;
    this.disabled = true;
    var r = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    this.disabled = false;
    if (r.error) { toast('Não foi possível enviar: ' + r.error.message, 6000); return; }
    $('#codeBox').classList.remove('hidden'); toast('Link enviado para ' + em);
  };
  $('#ok').onclick = async function () {
    var r = await sb.auth.verifyOtp({ email: $('#em').value.trim().toLowerCase(), token: $('#cod').value.trim(), type: 'email' });
    if (r.error) toast('Código inválido ou vencido.', 5000);
  };
}
function renderSemAcesso(email) {
  $('#sair').classList.remove('hidden');
  view.innerHTML = '<div class="login"><h1>Acesso não liberado</h1><div class="card"><p>O e-mail <b>' + esc(email || '') + '</b> ainda não tem acesso à Área do Lojista.</p>' +
    '<p class="sub">A área é exclusiva para lojistas parceiros. Fale com o seu representante para liberar.</p>' +
    '<a class="btn wa block" href="https://wa.me/' + WA_REP + '?text=' + encodeURIComponent('Olá! Quero acesso à Área do Lojista Indião com o e-mail ' + (email || '')) + '">Falar com o representante</a></div></div>';
}

// ---------- lojista: início ----------
function tileConteudo(c) {
  var fm = c.arquivos.map(function (a) { return a.formato; }).filter(function (v, i, s) { return s.indexOf(v) === i; });
  return '<a class="tile" href="#/conteudo/' + c.id + '">' + phHtml(c, 'r45') +
    '<div class="tx"><b>' + esc(c.titulo) + '</b><span>' + fm.map(function (f) { return FMT[f]; }).join(' · ') + '</span></div></a>';
}
function tileProduto(p, mine, nCont) {
  var selo = mine ? '<span class="tag t">Na sua loja</span>' : (p.selo === 'novidade' ? '<span class="tag">Novidade</span>' : p.selo === 'mais_pedido' ? '<span class="tag">Mais pedido</span>' : '');
  return '<a class="tile' + (mine ? ' mine' : '') + '" href="#/produto/' + encodeURIComponent(p.sku_base) + '"><div class="ph" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')"></div>' +
    '<div class="tx"><b>' + esc(p.nome) + '</b><span>' + esc(p.cores || '') + '</span><div style="margin-top:4px">' + selo + ' <span class="tag">' + nCont + ' conteúdo' + (nCont === 1 ? '' : 's') + '</span></div></div></a>';
}
function contPorSku() { var m = {}; conteudosLojista().forEach(function (c) { c.skus.forEach(function (s) { m[s] = (m[s] || 0) + 1; }); }); return m; }
// v1.4: todos os produtos, com os que a loja já tem primeiro
function produtosOrdenados(mine) {
  return S.produtos.filter(function (p) { return p.vender || mine[p.sku_base]; })
    .map(function (p, i) { return { p: p, i: i }; })
    .sort(function (a, b) { return (mine[b.p.sku_base] ? 1 : 0) - (mine[a.p.sku_base] ? 1 : 0) || a.i - b.i; })
    .map(function (x) { return x.p; });
}

// ---------- Instagram (grade no formato do perfil) ----------
var IG_PERFIL = 'https://www.instagram.com/indiaostore/';
var IG_PASSO = 9;
function igAtivos() { return S.insta.filter(function (x) { return x.ativo; }); }
function igCapaUrl(x) { if (!x || !x.capa) return ''; return x.capa.indexOf('img/') === 0 ? x.capa : (S.urls[x.capa] || ''); }
function igConteudo(x) {
  var c = x.conteudo_id && S.conteudos.find(function (c) { return c.id === x.conteudo_id; });
  if (!c) c = S.conteudos.find(function (c) { return c.ig_permalink && c.ig_permalink.replace(/\/?(\?.*)?$/, '/') === x.url; });
  return c && (isStaff() || visivel(c)) ? c : null;
}
function igTile(x) {
  var u = igCapaUrl(x), n = (x.skus || []).length;
  var ic = x.tipo === 'reel' || x.tipo === 'video' ? '▶' : x.tipo === 'carrossel' ? '❐' : '';
  return '<a class="igt" href="#/insta/' + x.id + '" style="' + (u ? "background-image:url('" + esc(u) + "')" : '') + '">' +
    (u ? '' : '<span class="igph">' + esc((x.legenda || x.titulo || 'Post do Instagram').slice(0, 90)) + '</span>') +
    (ic ? '<span class="igic">' + ic + '</span>' : '') +
    (n ? '<span class="igtag">🏷 ' + esc(n === 1 ? ((produto(x.skus[0]) || {}).nome || x.skus[0]).replace(/^Camiseta |^Boné |^Cropped /, '') : n + ' produtos') + '</span>' : '') + '</a>';
}
function igGrade(lista, limite, idMais) {
  var h = '<div class="ig">' + lista.slice(0, limite).map(igTile).join('') + '</div>';
  if (lista.length > limite) h += '<button class="btn block" id="' + idMais + '" style="margin-top:10px">Ver mais posts</button>';
  else h += '<a class="btn ghost block" style="margin-top:10px" target="_blank" rel="noopener" href="' + IG_PERFIL + '">Ver o perfil @indiaostore no Instagram ↗</a>';
  return h;
}

function renderInicio() {
  var lista = conteudosLojista(), kit = lista.filter(function (c) { return c.kit_semana; });
  var mine = minhasSkus(), cps = contPorSku();
  var nome = (contaAtual() || {}).nome || S.me.nome || '';
  var h = '<h1>Olá' + (nome ? ', ' + esc(nome) : '') + '</h1>';
  if (!isLojista() && !S.preview) h += '<p class="warnbox">Você está vendo a Área do Lojista como ' + esc(papel()) + ': aparece só o que está liberado e dentro da data. Para conferir o que uma loja vê (com "Das peças que você tem"), use <a href="#/admin/lojistas">Lojistas → Ver como esta loja</a>.</p>';
  if (kit.length) {
    var k = capa(kit[0]);
    var nArq = kit.reduce(function (s, c) { return s + c.arquivos.length; }, 0);
    h += '<h2>Kit da semana</h2><div class="hero" style="' + (k && k.tipo === 'imagem' ? "background-image:url('" + esc(k.url) + "')" : '') + '"><div class="in"><b>' + esc(kit[0].titulo) + '</b>' +
      '<div style="margin:6px 0 10px;font-size:13.5px">' + kit.length + ' conteúdo' + (kit.length > 1 ? 's' : '') + ' · ' + nArq + ' arquivos · legendas prontas</div>' +
      '<div class="row"><button class="btn t" id="kitZip">⬇ Baixar kit completo</button><a class="btn" href="#/conteudo/' + kit[0].id + '">Ver itens</a></div></div></div>';
  }
  // v1.4: carrossel com todos os produtos; os que a loja tem vêm primeiro, em destaque
  var prods = produtosOrdenados(mine), nMinhas = prods.filter(function (p) { return mine[p.sku_base]; }).length;
  h += '<div class="h2row"><h2>Produtos <small>' + (nMinhas ? nMinhas + ' na sua loja · ' : '') + prods.length + ' no total</small></h2><a class="sub" href="#/produtos">Ver todos →</a></div>';
  if (!nMinhas) h += '<p class="sub" style="margin-top:-4px">' + (S.me.conta && S.me.conta.cliente === false
    ? 'Baixe o que quiser para conhecer a marca e toque em <b>"Quero na minha loja"</b> para falar com o representante.'
    : 'Assim que os seus pedidos aparecerem aqui, as peças que você tem ficam em destaque no começo.') + '</p>';
  h += '<div class="carr">' + prods.map(function (p) { return tileProduto(p, !!mine[p.sku_base], cps[p.sku_base] || 0); }).join('') + '</div>';
  var igs = igAtivos();
  if (igs.length) {
    S.igN = S.igN || IG_PASSO;
    h += '<div class="h2row"><h2>No Instagram da Indião</h2><a class="sub" target="_blank" rel="noopener" href="' + IG_PERFIL + '">@indiaostore ↗</a></div>' +
      '<p class="sub" style="margin-top:-4px">Toque no post para ver os produtos marcados e baixar o conteúdo deles.</p>' + igGrade(igs, S.igN, 'igMais');
  }
  var temas = [['tudo', 'Tudo'], ['campanha', 'Campanhas'], ['produto', 'Produtos'], ['data', 'Datas'], ['shows', 'Indião nos shows'], ['f:reels_9x16', 'Reels'], ['f:stories_9x16', 'Stories'], ['f:feed_4x5', 'Feed']];
  var f = S.f.tema;
  var fl = lista.filter(function (c) {
    if (f === 'tudo') return true;
    if (f.indexOf('f:') === 0) return c.arquivos.some(function (a) { return a.formato === f.slice(2); });
    return c.tema === f;
  });
  h += '<h2>Explorar <small>' + fl.length + ' conteúdos</small></h2><div class="chips">' + temas.map(function (t) { return '<button class="chip' + (t[0] === f ? ' on' : '') + '" data-tema="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  h += fl.length ? '<div class="grid">' + fl.map(tileConteudo).join('') + '</div>' : '<div class="empty">Nenhum conteúdo neste filtro ainda. O time de Marketing publica novidades toda semana.</div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-tema]').forEach(function (b) { b.onclick = function () { S.f.tema = b.dataset.tema; var y = window.scrollY; renderInicio(); window.scrollTo(0, y); }; });
  var kz = $('#kitZip'); if (kz) kz.onclick = function () { baixarKit(kit); };
  var im = $('#igMais'); if (im) im.onclick = function () { S.igN += IG_PASSO; var y = window.scrollY; renderInicio(); window.scrollTo(0, y); };
}

// ---------- lojista: post do Instagram ----------
function renderInsta(id) {
  var x = S.insta.find(function (i) { return i.id === id; });
  if (!x || (!x.ativo && !isStaff())) { view.innerHTML = '<div class="empty">Post não encontrado.</div>'; return; }
  var mine = minhasSkus(), cps = contPorSku(), direto = igConteudo(x);
  if (!S.pxi) S.pxi = {};
  if (!S.pxi[id] && x.skus && x.skus.length) { S.pxi[id] = 1; px('ViewContent', { content_ids: x.skus, content_type: 'product', content_category: 'instagram' }); }
  var h = '<a href="javascript:history.back()" class="sub">← Voltar</a><div class="two" style="margin-top:8px"><div>' +
    '<blockquote class="instagram-media" data-instgrm-permalink="' + esc(x.url) + '" data-instgrm-version="14" style="background:#fff;border:0;margin:0 auto;max-width:540px;min-width:260px;width:100%">' +
    (igCapaUrl(x) ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener"><img src="' + esc(igCapaUrl(x)) + '" alt="" style="width:100%;display:block;border-radius:12px"></a>' : '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">Ver no Instagram</a>') +
    '</blockquote></div><div>';
  h += '<h1 style="margin-top:0">No Instagram da Indião</h1>' + (x.publicado_em ? '<p class="sub">Publicado em ' + fmtData(x.publicado_em) + '</p>' : '') +
    (x.legenda ? '<div class="cap">' + esc(x.legenda) + '</div>' : '');
  if (direto) h += '<a class="btn t block" style="margin-top:12px" href="#/conteudo/' + direto.id + '">⬇ Baixar este conteúdo</a>';
  h += '<h2>Produtos neste post <small>' + (x.skus || []).length + '</small></h2>';
  h += (x.skus || []).length ? x.skus.map(function (s) {
    var p = produto(s), n = cps[s] || 0, m = mine[s];
    var conts = conteudosLojista().filter(function (c) { return c.skus.indexOf(s) >= 0; });
    var melhor = direto && direto.skus.indexOf(s) >= 0 ? direto : conts[0];
    return '<div class="file igp"><div class="thumb" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')"></div><div class="nm"><a href="#/produto/' + encodeURIComponent(s) + '"><b>' + esc(p ? p.nome : s) + '</b></a><br><span class="sub" style="font-size:12px">REF ' + esc(s) + (m ? ' · na sua loja' : '') + '</span>' +
      '<div class="row" style="margin-top:6px">' + (melhor ? '<a class="btn sm t" href="#/conteudo/' + melhor.id + '">⬇ Baixar conteúdo</a>' : '') +
      '<a class="btn sm" href="#/produto/' + encodeURIComponent(s) + '">Ver todos os conteúdos (' + n + ')</a>' +
      '<a class="btn sm ' + (m ? '' : 'p') + '" target="_blank" rel="noopener" data-cta="' + (m ? 'repor' : 'quero') + '" data-sku="' + esc(s) + '" href="' + waRep(s, m ? 'repor' : 'quero') + '">' + (m ? 'Repor' : 'Quero') + '</a></div></div></div>';
  }).join('') : '<div class="empty">Este post não tem produto marcado.</div>';
  h += '<a class="btn ghost block" style="margin-top:12px" target="_blank" rel="noopener" href="' + esc(x.url) + '">Abrir no Instagram ↗</a>';
  if (isStaff()) h += '<a class="btn block" style="margin-top:8px" href="#/admin/instagram">Editar no painel</a>';
  h += '</div></div>';
  var outros = igAtivos().filter(function (i) { return i.id !== id; });
  if (outros.length) h += '<h2>Mais posts</h2>' + igGrade(outros, S.igN2 || IG_PASSO, 'igMais2');
  view.innerHTML = h;
  setTimeout(carregarEmbedIG, 0);
  view.querySelectorAll('[data-cta]').forEach(function (b) { b.onclick = function () { logEv(b.dataset.cta, { sku_base: b.dataset.sku }); }; });
  var im = $('#igMais2'); if (im) im.onclick = function () { S.igN2 = (S.igN2 || IG_PASSO) + IG_PASSO; var y = window.scrollY; renderInsta(id); window.scrollTo(0, y); };
}

// ---------- lojista: conteúdo ----------
function renderConteudo(id) {
  var c = S.conteudos.find(function (x) { return x.id === id; });
  if (!c || (!isStaff() && !visivel(c))) { view.innerHTML = '<div class="empty">Conteúdo não encontrado ou fora do ar.</div>'; return; }
  if (S.sel[id] === undefined) {
    var coresMinhas = comprasAtuais().filter(function (x) { return c.skus.indexOf(x.sku_base) >= 0 && x.cor; }).map(function (x) { return corBonita(x.cor).toLowerCase(); });
    var jm = c.arquivos.findIndex(function (x) { return x.cor && coresMinhas.indexOf(x.cor.toLowerCase()) >= 0; });
    S.sel[id] = jm >= 0 ? jm : 0;
  }
  if (!S.pxv) S.pxv = {};
  if (!S.pxv[id]) { S.pxv[id] = 1; px('ViewContent', { content_ids: c.skus, content_type: 'product', content_category: 'conteudo_' + c.tema }); }
  var i = S.sel[id] || 0, a = c.arquivos[i];
  var h = '<a href="javascript:history.back()" class="sub">← Voltar</a><h1>' + esc(c.titulo) + '</h1><div class="row" style="margin-bottom:10px"><span class="tag">' + esc(TEMA[c.tema] || c.tema) + '</span>' +
    (c.kit_semana ? '<span class="tag t">Kit da semana</span>' : '') + (isStaff() ? '<span class="tag ' + STATUS[c.status][1] + '">' + STATUS[c.status][0] + '</span>' : '') + '</div>';
  h += '<div class="two"><div>';
  if (a) {
    var u = S.urls[a.path];
    h += '<div class="preview">' + (a.tipo === 'video' ? '<video src="' + esc(u) + '" controls playsinline></video>' : '<img src="' + esc(u) + '" alt="">') + '</div>';
    h += '<div class="chips">' + c.arquivos.map(function (x, j) { return '<button class="chip' + (j === i ? ' on' : '') + '" data-i="' + j + '">' + (x.cor ? esc(x.cor) + ' · ' : '') + FMT[x.formato] + (x.tipo === 'video' ? ' ▶' : '') + '</button>'; }).join('') + '</div>';
    h += '<button class="btn t block" id="dl">⬇ Baixar no celular</button>';
    if (c.arquivos.length > 1) h += '<button class="btn block" id="dlAll" style="margin-top:8px">Baixar todos os formatos (.zip)</button>';
  } else h += '<div class="empty">Sem arquivos.</div>';
  h += '</div><div>';
  if (c.legenda) {
    h += '<h2 style="margin-top:0">Legenda pronta</h2><div class="cap">' + esc(legendaPronta(c)) + '</div>' +
      '<div class="row" style="margin-top:8px"><button class="btn" id="cp">Copiar legenda</button><a class="btn wa" id="waL" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(legendaPronta(c)) + '">Enviar no WhatsApp</a></div>';
  }
  if (c.skus.length) {
    var mine = minhasSkus();
    h += '<h2>Peças no conteúdo</h2>' + c.skus.map(function (s) {
      var p = produto(s), m = mine[s];
      return '<div class="file"><div class="thumb" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')"></div><div class="nm"><a href="#/produto/' + encodeURIComponent(s) + '"><b>' + esc(p ? p.nome : s) + '</b></a><br><span class="sub" style="font-size:12px">REF ' + esc(s) + (m ? ' · na sua loja' : '') + '</span></div>' +
        '<a class="btn sm ' + (m ? 't' : 'p') + '" target="_blank" rel="noopener" data-cta="' + (m ? 'repor' : 'quero') + '" data-sku="' + esc(s) + '" href="' + waRep(s, m ? 'repor' : 'quero') + '">' + (m ? 'Repor' : 'Quero') + '</a></div>';
    }).join('');
  }
  h += '<p class="sub" style="margin-top:14px;font-size:13px">Dica: marque @indiaostore no post. A gente reposta as melhores lojas.' + (c.ig_permalink ? ' <a target="_blank" rel="noopener" href="' + esc(c.ig_permalink) + '">Ver no nosso Instagram</a>' : '') + '</p>';
  if (isStaff()) h += '<a class="btn" href="#/admin/editar/' + c.id + '">Editar no painel</a>';
  h += '</div></div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-i]').forEach(function (b) { b.onclick = function () { S.sel[id] = +b.dataset.i; renderConteudo(id); }; });
  if ($('#dl')) $('#dl').onclick = function () { baixarArquivo(a, c); };
  if ($('#dlAll')) $('#dlAll').onclick = function () { baixarKit([c]); };
  if ($('#cp')) $('#cp').onclick = function () { navigator.clipboard.writeText(legendaPronta(c)).then(function () { toast('Legenda copiada'); }); logEv('copiar_legenda', { conteudo_id: c.id }); };
  if ($('#waL')) $('#waL').onclick = function () { logEv('whatsapp', { conteudo_id: c.id }); };
  view.querySelectorAll('[data-cta]').forEach(function (b) { b.onclick = function () { logEv(b.dataset.cta, { sku_base: b.dataset.sku, conteudo_id: c.id }); }; });
}

// ---------- lojista: produtos ----------
function renderProdutos() {
  var mine = minhasSkus(), cps = contPorSku();
  if (!S.f.prod) S.f.prod = 'todos';   // v1.4: todos por padrão, com os da loja primeiro
  var cats = ['Todas'].concat(S.produtos.map(function (p) { return p.categoria; }).filter(function (v, i, s) { return s.indexOf(v) === i; }));
  var nM = S.produtos.filter(function (p) { return mine[p.sku_base]; }).length;
  var nNao = S.produtos.filter(function (p) { return !mine[p.sku_base] && p.vender; }).length;
  var lst = produtosOrdenados(mine).filter(function (p) {
    if (S.f.prod === 'minha' && !mine[p.sku_base]) return false;
    if (S.f.prod === 'nao' && mine[p.sku_base]) return false;
    return S.f.cat === 'Todas' || p.categoria === S.f.cat;
  });
  var nT = produtosOrdenados(mine).length;
  var h = '<h1>Produtos</h1><p class="sub">Todos os produtos, com conteúdo para baixar.' + (nM ? ' Os que você já tem na loja aparecem primeiro, em destaque.' : '') + '</p>' +
    '<div class="chips">' + [['todos', 'Todos (' + nT + ')'], ['minha', 'Na minha loja (' + nM + ')'], ['nao', 'Ainda não tenho (' + nNao + ')']].map(function (t) { return '<button class="chip' + (S.f.prod === t[0] ? ' on' : '') + '" data-p="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="chips">' + cats.map(function (c) { return '<button class="chip' + (S.f.cat === c ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
  h += lst.length ? '<div class="grid">' + lst.map(function (p) { return tileProduto(p, !!mine[p.sku_base], cps[p.sku_base] || 0); }).join('') + '</div>'
    : '<div class="empty">' + (S.f.prod === 'minha' ? 'Ainda não encontramos pedidos da sua loja aqui. Veja "Todos".' : 'Nada neste filtro.') + '</div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.f.prod = b.dataset.p; renderProdutos(); }; });
  view.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { S.f.cat = b.dataset.c; renderProdutos(); }; });
}
function renderProduto(sku) {
  var p = produto(sku); if (!p) { view.innerHTML = '<div class="empty">Produto não encontrado.</div>'; return; }
  var comp = comprasAtuais().filter(function (c) { return c.sku_base === sku; }), m = comp.length > 0;
  px('ViewContent', { content_ids: [sku], content_type: 'product', content_category: p.categoria });
  var conts = conteudosLojista().filter(function (c) { return c.skus.indexOf(sku) >= 0; });
  var h = '<a href="#/produtos" class="sub">← Produtos</a><div class="two" style="margin-top:8px"><div><div class="preview" style="background:#fff">' + (fotoUrl(p) ? '<img src="' + esc(fotoUrl(p)) + '" alt="">' : '<div style="padding:60px;color:#999">Sem foto</div>') + '</div></div><div>' +
    '<h1>' + esc(p.nome) + '</h1><div class="row"><span class="tag t" style="background:none;color:var(--terra);padding:0;font-size:13px">REF ' + esc(sku) + '</span>' + (p.selo === 'novidade' ? '<span class="tag">Novidade</span>' : '') + '</div>' +
    '<div style="margin:10px 0">' + [['Cores', p.cores], ['Tamanhos', p.tamanhos], ['Grade', p.grade], ['Material', p.material], ['Coleção', p.colecao]].filter(function (x) { return x[1]; }).map(function (x) { return '<p class="kv"><b>' + x[0] + ':</b> ' + esc(x[1]) + '</p>'; }).join('') + '</div>';
  if (m) {
    var ult = comp[0], porCor = {};
    comp.forEach(function (c) { var k = c.cor || 'Peças'; porCor[k] = (porCor[k] || 0) + Number(c.qtd || 0); });
    h += '<div class="mine-box"><b>Na sua loja</b><br>Último pedido: ' + fmtData(ult.data) + (ult.nf ? ' · NF ' + esc(ult.nf) : '') + '<br>' + Object.keys(porCor).map(function (k) { return esc(k) + ': ' + porCor[k] + ' peças'; }).join(' · ') + '</div>';
  }
  h += '<a class="btn ' + (m ? 't' : 'p') + ' block" style="margin-top:12px" target="_blank" rel="noopener" id="cta" href="' + waRep(sku, m ? 'repor' : 'quero') + '">' + (m ? 'Repor este produto' : 'Quero na minha loja') + '</a>' +
    '<p class="sub" style="font-size:12.5px;margin-top:6px">Abre o WhatsApp do representante com a referência na mensagem.</p></div></div>';
  h += '<h2>Conteúdos deste produto <small>' + conts.length + '</small></h2>' + (conts.length ? '<div class="grid">' + conts.map(tileConteudo).join('') + '</div>' : '<div class="empty">Ainda sem conteúdo publicado para este produto.</div>');
  view.innerHTML = h;
  $('#cta').onclick = function () { logEv(m ? 'repor' : 'quero', { sku_base: sku }); };
}

// ---------- lojista: materiais ----------
function renderMateriais() {
  var l = S.materiais.filter(function (x) { return x.ativo; });
  var h = '<h1>Materiais</h1><p class="sub">Catálogos, guia de medidas, logos e selo de revendedor oficial.</p>';
  h += l.length ? l.map(function (x) {
    return '<div class="file"><div class="thumb" style="display:grid;place-items:center;font-size:12px;font-weight:700">' + esc((x.path.split('.').pop() || '').toUpperCase()) + '</div><div class="nm"><b>' + esc(x.titulo) + '</b><br><span class="sub" style="font-size:12px">' + esc(x.descricao || '') + (x.bytes ? ' · ' + (x.bytes / 1048576).toFixed(1) + ' MB' : '') + '</span></div><button class="btn sm t" data-m="' + x.id + '">Baixar</button></div>';
  }).join('') : '<div class="empty">Os materiais entram aqui em breve.</div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-m]').forEach(function (b) {
    b.onclick = async function () {
      var x = S.materiais.find(function (m) { return m.id === b.dataset.m; });
      try { var r = chk(await sb.storage.from(BUCKET).createSignedUrl(x.path, 600, { download: x.path.split('/').pop() })); location.href = r.signedUrl; logEv('download', {}); } catch (e) { erro(e); }
    };
  });
}

// ---------- painel: conteúdos ----------
function renderAdmin() {
  var f = S.f.adm, q = S.f.busca.trim().toUpperCase();
  var cont = S.conteudos.filter(function (c) {
    if (f !== 'todos' && c.status !== f) return false;
    if (q && !(c.skus.some(function (s) { return s.indexOf(q) >= 0; }) || c.titulo.toUpperCase().indexOf(q) >= 0)) return false;
    return true;
  });
  var n = function (s) { return S.conteudos.filter(function (c) { return c.status === s; }).length; };
  var h = '<h1>Conteúdos</h1><div class="row" style="margin-bottom:8px"><a class="btn t" href="#/admin/novo">+ Novo conteúdo</a><a class="btn" href="#/admin/lote">Upload em lote por SKU</a><a class="btn ghost" href="#/admin/instagram">Importar do Instagram</a></div>' +
    '<div class="chips">' + [['todos', 'Todos (' + S.conteudos.length + ')'], ['rascunho', 'Rascunho (' + n('rascunho') + ')'], ['aguardando_aprovo', 'Aguardando aprovo (' + n('aguardando_aprovo') + ')'], ['liberado', 'Liberados (' + n('liberado') + ')'], ['expirado', 'Expirados (' + n('expirado') + ')']].map(function (t) { return '<button class="chip' + (f === t[0] ? ' on' : '') + '" data-f="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<input class="inp" id="busca" placeholder="Buscar por SKU ou título" value="' + esc(S.f.busca) + '" style="margin-bottom:10px">';
  if (!cont.length) h += '<div class="empty">Nenhum conteúdo aqui. Comece por "+ Novo conteúdo" ou "Upload em lote por SKU".</div>';
  else h += '<div style="overflow-x:auto"><table class="t"><tr><th></th><th>Conteúdo</th><th>SKUs</th><th>Status</th><th>Arquivos</th><th></th></tr>' + cont.map(function (c) {
    var k = capa(c);
    return '<tr><td><div class="thumb" style="' + (k && k.tipo === 'imagem' ? "background-image:url('" + esc(k.url) + "')" : '') + '">' + (k && k.tipo === 'video' ? '▶' : '') + '</div></td><td><b>' + esc(c.titulo) + '</b><br><span class="sub" style="font-size:12px">' + esc(TEMA[c.tema]) + (c.kit_semana ? ' · kit da semana' : '') + (c.tem_indiao ? ' · com o Indião' : '') + (c.tem_musica ? ' · com música' : '') + '</span></td>' +
      '<td>' + c.skus.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join(' ') + '</td><td><span class="tag ' + STATUS[c.status][1] + '">' + STATUS[c.status][0] + '</span></td><td>' + c.arquivos.length + '</td>' +
      '<td class="row" style="flex-wrap:nowrap"><a class="btn sm" href="#/admin/editar/' + c.id + '">Editar</a>' + (isGestor() && c.status === 'aguardando_aprovo' ? '<button class="btn sm t" data-ap="' + c.id + '">Aprovar</button>' : '') + '</td></tr>';
  }).join('') + '</table></div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { S.f.adm = b.dataset.f; renderAdmin(); }; });
  $('#busca').oninput = function () { S.f.busca = this.value; clearTimeout(this._t); var el = this; this._t = setTimeout(function () { renderAdmin(); var x = $('#busca'); x.focus(); x.setSelectionRange(el.value.length, el.value.length); }, 350); };
  view.querySelectorAll('[data-ap]').forEach(function (b) { b.onclick = function () { mudarStatus(b.dataset.ap, 'liberado'); }; });
}
async function mudarStatus(id, st) {
  try {
    chk(await sb.from('portal_conteudos').update({ status: st }).eq('id', id));
    toast(st === 'liberado' ? 'Liberado para os lojistas' : 'Status atualizado');
    await carregar(); render();
  } catch (e) { erro(e); }
}

// ---------- painel: editor ----------
function skuDoArquivo(nome) {
  var t = String(nome).toUpperCase().split(/[-_ .]/)[0];
  return t && produto(t) ? t : null;
}
var VISTAS = /^(frente|costas|lateral|detalhe|traseira|interna|modelo|lifestyle|feed|stories|reels|foto|man|fem)$/i;
function corBonita(c) { return c.replace(/\+/g, ' e ').replace(/([a-zà-ÿ])([A-Z])/g, '$1 $2').replace(/OffWhite/i, 'Off White').trim(); }
function corDoArquivo(nome) {
  var p = String(nome).replace(/\.[^.]+$/, '').split(/[-_]/);
  if (p.length < 3 || !/^[A-Za-z]+\d+$/.test(p[0])) return null;
  var c = p[1];
  if (/^\d+$/.test(c) || VISTAS.test(c)) return null;
  return corBonita(c);
}
function formatoPor(w, h, tipo) {
  if (!w || !h) return 'outro';
  var r = w / h;
  if (Math.abs(r - 0.8) < 0.04) return 'feed_4x5';
  if (Math.abs(r - 1) < 0.04) return 'quadrado_1x1';
  if (Math.abs(r - 0.5625) < 0.04) return tipo === 'video' ? 'reels_9x16' : 'stories_9x16';
  return 'outro';
}
function medir(file) {
  return new Promise(function (res) {
    var url = URL.createObjectURL(file);
    if (file.type.indexOf('video') === 0) {
      var v = document.createElement('video'); v.preload = 'metadata';
      v.onloadedmetadata = function () { res({ w: v.videoWidth, h: v.videoHeight, url: url }); };
      v.onerror = function () { res({ w: 0, h: 0, url: url }); }; v.src = url;
    } else {
      var im = new Image(); im.onload = function () { res({ w: im.naturalWidth, h: im.naturalHeight, url: url }); };
      im.onerror = function () { res({ w: 0, h: 0, url: url }); }; im.src = url;
    }
  });
}
async function prepararArquivos(files, d) {
  for (var f of files) {
    if (!/^(image\/(jpeg|png|webp)|video\/(mp4|quicktime)|application\/pdf)$/.test(f.type)) { toast('Formato não aceito: ' + f.name, 4000); continue; }
    if (f.size > MAX_BYTES) { toast(f.name + ' tem mais de 50 MB. Comprima antes de subir.', 6000); continue; }
    var tipo = f.type.indexOf('video') === 0 ? 'video' : 'imagem', m = await medir(f);
    d.novos.push({ file: f, tipo: tipo, w: m.w, h: m.h, url: m.url, formato: formatoPor(m.w, m.h, tipo), cor: corDoArquivo(f.name) });
    var s = skuDoArquivo(f.name); if (s && d.skus.indexOf(s) < 0) d.skus.push(s);
  }
}
function renderEditor(id) {
  var c = id ? S.conteudos.find(function (x) { return x.id === id; }) : null;
  if (id && !c) { view.innerHTML = '<div class="empty">Conteúdo não encontrado.</div>'; return; }
  if (!S.draft || S.draft.id !== (id || null)) {
    S.draft = { id: id || null, titulo: c ? c.titulo : '', tema: c ? c.tema : 'produto', legenda: c ? (c.legenda || '') : 'Chegou na [nome da loja]: [produto] da @indiaostore. Algodão pima, do P ao GG. Vem garantir a sua! 📍[cidade]\n\n#indiaostore #modacountry',
      skus: c ? c.skus.slice() : [], tem_indiao: c ? c.tem_indiao : false, tem_musica: c ? c.tem_musica : false, kit_semana: c ? c.kit_semana : false,
      publicar_em: c ? (c.publicar_em || '') : '', expira_em: c ? (c.expira_em || '') : '', ig_permalink: c ? (c.ig_permalink || '') : '',
      existentes: c ? c.arquivos.map(function (a) { return Object.assign({}, a); }) : [], remover: [], novos: [] };
  }
  var d = S.draft, temVideo = d.existentes.some(function (a) { return a.tipo === 'video'; }) || d.novos.some(function (a) { return a.tipo === 'video'; });
  var dup = c ? [] : S.conteudos.filter(function (x) { return x.titulo.trim().toLowerCase() === d.titulo.trim().toLowerCase() && d.titulo.trim(); });
  var nomesNovos = d.novos.map(function (n) { return n.file.name; });
  var dupArq = S.conteudos.filter(function (x) { return x.id !== d.id && x.arquivos.some(function (a) { return nomesNovos.indexOf(a.nome_original) >= 0; }); });
  var h = '<a href="#/admin/" class="sub">← Conteúdos</a><h1>' + (c ? 'Editar conteúdo' : 'Novo conteúdo') + '</h1>' + (c ? '<span class="tag ' + STATUS[c.status][1] + '">' + STATUS[c.status][0] + '</span>' + (c.aprovado_por ? ' <span class="sub" style="font-size:12px">aprovado por ' + esc(c.aprovado_por) + ' em ' + fmtData(c.aprovado_em) + '</span>' : '') : '');
  h += '<div class="two" style="margin-top:10px"><div class="card">' +
    '<label class="f">Título</label><input class="inp" id="e_tit" value="' + esc(d.titulo) + '" placeholder="Ex.: Cabeça de Boi · fotos de produto">' +
    '<label class="f">Tema</label><select class="inp" id="e_tema">' + Object.keys(TEMA).map(function (k) { return '<option value="' + k + '"' + (d.tema === k ? ' selected' : '') + '>' + TEMA[k] + '</option>'; }).join('') + '</select>' +
    '<label class="f">Legenda modelo · use [nome da loja] e [cidade] · sem preço</label><textarea class="inp" id="e_leg">' + esc(d.legenda) + '</textarea>' +
    '<label class="f">SKUs (lista de produtos do Tiny)</label><div class="ac"><input class="inp" id="e_sku" placeholder="Digite o SKU ou o nome" autocomplete="off"><div class="list hidden" id="e_list"></div></div>' +
    '<div id="e_skus">' + d.skus.map(function (s) { return '<span class="skuchip">' + esc(s) + ' · ' + esc((produto(s) || {}).nome || '?') + '<button data-rs="' + esc(s) + '">×</button></span>'; }).join('') + '</div>' +
    '<label class="check"><input type="checkbox" id="e_ind"' + (d.tem_indiao ? ' checked' : '') + '><span><b>Tem o Indião</b> (parceria). Conteúdo exclusivo de show liberado pelo Yuri; passa pelo aprovo dele.</span></label>' +
    '<label class="check"><input type="checkbox" id="e_mus"' + (d.tem_musica ? ' checked' : '') + '><span><b>Tem música</b>. Vídeo com música não vai para o lojista: suba a versão sem áudio.</span></label>' +
    '<label class="check"><input type="checkbox" id="e_kit"' + (d.kit_semana ? ' checked' : '') + '><span>Colocar no <b>kit da semana</b></span></label>' +
    '<div class="row"><div style="flex:1;min-width:140px"><label class="f">Publicar em</label><input class="inp" type="date" id="e_pub" value="' + esc(d.publicar_em) + '"></div><div style="flex:1;min-width:140px"><label class="f">Expira em</label><input class="inp" type="date" id="e_exp" value="' + esc(d.expira_em) + '"></div></div>' +
    '<label class="f">Link do post no Instagram (opcional)</label><input class="inp" id="e_ig" value="' + esc(d.ig_permalink) + '" placeholder="https://www.instagram.com/p/…">' +
    '</div><div>' +
    '<div class="drop" id="drop">Arraste fotos e vídeos aqui ou <label style="text-decoration:underline;cursor:pointer">escolha os arquivos<input type="file" id="e_files" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime" class="hidden"></label><br><span style="font-size:12.5px">Os formatos do mesmo material ficam juntos neste conteúdo (feed 4:5, quadrado, stories, reels). O SKU é lido do nome do arquivo. Até 50 MB por arquivo.</span></div>' +
    '<div class="files">' + d.existentes.map(function (a, j) { return fileRow(S.urls[a.path], a.tipo, a.nome_original || a.path.split('/').pop(), a.formato, 'x' + j, a.largura, a.altura, a.cor); }).join('') +
    d.novos.map(function (a, j) { return fileRow(a.url, a.tipo, a.file.name + ' (novo)', a.formato, 'n' + j, a.w, a.h, a.cor); }).join('') + '</div>';
  if (d.tem_musica && temVideo) h += '<p class="warnbox">Este conteúdo tem vídeo marcado com música: ele não pode ser liberado. Suba a versão sem áudio e desmarque "tem música".</p>';
  if (dup.length) h += '<p class="warnbox">Já existe um conteúdo com este título: ' + dup.map(function (x) { return '<a href="#/admin/editar/' + x.id + '">' + esc(x.titulo) + '</a>'; }).join(', ') + '.</p>';
  if (dupArq.length) h += '<p class="warnbox">Aviso de duplicado: arquivo com o mesmo nome já está em ' + dupArq.map(function (x) { return '<a href="#/admin/editar/' + x.id + '">' + esc(x.titulo) + '</a>'; }).join(', ') + '.</p>';
  h += '<div class="row" style="margin-top:14px"><button class="btn" id="s_ras">Salvar rascunho</button><button class="btn p" id="s_apr">Salvar e enviar para aprovo do Yuri</button>' +
    (isGestor() ? '<button class="btn t" id="s_lib"' + (d.tem_musica && temVideo ? ' disabled' : '') + '>Aprovar e liberar</button>' : '') + '</div>' +
    (c ? '<div class="row" style="margin-top:10px">' + (c.status === 'liberado' ? '<button class="btn sm" id="s_exp">Tirar do ar (expirar)</button>' : '') + '<a class="btn sm" href="#/conteudo/' + c.id + '">Ver como lojista</a><button class="btn sm" id="s_del" style="border-color:var(--late);color:var(--late)">Excluir</button></div>' : '') +
    '<p class="sub" id="s_prog" style="margin-top:8px"></p></div></div>';
  view.innerHTML = h;
  function sync() { d.titulo = $('#e_tit').value; d.tema = $('#e_tema').value; d.legenda = $('#e_leg').value; d.tem_indiao = $('#e_ind').checked; d.tem_musica = $('#e_mus').checked; d.kit_semana = $('#e_kit').checked; d.publicar_em = $('#e_pub').value; d.expira_em = $('#e_exp').value; d.ig_permalink = $('#e_ig').value.trim(); }
  ['e_tit', 'e_tema', 'e_leg', 'e_ind', 'e_kit', 'e_pub', 'e_exp', 'e_ig'].forEach(function (k) { $('#' + k).onchange = sync; });
  $('#e_mus').onchange = function () { sync(); renderEditor(id); };
  var inp = $('#e_sku'), lst = $('#e_list');
  inp.oninput = function () {
    var q = inp.value.trim().toUpperCase(); if (!q) { lst.classList.add('hidden'); return; }
    var r = S.produtos.filter(function (p) { return (p.sku_base.indexOf(q) >= 0 || p.nome.toUpperCase().indexOf(q) >= 0) && d.skus.indexOf(p.sku_base) < 0; }).slice(0, 12);
    lst.innerHTML = r.length ? r.map(function (p) { return '<div data-as="' + esc(p.sku_base) + '"><b>' + esc(p.sku_base) + '</b> · ' + esc(p.nome) + ' · ' + esc(p.cores || '') + '</div>'; }).join('') : '<div>Nenhum SKU com esse texto</div>';
    lst.classList.remove('hidden');
    lst.querySelectorAll('[data-as]').forEach(function (x) { x.onclick = function () { sync(); d.skus.push(x.dataset.as); renderEditor(id); }; });
  };
  view.querySelectorAll('[data-rs]').forEach(function (b) { b.onclick = function () { sync(); d.skus = d.skus.filter(function (s) { return s !== b.dataset.rs; }); renderEditor(id); }; });
  view.querySelectorAll('[data-fmt]').forEach(function (s) {
    s.onchange = function () { var k = s.dataset.fmt, j = +k.slice(1); (k[0] === 'x' ? d.existentes : d.novos)[j].formato = s.value; };
  });
  view.querySelectorAll('[data-cor]').forEach(function (s) {
    s.onchange = function () { var k = s.dataset.cor, j = +k.slice(1); (k[0] === 'x' ? d.existentes : d.novos)[j].cor = s.value.trim() || null; };
  });
  view.querySelectorAll('[data-rm]').forEach(function (b) {
    b.onclick = function () { sync(); var k = b.dataset.rm, j = +k.slice(1); if (k[0] === 'x') { d.remover.push(d.existentes[j]); d.existentes.splice(j, 1); } else d.novos.splice(j, 1); renderEditor(id); };
  });
  var drop = $('#drop');
  drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('on'); };
  drop.ondragleave = function () { drop.classList.remove('on'); };
  drop.ondrop = async function (e) { e.preventDefault(); sync(); await prepararArquivos(e.dataTransfer.files, d); renderEditor(id); };
  $('#e_files').onchange = async function () { sync(); await prepararArquivos(this.files, d); renderEditor(id); };
  $('#s_ras').onclick = function () { sync(); salvar(c, 'rascunho'); };
  $('#s_apr').onclick = function () { sync(); salvar(c, 'aguardando_aprovo'); };
  if ($('#s_lib')) $('#s_lib').onclick = function () { sync(); salvar(c, 'liberado'); };
  if ($('#s_exp')) $('#s_exp').onclick = function () { mudarStatus(c.id, 'expirado'); };
  if ($('#s_del')) $('#s_del').onclick = function () { excluir(c); };
}
function fileRow(url, tipo, nome, fmt, key, w, h, cor) {
  return '<div class="file">' + (tipo === 'video' ? '<video class="thumb" src="' + esc(url) + '#t=0.5" muted preload="metadata"></video>' : '<div class="thumb" style="background-image:url(\'' + esc(url) + '\')"></div>') +
    '<div class="nm">' + esc(nome) + '<br><span class="sub" style="font-size:11.5px">' + (w && h ? w + '×' + h : '') + ' · ' + tipo + '</span></div>' +
    '<select class="inp" style="width:auto;padding:6px" data-fmt="' + key + '">' + Object.keys(FMT).map(function (k) { return '<option value="' + k + '"' + (k === fmt ? ' selected' : '') + '>' + FMT[k] + '</option>'; }).join('') + '</select>' +
    '<input class="inp" style="width:110px;padding:6px" data-cor="' + key + '" value="' + esc(cor || '') + '" placeholder="Cor">' +
    '<button class="btn sm ghost" data-rm="' + key + '">×</button></div>';
}
function nomeSeguro(n) { return n.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80); }
async function subirArquivos(cid, novos, prog) {
  var ordem = 0;
  for (var a of novos) {
    var path = 'conteudos/' + cid + '/' + Date.now() + '-' + nomeSeguro(a.file.name);
    if (prog) prog('Enviando ' + a.file.name + '…');
    chk(await sb.storage.from(BUCKET).upload(path, a.file, { contentType: a.file.type, upsert: false }));
    chk(await sb.from('portal_arquivos').insert({ conteudo_id: cid, formato: a.formato, tipo: a.tipo, path: path, nome_original: a.file.name, largura: a.w || null, altura: a.h || null, bytes: a.file.size, ordem: ordem++, cor: a.cor || null }));
  }
}
async function salvar(c, status) {
  var d = S.draft, prog = function (m) { var p = $('#s_prog'); if (p) p.textContent = m; };
  if (!d.titulo.trim()) { toast('Dê um título ao conteúdo.'); return; }
  if (!d.existentes.length && !d.novos.length) { toast('Adicione pelo menos um arquivo.'); return; }
  if (/R\$\s?\d/.test(d.legenda)) { toast('A legenda não pode ter preço.', 4000); return; }
  view.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
  try {
    var row = { titulo: d.titulo.trim(), tema: d.tema, legenda: d.legenda, tem_indiao: d.tem_indiao, tem_musica: d.tem_musica, kit_semana: d.kit_semana,
      publicar_em: d.publicar_em || null, expira_em: d.expira_em || null, ig_permalink: d.ig_permalink || null };
    var liberar = status === 'liberado';
    var stInicial = liberar ? (c && c.status === 'liberado' ? 'liberado' : 'aguardando_aprovo') : status;
    // conteúdo já liberado: o gestor edita e mantém no ar; o Marketing edita e volta para o aprovo do Yuri
    if (c && c.status === 'liberado' && !liberar) stInicial = isGestor() && status === 'rascunho' ? 'liberado' : 'aguardando_aprovo';
    var id = c ? c.id : null;
    if (c) chk(await sb.from('portal_conteudos').update(Object.assign(row, { status: stInicial })).eq('id', id));
    else { var r = chk(await sb.from('portal_conteudos').insert(Object.assign(row, { status: stInicial, criado_por: S.me.email })).select('id').single()); id = r.id; }
    for (var a of d.existentes) chk(await sb.from('portal_arquivos').update({ formato: a.formato, cor: a.cor || null }).eq('id', a.id));
    for (var x of d.remover) { await sb.storage.from(BUCKET).remove([x.path]); chk(await sb.from('portal_arquivos').delete().eq('id', x.id)); }
    await subirArquivos(id, d.novos, prog);
    chk(await sb.from('portal_conteudo_skus').delete().eq('conteudo_id', id));
    if (d.skus.length) chk(await sb.from('portal_conteudo_skus').insert(d.skus.map(function (s) { return { conteudo_id: id, sku_base: s }; })));
    if (liberar && stInicial !== 'liberado') chk(await sb.from('portal_conteudos').update({ status: 'liberado' }).eq('id', id));
    S.draft = null; toast(liberar ? 'Salvo e liberado para os lojistas' : status === 'aguardando_aprovo' ? 'Enviado para o aprovo do Yuri' : 'Rascunho salvo');
    await carregar(); location.hash = '#/admin/';
  } catch (e) { erro(e); view.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); }
}
async function excluir(c) {
  if (!confirm('Excluir "' + c.titulo + '" e os ' + c.arquivos.length + ' arquivos? Não dá para desfazer.')) return;
  try {
    if (c.arquivos.length) await sb.storage.from(BUCKET).remove(c.arquivos.map(function (a) { return a.path; }));
    chk(await sb.from('portal_conteudos').delete().eq('id', c.id));
    S.draft = null; toast('Conteúdo excluído'); await carregar(); location.hash = '#/admin/';
  } catch (e) { erro(e); }
}

// ---------- painel: upload em lote ----------
function renderLote() {
  var L = S.lote || (S.lote = { grupos: {}, sem: [] });
  var ks = Object.keys(L.grupos);
  var h = '<a href="#/admin/" class="sub">← Conteúdos</a><h1>Upload em lote por SKU</h1><p class="sub">Escolha a pasta de um ou vários SKUs (ou os arquivos). O portal lê o SKU pelo nome do arquivo (ex.: BBSAXI1-01-frente.png) e cria um conteúdo por SKU, como rascunho, com os formatos juntos.</p>' +
    '<div class="row"><label class="btn">Escolher pasta<input type="file" id="l_dir" webkitdirectory multiple class="hidden"></label><label class="btn">Escolher arquivos<input type="file" id="l_files" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime" class="hidden"></label>' + (ks.length ? '<button class="btn ghost" id="l_limpar">Limpar</button>' : '') + '</div>';
  if (ks.length) {
    h += '<table class="t" style="margin-top:12px"><tr><th>SKU</th><th>Produto</th><th>Arquivos</th><th>Formatos</th></tr>' + ks.map(function (k) {
      var g = L.grupos[k], p = produto(k);
      return '<tr><td><b>' + esc(k) + '</b></td><td>' + esc(p.nome) + ' · ' + esc(p.cores || '') + '</td><td>' + g.length + (g.some(function (a) { return a.cor; }) ? '<br><span class="sub" style="font-size:12px">' + g.map(function (a) { return a.cor; }).filter(function (v, i, s) { return v && s.indexOf(v) === i; }).join(', ') + '</span>' : '') + '</td><td>' + g.map(function (a) { return FMT[a.formato]; }).filter(function (v, i, s) { return s.indexOf(v) === i; }).join(', ') + '</td></tr>';
    }).join('') + '</table>';
    if (L.sem.length) h += '<p class="warnbox">' + L.sem.length + ' arquivo(s) sem SKU reconhecido ficaram de fora: ' + L.sem.slice(0, 8).map(esc).join(', ') + (L.sem.length > 8 ? '…' : '') + '</p>';
    h += '<button class="btn t" id="l_go" style="margin-top:12px">Criar ' + ks.length + ' conteúdo(s) como rascunho</button><p class="sub" id="l_prog"></p>';
  }
  view.innerHTML = h;
  async function add(files) {
    for (var f of files) {
      if (!/^(image\/(jpeg|png|webp)|video\/(mp4|quicktime))$/.test(f.type) || /\/(Archived|Marketplaces)\//i.test(f.webkitRelativePath || '')) continue;
      var s = skuDoArquivo(f.name); if (!s) { L.sem.push(f.name); continue; }
      if (f.size > MAX_BYTES) { L.sem.push(f.name + ' (> 50 MB)'); continue; }
      var tipo = f.type.indexOf('video') === 0 ? 'video' : 'imagem', m = await medir(f);
      (L.grupos[s] = L.grupos[s] || []).push({ file: f, tipo: tipo, w: m.w, h: m.h, url: m.url, formato: formatoPor(m.w, m.h, tipo), cor: corDoArquivo(f.name) });
    }
    renderLote();
  }
  $('#l_dir').onchange = function () { add(this.files); };
  $('#l_files').onchange = function () { add(this.files); };
  if ($('#l_limpar')) $('#l_limpar').onclick = function () { S.lote = null; renderLote(); };
  if ($('#l_go')) $('#l_go').onclick = async function () {
    view.querySelectorAll('button,label').forEach(function (b) { b.disabled = true; });
    var prog = function (m) { $('#l_prog').textContent = m; }, n = 0;
    try {
      for (var k of ks) {
        var p = produto(k);
        var r = chk(await sb.from('portal_conteudos').insert({ titulo: p.nome + ' · ' + p.cores + ' · fotos de produto', tema: 'produto', status: 'rascunho', criado_por: S.me.email,
          legenda: 'Chegou na [nome da loja]: ' + p.nome + ' da @indiaostore. Vem garantir o seu! 📍[cidade]\n\n#indiaostore #modacountry' }).select('id').single());
        await subirArquivos(r.id, L.grupos[k], prog);
        chk(await sb.from('portal_conteudo_skus').insert({ conteudo_id: r.id, sku_base: k }));
        n++; prog(n + ' de ' + ks.length + ' conteúdos criados');
      }
      S.lote = null; toast(n + ' rascunhos criados. Revise a legenda e envie para aprovo.'); await carregar(); S.f.adm = 'rascunho'; location.hash = '#/admin/';
    } catch (e) { erro(e); }
  };
}

// ---------- painel: materiais ----------
function renderMatAdmin() {
  var h = '<h1>Materiais (admin)</h1><p class="sub">Catálogos vigentes, guia de medidas, logos, selo. PDF ou imagem, até 50 MB.</p>' +
    '<div class="card"><label class="f">Título</label><input class="inp" id="m_t" placeholder="Ex.: Catálogo Completo v3 (nov/2026)"><label class="f">Descrição</label><input class="inp" id="m_d" placeholder="Opcional">' +
    '<label class="f">Arquivo</label><input type="file" id="m_f" accept="application/pdf,image/jpeg,image/png"><button class="btn t" id="m_go" style="margin-top:10px">Subir material</button><p class="sub" id="m_p"></p></div><h2>Publicados</h2>';
  h += S.materiais.length ? S.materiais.map(function (x) {
    return '<div class="file"><div class="nm"><b>' + esc(x.titulo) + '</b><br><span class="sub" style="font-size:12px">' + esc(x.path.split('/').pop()) + (x.bytes ? ' · ' + (x.bytes / 1048576).toFixed(1) + ' MB' : '') + '</span></div>' +
      '<button class="btn sm" data-at="' + x.id + '">' + (x.ativo ? 'Ocultar' : 'Mostrar') + '</button><button class="btn sm ghost" data-dm="' + x.id + '">Excluir</button></div>';
  }).join('') : '<div class="empty">Nenhum material ainda.</div>';
  view.innerHTML = h;
  $('#m_go').onclick = async function () {
    var f = $('#m_f').files[0], t = $('#m_t').value.trim();
    if (!f || !t) { toast('Escolha o arquivo e dê um título.'); return; }
    if (f.size > MAX_BYTES) { toast('Arquivo acima de 50 MB.'); return; }
    this.disabled = true; $('#m_p').textContent = 'Enviando…';
    try {
      var path = 'materiais/' + Date.now() + '-' + nomeSeguro(f.name);
      chk(await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type }));
      chk(await sb.from('portal_materiais').insert({ titulo: t, descricao: $('#m_d').value.trim() || null, path: path, bytes: f.size, criado_por: S.me.email }));
      toast('Material publicado'); await carregar(); renderMatAdmin();
    } catch (e) { erro(e); this.disabled = false; }
  };
  view.querySelectorAll('[data-at]').forEach(function (b) { b.onclick = async function () { var x = S.materiais.find(function (m) { return m.id === b.dataset.at; }); try { chk(await sb.from('portal_materiais').update({ ativo: !x.ativo }).eq('id', x.id)); await carregar(); renderMatAdmin(); } catch (e) { erro(e); } }; });
  view.querySelectorAll('[data-dm]').forEach(function (b) { b.onclick = async function () { var x = S.materiais.find(function (m) { return m.id === b.dataset.dm; }); if (!confirm('Excluir "' + x.titulo + '"?')) return; try { await sb.storage.from(BUCKET).remove([x.path]); chk(await sb.from('portal_materiais').delete().eq('id', x.id)); await carregar(); renderMatAdmin(); } catch (e) { erro(e); } }; });
}

// ---------- painel: lojistas e equipe ----------
async function renderLojistas() {
  view.innerHTML = '<div class="boot"><p>Carregando…</p></div>';
  try {
    var cli = chk(await sb.rpc('portal_clientes')) || [];
    var ac = chk(await sb.from('portal_acessos').select('*').order('criado_em', { ascending: false })) || [];
    var eq = isGestor() ? (chk(await sb.from('portal_equipe').select('*').order('nome')) || []) : [];
    var faltam = ac.map(function (a) { return a.conta_id; }).filter(function (id) { return id && !cli.some(function (c) { return c.id === id; }); });
    var outras = faltam.length ? (chk(await sb.from('contas').select('id,nome,cidade,uf').in('id', faltam)) || []) : [];
  } catch (e) { erro(e); return; }
  var ehCliente = function (id) { return cli.some(function (c) { return c.id === id; }); };
  var nomeConta = function (id) { var c = cli.find(function (x) { return x.id === id; }) || outras.find(function (x) { return x.id === id; }); return c ? c.nome : id; };
  S.acSel = null;
  var h = '<h1>Lojistas</h1><p class="sub">Clientes (pós-venda do CRM) e também prospects, leads ou qualquer loja convidada: veem vitrine, conteúdos e catálogos. O lojista entra com o e-mail liberado aqui.</p>' +
    '<div class="card"><p class="sub" style="margin:0 0 6px"><b>1.</b> Escolha a loja no CRM <b>ou</b> abra "convide uma loja fora do CRM". <b>2.</b> Informe o e-mail. Quem não está no CRM é ligado sozinho quando a loja aparecer lá ou no Tiny (pelo CNPJ ou e-mail); se tocar em "Quero" antes disso, a loja entra no CRM como conta nova.</p><label class="f">Cliente (pós-venda)</label><select class="inp" id="a_c"><option value="">Escolha…</option>' + cli.map(function (c) { return '<option value="' + c.id + '" data-em="' + esc(c.email || '') + '">' + esc(c.nome) + ' · ' + esc(c.cidade || '') + '/' + esc(c.uf || '') + ' · ' + esc(c.status || '') + '</option>'; }).join('') + '</select>' +
    '<label class="f">… ou busque um prospect ou lead do CRM</label><div class="ac"><input class="inp" id="a_q" placeholder="Nome da loja, cidade ou CNPJ" autocomplete="off"><div class="list hidden" id="a_list"></div></div><div id="a_sel" class="sub" style="margin-top:4px"></div>' +
    '<details id="a_fora" style="margin-top:8px"><summary class="sub" style="cursor:pointer"><b>… ou convide uma loja fora do CRM</b></summary>' +
    '<div class="row"><div style="flex:2;min-width:200px"><label class="f">Nome da loja</label><input class="inp" id="a_lj"></div><div style="flex:1;min-width:160px"><label class="f">CNPJ (se tiver)</label><input class="inp" id="a_cn" inputmode="numeric"></div></div>' +
    '<div class="row"><div style="flex:2;min-width:160px"><label class="f">Cidade</label><input class="inp" id="a_cd"></div><div style="flex:0 0 80px"><label class="f">UF</label><input class="inp" id="a_uf" maxlength="2"></div><div style="flex:2;min-width:160px"><label class="f">WhatsApp</label><input class="inp" id="a_wa" inputmode="tel"></div></div></details>' +
    '<div class="row"><div style="flex:2;min-width:200px"><label class="f">E-mail de acesso</label><input class="inp" id="a_e" type="email" placeholder="email do lojista"></div><div style="flex:1;min-width:160px"><label class="f">Nome do contato</label><input class="inp" id="a_n"></div></div>' +
    '<button class="btn t" id="a_go" style="margin-top:10px">Liberar acesso</button></div>';
  h += '<h2>Acessos <small>' + ac.length + '</small></h2>' + (ac.length ? '<div style="overflow-x:auto"><table class="t"><tr><th>Loja</th><th>E-mail</th><th>Último acesso</th><th>Status</th><th></th></tr>' + ac.map(function (a) {
    return '<tr><td>' + esc(a.conta_id ? nomeConta(a.conta_id) : (a.loja_nome || '—')) + ' <span class="tag ' + (ehCliente(a.conta_id) ? 'ok' : 'w') + '">' + (ehCliente(a.conta_id) ? 'cliente' : 'convidado') + '</span>' + (a.conta_id ? '' : ' <span class="tag">fora do CRM</span>') + '<br><span class="sub" style="font-size:12px">' + esc(a.nome_contato || '') + '</span></td><td>' + esc(a.email) + '</td><td>' + (a.ultimo_acesso ? fmtData(a.ultimo_acesso) : 'nunca') + '</td><td><span class="tag ' + (a.ativo ? 'ok' : '') + '">' + (a.ativo ? 'Ativo' : 'Bloqueado') + '</span></td>' +
      '<td class="row" style="flex-wrap:nowrap"><button class="btn sm" data-cv="' + esc(a.email) + '" data-nm="' + esc(a.nome_contato || '') + '" data-cl="' + (ehCliente(a.conta_id) ? '1' : '0') + '">Copiar convite</button><button class="btn sm ghost" data-tg="' + esc(a.email) + '" data-at="' + (a.ativo ? '1' : '0') + '">' + (a.ativo ? 'Bloquear' : 'Reativar') + '</button></td></tr>';
  }).join('') + '</table></div>' : '<div class="empty">Nenhum lojista liberado ainda.</div>');
  h += '<h2>Conferir o que cada cliente vê</h2><p class="sub">Compras carregadas das notas fiscais de venda do Tiny. Clique em "Ver como esta loja" para abrir o portal exatamente como o lojista vê.</p>' +
    '<div style="overflow-x:auto"><table class="t"><tr><th>Cliente</th><th>Compras no portal</th><th>Última NF</th><th>Acesso</th><th></th></tr>' + cli.map(function (c) {
      var cp = S.comprasTodas.filter(function (x) { return x.conta_id === c.id; });
      var skus = cp.map(function (x) { return x.sku_base; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var ult = cp.reduce(function (m, x) { return !m || x.data > m.data ? x : m; }, null);
      var a = ac.find(function (x) { return x.conta_id === c.id && x.ativo; });
      return '<tr><td>' + esc(c.nome) + '<br><span class="sub" style="font-size:12px">' + esc(c.cidade || '') + '/' + esc(c.uf || '') + ' · ' + esc(c.status || '') + '</span></td><td>' + (cp.length ? skus.length + ' modelos · ' + cp.reduce(function (s, x) { return s + Number(x.qtd || 0); }, 0) + ' peças' : '<span class="tag w">Nenhuma compra encontrada</span>') + '</td><td>' + (ult ? fmtData(ult.data) + ' · NF ' + esc(ult.nf) : '—') + '</td><td>' + (a ? esc(a.email) : '<span class="sub">sem acesso</span>') + '</td>' +
        '<td><button class="btn sm" data-pv="' + c.id + '" data-nm="' + esc(c.nome) + '" data-cd="' + esc(c.cidade || '') + '">Ver como esta loja</button></td></tr>';
    }).join('') + '</table></div>';
  if (isGestor()) {
    h += '<h2>Equipe do Marketing</h2><p class="sub">Quem alimenta o portal. O Yuri (gestor no CRM) já é admin.</p><div class="card"><div class="row"><div style="flex:2;min-width:200px"><label class="f">E-mail</label><input class="inp" id="q_e" type="email"></div><div style="flex:1;min-width:160px"><label class="f">Nome</label><input class="inp" id="q_n"></div></div><button class="btn" id="q_go" style="margin-top:10px">Adicionar ao Marketing</button></div>' +
      (eq.length ? eq.map(function (q) { return '<div class="file"><div class="nm"><b>' + esc(q.nome) + '</b> · ' + esc(q.email) + ' · ' + esc(q.papel) + '</div><button class="btn sm ghost" data-qt="' + esc(q.email) + '" data-at="' + (q.ativo ? '1' : '0') + '">' + (q.ativo ? 'Desativar' : 'Reativar') + '</button></div>'; }).join('') : '');
  }
  view.innerHTML = h;
  view.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { S.preview = { id: b.dataset.pv, nome: b.dataset.nm, cidade: b.dataset.cd }; S.f.prod = null; location.hash = '#/'; }; });
  $('#a_c').onchange = function () { S.acSel = null; $('#a_sel').textContent = ''; var o = this.selectedOptions[0]; if (o && o.dataset.em && !$('#a_e').value) $('#a_e').value = o.dataset.em; };
  var aq = $('#a_q'), al = $('#a_list');
  aq.oninput = function () {
    clearTimeout(aq._t); var q = aq.value.trim(); if (q.length < 2) { al.classList.add('hidden'); return; }
    aq._t = setTimeout(async function () {
      try {
        var r = chk(await sb.rpc('portal_contas_busca', { q: q })) || [];
        al.innerHTML = r.length ? r.map(function (c, i) { return '<div data-ix="' + i + '"><b>' + esc(c.nome) + '</b> · ' + esc(c.cidade || '') + '/' + esc(c.uf || '') + ' <span class="tag">' + esc(c.tipo) + '</span></div>'; }).join('') : '<div>Nenhuma conta encontrada</div>';
        al.classList.remove('hidden');
        al.querySelectorAll('[data-ix]').forEach(function (d) { d.onclick = function () { var c = r[+d.dataset.ix]; S.acSel = c; $('#a_c').value = ''; $('#a_sel').innerHTML = 'Selecionado: <b>' + esc(c.nome) + '</b> (' + esc(c.tipo) + ')'; if (c.email && !$('#a_e').value) $('#a_e').value = c.email; al.classList.add('hidden'); }; });
      } catch (e) { erro(e); }
    }, 300);
  };
  $('#a_go').onclick = async function () {
    var c = (S.acSel && S.acSel.id) || $('#a_c').value, e = $('#a_e').value.trim().toLowerCase(), lj = $('#a_lj').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { toast('Informe um e-mail válido.'); return; }
    if (!c && !lj) { toast('Escolha a loja no CRM ou preencha o nome da loja fora do CRM.'); $('#a_fora').open = true; return; }
    var row = { email: e, conta_id: c || null, nome_contato: $('#a_n').value.trim() || null, criado_por: S.me.email };
    if (!c) Object.assign(row, { loja_nome: lj, cnpj: $('#a_cn').value.trim() || null, cidade: $('#a_cd').value.trim() || null, uf: $('#a_uf').value.trim().toUpperCase() || null, whatsapp: $('#a_wa').value.trim() || null });
    try {
      var r = chk(await sb.from('portal_acessos').insert(row).select('conta_id'));
      toast(!c && r && r[0] && r[0].conta_id ? 'Acesso liberado. A loja já estava no CRM e foi ligada à conta. Copie o convite.' : 'Acesso liberado. Copie o convite e envie ao lojista.', 4200);
      renderLojistas();
    } catch (er) { erro(er); }
  };
  view.querySelectorAll('[data-cv]').forEach(function (b) {
    b.onclick = function () {
      var t = b.dataset.cl === '1'
        ? 'Olá' + (b.dataset.nm ? ', ' + b.dataset.nm : '') + '! Liberamos para a sua loja a Área do Lojista Indião, com fotos, vídeos e legendas prontas para postar das peças que você tem: https://lojistas.indiaostore.com.br\nEntre com o e-mail ' + b.dataset.cv + ' (chega um link de acesso, sem senha).'
        : 'Olá' + (b.dataset.nm ? ', ' + b.dataset.nm : '') + '! Liberamos para você a Área do Lojista Indião: veja a coleção, os catálogos e o conteúdo que nossos parceiros usam nas redes: https://lojistas.indiaostore.com.br\nEntre com o e-mail ' + b.dataset.cv + ' (chega um link de acesso, sem senha). Gostou de algum produto? Toque em "Quero na minha loja".';
      navigator.clipboard.writeText(t).then(function () { toast('Convite copiado. Envie pelo WhatsApp.'); });
    };
  });
  view.querySelectorAll('[data-tg]').forEach(function (b) { b.onclick = async function () { try { chk(await sb.from('portal_acessos').update({ ativo: b.dataset.at !== '1' }).eq('email', b.dataset.tg)); renderLojistas(); } catch (e) { erro(e); } }; });
  if ($('#q_go')) $('#q_go').onclick = async function () {
    var e = $('#q_e').value.trim().toLowerCase(), n = $('#q_n').value.trim();
    if (!e || !n) { toast('Preencha e-mail e nome.'); return; }
    try { chk(await sb.from('portal_equipe').insert({ email: e, nome: n, papel: 'marketing' })); toast('Adicionado ao Marketing'); renderLojistas(); } catch (er) { erro(er); }
  };
  view.querySelectorAll('[data-qt]').forEach(function (b) { b.onclick = async function () { try { chk(await sb.from('portal_equipe').update({ ativo: b.dataset.at !== '1' }).eq('email', b.dataset.qt)); renderLojistas(); } catch (e) { erro(e); } }; });
}

// ---------- painel: relatório ----------
async function renderRelatorio() {
  view.innerHTML = '<div class="boot"><p>Carregando…</p></div>';
  var r; try { r = chk(await sb.rpc('portal_relatorio', { dias: 30 })); } catch (e) { erro(e); return; }
  var h = '<h1>Relatório</h1><p class="sub">Últimos 30 dias. Cada "Repor" ou "Quero" vira uma interação na conta do lojista no CRM.</p><div class="kpis">' +
    [['Lojistas ativos', r.lojistas_ativos], ['Downloads', r.downloads], ['Pedidos de interesse', r.interesses], ['Conteúdos liberados', S.conteudos.filter(visivel).length]].map(function (k) { return '<div class="kpi"><span>' + k[0] + '</span><b>' + (k[1] || 0) + '</b></div>'; }).join('') + '</div>';
  h += '<h2>Mais baixados</h2>' + (r.top.length ? r.top.map(function (t) { return '<div class="file"><div class="nm">' + esc(t.titulo) + '</div><b>' + t.n + '</b></div>'; }).join('') : '<div class="empty">Ainda sem downloads.</div>');
  h += '<h2>Lojistas</h2>' + (r.lojistas.length ? '<div style="overflow-x:auto"><table class="t"><tr><th>Loja</th><th>Último acesso</th><th>Downloads</th><th>Interesses</th><th>Último pedido</th><th></th></tr>' + r.lojistas.map(function (l) {
    var semAcesso = !l.ultimo_acesso || (Date.now() - new Date(l.ultimo_acesso)) > 30 * 864e5;
    return '<tr><td>' + esc(l.nome) + '</td><td>' + (l.ultimo_acesso ? fmtData(l.ultimo_acesso) : 'nunca') + '</td><td>' + l.downloads + '</td><td>' + l.interesses + '</td><td>' + fmtData(l.ultimo_pedido) + '</td><td>' + (semAcesso ? '<span class="tag w">Sem acesso há 30 dias</span>' : l.downloads && !l.interesses ? '<span class="tag">Baixa e não pede: follow-up</span>' : '') + '</td></tr>';
  }).join('') + '</table></div>' : '<div class="empty">Nenhum lojista liberado.</div>');
  view.innerHTML = h;
}

function renderInstagram() {
  var conts = S.conteudos.slice().sort(function (a, b) { return a.titulo < b.titulo ? -1 : 1; });
  var h = '<a href="#/admin/" class="sub">← Conteúdos</a><h1>Instagram</h1><p class="sub">Posts e reels do @indiaostore na grade "No Instagram da Indião" (formato do perfil, do mais novo para o mais antigo). Em cada post: suba a <b>capa</b> (print do post na grade, 3:4), marque os <b>produtos</b> (SKU pai, separados por vírgula) e, se o arquivo do próprio post estiver no portal, ligue o <b>conteúdo</b>: o lojista vê "Baixar este conteúdo". Sem conteúdo ligado, cada produto marcado leva aos conteúdos dele. Não coloque promoções do varejo (ex.: Black Friday).</p>' +
    '<div class="card"><label class="f">Links (um por linha)</label><textarea class="inp" id="ig_urls" placeholder="https://www.instagram.com/p/…&#10;https://www.instagram.com/reel/…"></textarea><button class="btn t" id="ig_go" style="margin-top:10px">Adicionar</button></div>' +
    '<h2>Posts <small>' + S.insta.length + '</small></h2>' + (S.insta.length ? S.insta.map(function (x) {
      var u = igCapaUrl(x);
      return '<div class="card igadm" data-row="' + x.id + '"><div class="igadm-c" style="' + (u ? "background-image:url('" + esc(u) + "')" : '') + '">' + (u ? '' : 'sem capa') + '</div><div class="igadm-f">' +
        '<div class="row"><a href="' + esc(x.url) + '" target="_blank" rel="noopener" class="sub" style="word-break:break-all">' + esc(x.url) + '</a><span class="tag ' + (x.ativo ? 'ok' : '') + '">' + (x.ativo ? 'No ar' : 'Oculto') + '</span></div>' +
        '<div class="row"><div style="flex:1;min-width:150px"><label class="f">Tipo</label><select class="inp" data-k="tipo">' + [['foto', 'Foto'], ['reel', 'Reel'], ['carrossel', 'Carrossel']].map(function (t) { return '<option value="' + t[0] + '"' + (x.tipo === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></div>' +
        '<div style="flex:1;min-width:150px"><label class="f">Publicado em</label><input class="inp" type="date" data-k="publicado_em" value="' + esc(x.publicado_em || '') + '"></div></div>' +
        '<label class="f">Produtos marcados (SKU pai)</label><input class="inp" data-k="skus" value="' + esc((x.skus || []).join(', ')) + '" placeholder="ex.: CIXW13, CIFW1">' +
        '<label class="f">Conteúdo do próprio post (opcional)</label><select class="inp" data-k="conteudo_id"><option value="">Nenhum</option>' + conts.map(function (c) { return '<option value="' + c.id + '"' + (x.conteudo_id === c.id ? ' selected' : '') + '>' + esc(c.titulo) + '</option>'; }).join('') + '</select>' +
        '<label class="f">Legenda curta</label><input class="inp" data-k="legenda" value="' + esc(x.legenda || '') + '">' +
        '<label class="f">Capa (imagem)</label><input class="inp" type="file" accept="image/*" data-k="capa">' +
        '<div class="row" style="margin-top:10px"><button class="btn sm t" data-sv="' + x.id + '">Salvar</button><button class="btn sm" data-ia="' + x.id + '">' + (x.ativo ? 'Ocultar' : 'Mostrar') + '</button><button class="btn sm ghost" data-id="' + x.id + '">Excluir</button></div></div></div>';
    }).join('') : '<div class="empty">Nenhum post ainda.</div>');
  view.innerHTML = h;
  $('#ig_go').onclick = async function () {
    var urls = $('#ig_urls').value.split(/\s+/).map(function (u) { return u.trim().split('?')[0]; }).filter(function (u) { return /^https:\/\/(www\.)?instagram\.com\/([A-Za-z0-9_.]+\/)?(p|reel|tv)\/[A-Za-z0-9_-]+\/?$/.test(u); })
      .map(function (u) { return u.replace(/instagram\.com\/[A-Za-z0-9_.]+\/(p|reel|tv)\//, 'instagram.com/$1/').replace(/^https:\/\/instagram/, 'https://www.instagram').replace(/\/?$/, '/'); });
    if (!urls.length) { toast('Cole links de posts do Instagram (instagram.com/p/… ou /reel/…).'); return; }
    try { chk(await sb.from('portal_instagram').upsert(urls.map(function (u) { return { url: u, ordem: 0, tipo: /\/reel\//.test(u) ? 'reel' : 'foto', publicado_em: hoje(), criado_por: S.me.email }; }), { onConflict: 'url' })); toast(urls.length + ' post(s) adicionados. Suba a capa e marque os produtos.'); await carregar(); renderInstagram(); } catch (e) { erro(e); }
  };
  view.querySelectorAll('[data-sv]').forEach(function (b) {
    b.onclick = async function () {
      var id = b.dataset.sv, row = view.querySelector('[data-row="' + id + '"]'), v = function (k) { return row.querySelector('[data-k="' + k + '"]'); };
      var skus = v('skus').value.split(/[\s,;]+/).map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean);
      var ruins = skus.filter(function (s) { return !S.produtosTodos.some(function (p) { return p.sku_base === s; }); });
      if (ruins.length) { toast('SKU fora do cadastro do portal: ' + ruins.join(', ')); return; }
      var upd = { skus: skus, tipo: v('tipo').value, publicado_em: v('publicado_em').value || null, conteudo_id: v('conteudo_id').value || null, legenda: v('legenda').value.trim() || null };
      b.disabled = true;
      try {
        var f = v('capa').files[0];
        if (f) {
          var path = 'instagram/' + id + '-' + Date.now() + '.' + ((f.name.split('.').pop() || 'jpg').toLowerCase());
          chk(await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type || 'image/jpeg', upsert: true }));
          upd.capa = path;
        }
        chk(await sb.from('portal_instagram').update(upd).eq('id', id));
        var lst = S.insta.slice(); var x = lst.find(function (i) { return i.id === id; }); Object.assign(x, upd);
        lst.sort(function (a, c) { return (c.publicado_em || '') < (a.publicado_em || '') ? -1 : (c.publicado_em || '') > (a.publicado_em || '') ? 1 : 0; });
        await Promise.all(lst.map(function (i, k) { return i.ordem === k + 1 ? null : sb.from('portal_instagram').update({ ordem: k + 1 }).eq('id', i.id); }).filter(Boolean));
        toast('Post salvo'); await carregar(); renderInstagram();
      } catch (e) { erro(e); b.disabled = false; }
    };
  });
  view.querySelectorAll('[data-ia]').forEach(function (b) { b.onclick = async function () { var x = S.insta.find(function (i) { return i.id === b.dataset.ia; }); try { chk(await sb.from('portal_instagram').update({ ativo: !x.ativo }).eq('id', x.id)); await carregar(); renderInstagram(); } catch (e) { erro(e); } }; });
  view.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = async function () { if (!confirm('Excluir este post da lista?')) return; try { chk(await sb.from('portal_instagram').delete().eq('id', b.dataset.id)); await carregar(); renderInstagram(); } catch (e) { erro(e); } }; });
}

function carregarEmbedIG() {
  if (window.instgrm && window.instgrm.Embeds) { window.instgrm.Embeds.process(); return; }
  if (document.getElementById('igjs')) return;
  var sc = document.createElement('script'); sc.id = 'igjs'; sc.async = true; sc.src = 'https://www.instagram.com/embed.js';
  sc.onload = function () { if (window.instgrm) window.instgrm.Embeds.process(); };
  document.body.appendChild(sc);
}

function bannerPreview() {
  if (isLojista() || !S.preview) return;
  var d = document.createElement('div'); d.className = 'warnbox';
  d.innerHTML = 'Vendo como: <b>' + esc(S.preview.nome) + '</b>. É exatamente o que a loja vê (sem registrar cliques). <button class="btn sm" id="sairPrev">Sair da visualização</button>';
  view.insertBefore(d, view.firstChild);
  $('#sairPrev').onclick = function () { S.preview = null; location.hash = '#/admin/lojistas'; };
}

// ---------- painel: produtos ----------
function renderProdAdmin(sku) {
  var cadastrados = {}; S.produtosTodos.forEach(function (p) { cadastrados[p.sku_base] = true; });
  var semCad = {}; S.comprasTodas.forEach(function (c) { if (!cadastrados[c.sku_base]) semCad[c.sku_base] = (semCad[c.sku_base] || 0) + Number(c.qtd || 0); });
  if (sku !== null) return renderProdForm(sku);
  var cats = {}; S.produtosTodos.forEach(function (p) { cats[p.categoria] = 1; });
  var h = '<h1>Produtos (admin)</h1><p class="sub">A vitrine do portal. "Vende" = aparece para quem ainda não tem; sem "vende", o produto só aparece para quem já comprou. Hoje o cadastro é feito aqui; a sincronização automática com o Tiny entra com a API.</p>' +
    '<div class="row" style="margin-bottom:10px"><a class="btn t" href="#/admin/produtos/novo">+ Novo produto</a></div>';
  if (Object.keys(semCad).length) h += '<div class="warnbox"><b>Comprados pelos lojistas e sem cadastro no portal:</b> ' + Object.keys(semCad).map(function (k) { return '<a href="#/admin/produtos/novo:' + encodeURIComponent(k) + '">' + esc(k) + '</a>'; }).join(', ') + '. Clique para cadastrar.</div>';
  h += '<div style="overflow-x:auto"><table class="t"><tr><th></th><th>SKU</th><th>Produto</th><th>Categoria</th><th>Vende</th><th>Ativo</th><th></th></tr>' + S.produtosTodos.map(function (p) {
    return '<tr><td><div class="thumb" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')"></div></td><td><b>' + esc(p.sku_base) + '</b></td><td>' + esc(p.nome) + '<br><span class="sub" style="font-size:12px">' + esc(p.cores || '') + ' · ' + esc(p.colecao || '') + '</span></td><td>' + esc(p.categoria) + '</td><td>' + (p.vender ? '<span class="tag ok">Sim</span>' : '<span class="tag">Não</span>') + '</td><td>' + (p.ativo ? '<span class="tag ok">Sim</span>' : '<span class="tag l">Não</span>') + '</td><td><a class="btn sm" href="#/admin/produtos/' + encodeURIComponent(p.sku_base) + '">Editar</a></td></tr>';
  }).join('') + '</table></div>';
  view.innerHTML = h;
}
function renderProdForm(sku) {
  var novo = sku.indexOf('novo') === 0, pre = novo ? (sku.split(':')[1] || '') : sku;
  var p = novo ? { sku_base: pre, nome: '', categoria: 'Camisetas', colecao: '', cores: '', tamanhos: '', grade: '', material: '', selo: null, vender: true, ativo: true, ordem: 100, foto: null } : Object.assign({}, produto(sku) || S.produtosTodos.find(function (x) { return x.sku_base === sku; }));
  var cats = ['Camisetas', 'Regatas', 'Croppeds', 'Bonés', 'Fivelas', 'Acessórios'];
  var f = function (k, lab, ph) { return '<label class="f">' + lab + '</label><input class="inp" id="p_' + k + '" value="' + esc(p[k] || '') + '" placeholder="' + esc(ph || '') + '">'; };
  var h = '<a href="#/admin/produtos" class="sub">← Produtos</a><h1>' + (novo ? 'Novo produto' : esc(p.nome)) + '</h1><div class="two"><div class="card">' +
    '<label class="f">SKU base (modelo, sem cor e tamanho)</label><input class="inp" id="p_sku_base" value="' + esc(p.sku_base) + '"' + (novo ? '' : ' disabled') + ' placeholder="Ex.: CIXW16">' +
    f('nome', 'Nome', 'Ex.: Camiseta Pena Line') +
    '<label class="f">Categoria</label><select class="inp" id="p_categoria">' + cats.map(function (c) { return '<option' + (c === p.categoria ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
    f('colecao', 'Coleção') + f('cores', 'Cores', 'Branco · Preto') + f('tamanhos', 'Tamanhos', 'P · M · G · GG') + f('grade', 'Grade', '1P · 3M · 2G · 1GG') + f('material', 'Material') +
    '<label class="f">Selo</label><select class="inp" id="p_selo"><option value="">—</option><option value="novidade"' + (p.selo === 'novidade' ? ' selected' : '') + '>Novidade</option><option value="mais_pedido"' + (p.selo === 'mais_pedido' ? ' selected' : '') + '>Mais pedido</option></select>' +
    '<label class="check"><input type="checkbox" id="p_vender"' + (p.vender ? ' checked' : '') + '><span><b>Vende</b>: aparece para quem ainda não tem (tem estoque)</span></label>' +
    '<label class="check"><input type="checkbox" id="p_ativo"' + (p.ativo ? ' checked' : '') + '><span><b>Ativo</b> no portal</span></label>' +
    '<label class="f">Ordem na vitrine</label><input class="inp" id="p_ordem" type="number" value="' + esc(p.ordem) + '">' +
    '</div><div><div class="preview" style="background:#fff">' + (fotoUrl(p) ? '<img src="' + esc(fotoUrl(p)) + '" alt="">' : '<div style="padding:60px;color:#999">Sem foto</div>') + '</div>' +
    '<label class="f">Trocar foto de capa (quadrada de preferência)</label><input type="file" id="p_foto" accept="image/jpeg,image/png,image/webp">' +
    '<div class="row" style="margin-top:14px"><button class="btn t" id="p_save">Salvar</button></div><p class="sub" id="p_prog"></p></div></div>';
  view.innerHTML = h;
  $('#p_save').onclick = async function () {
    var row = { sku_base: $('#p_sku_base').value.trim().toUpperCase(), nome: $('#p_nome').value.trim(), categoria: $('#p_categoria').value, colecao: $('#p_colecao').value.trim() || null,
      cores: $('#p_cores').value.trim() || null, tamanhos: $('#p_tamanhos').value.trim() || null, grade: $('#p_grade').value.trim() || null, material: $('#p_material').value.trim() || null,
      selo: $('#p_selo').value || null, vender: $('#p_vender').checked, ativo: $('#p_ativo').checked, ordem: Number($('#p_ordem').value || 100) };
    if (!/^[A-Z][A-Z0-9]*$/.test(row.sku_base) || !row.nome) { toast('Informe o SKU base (ex.: CIXW16) e o nome.'); return; }
    this.disabled = true;
    try {
      var file = $('#p_foto').files[0];
      if (file) { var path = 'produtos/' + row.sku_base + '-' + Date.now() + '.' + (file.name.split('.').pop() || 'jpg').toLowerCase(); chk(await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type })); row.foto = path; }
      chk(await sb.from('portal_produtos').upsert(row, { onConflict: 'sku_base' }));
      toast('Produto salvo'); await carregar(); location.hash = '#/admin/produtos';
    } catch (e) { erro(e); this.disabled = false; }
  };
}

// ---------- início ----------
$('#sair').onclick = function () { sb.auth.signOut().then(function () { location.hash = ''; location.reload(); }); };
var iniciado = false;
async function iniciar(session) {
  if (iniciado) return;
  if (!session) { renderLogin(); return; }
  iniciado = true;
  try { await boot(); } catch (e) { iniciado = false; erro(e); renderLogin('Não foi possível carregar. Tente de novo.'); }
}
sb.auth.onAuthStateChange(function (ev, session) {
  if (ev === 'SIGNED_IN' || ev === 'INITIAL_SESSION') setTimeout(function () { iniciar(session); }, 0);
  if (ev === 'SIGNED_OUT') { iniciado = false; S.me = null; renderLogin(); }
});
