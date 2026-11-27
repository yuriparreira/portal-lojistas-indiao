// Portal Lojistas Indião Store v2.0 · 27/11/2026 (v2.0: redesenho mobile first para lojistas: barra inferior com ícones, produto = página de download,
// visor de fotos, salvar na galeria do iPhone, aba Instagram, textos simples. v1.4: grade do Instagram, produtos da loja primeiro, convite sem CRM)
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
  $('#rodape').classList.remove('hidden');
  $('#ckPref').classList.toggle('hidden', !isLojista());
  cookiesIniciar();
  view.addEventListener('click', cliquesLojista);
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

// ---------- v2.0 · ícones e textos simples ----------
var IC = {
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  camisa: '<path d="M8.5 3 3 6l2 5 3-1.2V21h8V9.8l3 1.2 2-5-5.5-3c-.6 1.6-1.9 2.6-3.5 2.6S9.1 4.6 8.5 3z"/>',
  insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>',
  livro: '<path d="M12 6.5C10.5 5 8 4.5 4 4.5v14c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-14c-4 0-6.5.5-8 2z"/><path d="M12 6.5v14"/>',
  painel: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  baixar: '<path d="M12 3.5v12"/><path d="M6.5 10.5 12 16l5.5-5.5"/><path d="M4.5 20.5h15"/>',
  wa: '<path d="M3.5 20.5l1.4-4.1a8.5 8.5 0 1 1 3.2 3z"/><path d="M8.8 8.6c.2 2.9 3.6 6.3 6.6 6.6l1.3-1.6-2.1-1.2-1 .9c-1.1-.5-2.4-1.8-2.9-2.9l.9-1-1.2-2.1z" fill="currentColor" stroke="none"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  seta: '<path d="M9 5l7 7-7 7"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  busca: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sair: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l-4 4 4 4"/><path d="M6 12h10"/>'
};
function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || '') + '</svg>'; }
var ROTULO = { feed_4x5: 'Foto para o feed', quadrado_1x1: 'Foto quadrada', stories_9x16: 'Foto para os stories', reels_9x16: 'Vídeo para Reels', outro: 'Foto' };
function rotuloArq(a) {
  var t = a.tipo === 'video' ? (a.formato === 'reels_9x16' ? 'Vídeo para Reels' : a.formato === 'stories_9x16' ? 'Vídeo para os stories' : 'Vídeo') : (ROTULO[a.formato] || 'Foto');
  return t + (a.cor ? ' · ' + a.cor : '');
}
function partesTitulo(c) {   // "Camiseta Pena Line · Branco · Preto · fotos de produto" → título curto + resto
  var p = String(c.titulo || '').split(' · ');
  return { t: p[0], s: p.slice(1).join(' · ') };
}
function voltarBtn(padrao, txt) {
  return '<button class="voltar" type="button" data-voltar="' + esc(padrao) + '">' + ic('voltar') + esc(txt || 'Voltar') + '</button>';
}
function qtdArq(n) { return n + (n === 1 ? ' arquivo' : ' arquivos'); }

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
// v2.0: no iPhone o arquivo vai pela folha de compartilhar ("Salvar imagem" → app Fotos). No Android e no computador, download direto.
function ehIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function ehToque() { return window.matchMedia && matchMedia('(pointer:coarse)').matches; }
function podeCompartilhar() { return ehIOS() && !!navigator.share && !!navigator.canShare; }
function espera(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function abrirLink(u) { var el = document.createElement('a'); el.href = u; el.rel = 'noopener'; document.body.appendChild(el); el.click(); el.remove(); }
async function arquivoDe(a, c) {
  var u = S.urls[a.path]; if (!u) throw new Error('arquivo sem link');
  var b = await (await fetch(u)).blob();
  return new File([b], nomeArquivo(a, c), { type: b.type || (a.tipo === 'video' ? 'video/mp4' : 'image/jpeg') });
}
function folhaSalvar(files) {   // o Safari pede um toque novo depois de preparar os arquivos
  return new Promise(function (res) {
    var d = document.createElement('div'); d.className = 'sheet'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<div class="sheet-in"><p><b>' + (files.length > 1 ? files.length + ' arquivos prontos' : 'Arquivo pronto') + '</b><br>Toque em "Salvar no celular" e depois em <b>Salvar imagem</b> (ou <b>Salvar vídeo</b>).</p>' +
      '<button class="btn t block big" type="button" data-s="1">' + ic('baixar') + 'Salvar no celular</button><button class="btn ghost block" type="button" data-s="0" style="margin-top:8px">Cancelar</button></div>';
    document.body.appendChild(d);
    d.querySelector('[data-s="1"]').onclick = function () { navigator.share({ files: files }).catch(function () { }).then(function () { d.remove(); res(true); }); };
    d.querySelector('[data-s="0"]').onclick = function () { d.remove(); res(false); };
  });
}
async function compartilharJa(files) {
  try { await navigator.share({ files: files }); }
  catch (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') return folhaSalvar(files); throw e; }
}
async function baixarArquivo(a, c) {
  try {
    if (podeCompartilhar()) {
      toast('Preparando…', 15000);
      var f = await arquivoDe(a, c);
      if (navigator.canShare({ files: [f] })) {
        $('#toast').classList.remove('on');
        logEv('download', { conteudo_id: c.id, arquivo_id: a.id, sku_base: c.skus[0] || null });
        await compartilharJa([f]); return;
      }
    }
    var r = chk(await sb.storage.from(BUCKET).createSignedUrl(a.path, 600, { download: nomeArquivo(a, c) }));
    abrirLink(r.signedUrl);
    logEv('download', { conteudo_id: c.id, arquivo_id: a.id, sku_base: c.skus[0] || null });
    toast(ehToque() ? 'Baixando… o arquivo fica na galeria (pasta Downloads).' : 'Baixando…', 4000);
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
// v2.0 "Baixar todas": iPhone → salva tudo de uma vez na galeria; Android → um arquivo atrás do outro; computador → .zip
async function baixarTodos(lista) {
  lista = lista.filter(function (c) { return c && c.arquivos.length; });
  var itens = []; lista.forEach(function (c) { c.arquivos.forEach(function (a) { itens.push({ a: a, c: c }); }); });
  if (!itens.length) return;
  try {
    if (podeCompartilhar()) {
      toast('Preparando ' + qtdArq(itens.length) + '…', 60000);
      var files = [];
      for (var x of itens) files.push(await arquivoDe(x.a, x.c));
      $('#toast').classList.remove('on');
      if (navigator.canShare({ files: files })) {
        lista.forEach(function (c) { logEv('kit', { conteudo_id: c.id }); });
        await folhaSalvar(files); return;
      }
    }
    if (ehToque()) {
      toast('Baixando ' + qtdArq(itens.length) + '… Se o celular perguntar, toque em "Permitir".', 8000);
      for (var i = 0; i < itens.length; i++) {
        var r = chk(await sb.storage.from(BUCKET).createSignedUrl(itens[i].a.path, 600, { download: nomeArquivo(itens[i].a, itens[i].c) }));
        abrirLink(r.signedUrl); await espera(900);
      }
      lista.forEach(function (c) { logEv('kit', { conteudo_id: c.id }); });
      toast('Pronto! ' + qtdArq(itens.length) + ' na galeria (pasta Downloads).', 5000);
      return;
    }
    await baixarKit(lista);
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
function waGeral() {
  var loja = (contaAtual() || {}).nome || '';
  return 'https://wa.me/' + WA_REP + '?text=' + encodeURIComponent('Olá! ' + (loja ? 'Sou da ' + loja + '. ' : '') + 'Vim pela Área do Lojista Indião.');
}
// botão Quero/Repor. Produto com vender = false (ex.: fora de linha) não é oferecido no atacado.
function ctaWa(sku, mine, cls, curto) {
  var p = produto(sku);
  if (p && !p.vender) return '<p class="nota">Fora de linha no atacado. As fotos continuam liberadas para você postar.</p>';
  var t = mine ? 'repor' : 'quero';
  return '<a class="btn wa ' + (cls || '') + '" target="_blank" rel="noopener" data-cta="' + t + '" data-sku="' + esc(sku) + '" href="' + waRep(sku, t) + '">' + ic('wa') +
    (mine ? (curto ? 'Repor' : 'Repor este produto') : (curto ? 'Quero na loja' : 'Quero na minha loja')) + '</a>';
}

// ---------- v2.0 · galeria de fotos e vídeos (1 toque para baixar) ----------
function ordemArquivos(c) {   // cores que a loja comprou primeiro
  var cores = comprasAtuais().filter(function (x) { return c.skus.indexOf(x.sku_base) >= 0 && x.cor; }).map(function (x) { return corBonita(x.cor).toLowerCase(); });
  return c.arquivos.map(function (a, j) { return { a: a, j: j, minha: !!(a.cor && cores.indexOf(a.cor.toLowerCase()) >= 0) }; })
    .sort(function (x, y) { return (y.minha ? 1 : 0) - (x.minha ? 1 : 0) || x.j - y.j; });
}
function midiaGrid(c) {
  if (!c.arquivos.length) return '<div class="empty">Sem arquivos.</div>';
  return '<div class="mgrid">' + ordemArquivos(c).map(function (o) {
    var a = o.a, u = S.urls[a.path] || '', k = c.id + ':' + o.j;
    return '<div class="mcard"><button class="mthumb" type="button" data-ver="' + k + '" aria-label="Ver ' + esc(rotuloArq(a)) + ' maior">' +
      (a.tipo === 'video' ? '<video src="' + esc(u) + '#t=0.5" muted playsinline preload="metadata"></video><span class="mplay">▶</span>' : '<img src="' + esc(u) + '" alt="" loading="lazy">') +
      (o.minha ? '<span class="mtag">Cor que você tem</span>' : '') + '</button>' +
      '<div class="mlab">' + esc(rotuloArq(a)) + '</div>' +
      '<button class="btn t mbtn" type="button" data-dl="' + k + '">' + ic('baixar') + 'Baixar</button></div>';
  }).join('') + '</div>';
}
function legendaBox(c) {
  if (!c.legenda) return '';
  return '<div class="leg"><div class="leg-t">Legenda pronta</div><div class="cap">' + esc(legendaPronta(c)) + '</div>' +
    '<div class="duo"><button class="btn" type="button" data-copiar="' + c.id + '">' + ic('copiar') + 'Copiar legenda</button>' +
    '<a class="btn wa" target="_blank" rel="noopener" data-wal="' + c.id + '" href="https://wa.me/?text=' + encodeURIComponent(legendaPronta(c)) + '">' + ic('wa') + 'Mandar no WhatsApp</a></div></div>';
}
function arqDe(k) { var p = String(k).split(':'), c = S.conteudos.find(function (x) { return x.id === p[0]; }); return { c: c, a: c && c.arquivos[+p[1]], j: +p[1] }; }
// visor em tela cheia: setas e botão grandes; o "voltar" do celular fecha
var VISOR = null;
function abrirVisor(k) {
  var x = arqDe(k); if (!x.c) return;
  var ord = ordemArquivos(x.c), pos = Math.max(0, ord.findIndex(function (o) { return o.j === x.j; }));
  fecharVisor(true);
  var d = document.createElement('div'); d.className = 'visor'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Foto em tela cheia');
  document.body.appendChild(d); document.body.classList.add('travado');
  VISOR = d;
  function pinta() {
    var o = ord[pos], a = o.a, u = S.urls[a.path] || '';
    d.innerHTML = '<div class="visor-top"><span>' + (pos + 1) + ' de ' + ord.length + ' · ' + esc(rotuloArq(a)) + '</span><button class="visor-x" type="button" data-vx>✕ Fechar</button></div>' +
      '<div class="visor-m">' + (a.tipo === 'video' ? '<video src="' + esc(u) + '" controls playsinline></video>' : '<img src="' + esc(u) + '" alt="">') + '</div>' +
      '<div class="visor-b">' + (ord.length > 1 ? '<button class="btn ghost" type="button" data-vp="-1" aria-label="Anterior">' + ic('voltar') + '</button>' : '') +
      '<button class="btn t big" type="button" data-vdl>' + ic('baixar') + 'Baixar</button>' +
      (ord.length > 1 ? '<button class="btn ghost" type="button" data-vp="1" aria-label="Próxima">' + ic('seta') + '</button>' : '') + '</div>';
    d.querySelector('[data-vx]').onclick = function () { history.back(); };
    d.querySelector('[data-vdl]').onclick = function () { baixarArquivo(a, x.c); };
    d.querySelectorAll('[data-vp]').forEach(function (b) { b.onclick = function () { pos = (pos + Number(b.dataset.vp) + ord.length) % ord.length; pinta(); }; });
  }
  pinta();
  history.pushState({ visor: 1 }, '');
}
function fecharVisor(semHist) { if (!VISOR) return; VISOR.remove(); VISOR = null; document.body.classList.remove('travado'); }
window.addEventListener('popstate', function () { fecharVisor(); });

function copiarTexto(t, ok) {   // celulares antigos não têm navigator.clipboard
  function velho() {
    var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
    var r = false; try { r = document.execCommand('copy'); } catch (e) { }
    ta.remove(); toast(r ? ok : 'Não deu para copiar. Toque e segure no texto para copiar.', 4000);
  }
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(function () { toast(ok); }, velho); else velho();
}
// cliques das telas do lojista (um só ouvinte)
function cliquesLojista(ev) {
  var t = ev.target.closest('[data-dl],[data-ver],[data-tudo],[data-cta],[data-copiar],[data-wal],[data-voltar],[data-wageral]');
  if (!t || !view.contains(t)) return;
  if (t.dataset.dl) { var x = arqDe(t.dataset.dl); if (x.a) baixarArquivo(x.a, x.c); return; }
  if (t.dataset.ver) { abrirVisor(t.dataset.ver); return; }
  if (t.dataset.tudo) { baixarTodos(t.dataset.tudo.split(',').map(function (id) { return S.conteudos.find(function (c) { return c.id === id; }); })); return; }
  if (t.dataset.cta) { logEv(t.dataset.cta, { sku_base: t.dataset.sku, conteudo_id: t.dataset.cid || null }); return; }
  if (t.dataset.copiar) {
    var c = S.conteudos.find(function (x) { return x.id === t.dataset.copiar; });
    copiarTexto(legendaPronta(c), 'Legenda copiada. É só colar no Instagram.');
    logEv('copiar_legenda', { conteudo_id: c.id }); return;
  }
  if (t.dataset.wal) { logEv('whatsapp', { conteudo_id: t.dataset.wal }); return; }
  if (t.dataset.wageral !== undefined) { logEv('whatsapp', {}); return; }
  if (t.dataset.voltar !== undefined) { if (S.navs > 1) history.back(); else location.hash = t.dataset.voltar; }
}

// ---------- navegação ----------
function rota() { var h = location.hash.replace(/^#/, '') || '/'; return h.split('/').filter(Boolean); }
function abasLoja() { return [['', 'Início', 'casa'], ['produtos', 'Produtos', 'camisa'], ['instagram', 'Instagram', 'insta'], ['materiais', 'Catálogos', 'livro']]; }
function navTabs() {
  var r = rota(), cur = r[0] === 'admin' ? 'admin/' + (r[1] || '') : (r[0] || '');
  if (cur === 'produto') cur = 'produtos';
  if (cur === 'insta') cur = 'instagram';
  if (cur === 'conteudo') cur = '';
  if (cur.indexOf('admin/') === 0 && ['admin/', 'admin/novo', 'admin/editar', 'admin/lote'].indexOf(cur) >= 0) cur = 'admin/';
  var t = abasLoja().slice();
  if (isStaff()) t.push(['admin/', 'Conteúdos'], ['admin/produtos', 'Produtos (admin)'], ['admin/instagram', 'Instagram (admin)'], ['admin/materiais', 'Mat. (admin)']);
  if (isGestor() || papel() === 'vendas') t.push(['admin/lojistas', 'Lojistas']);
  if (isStaff() || papel() === 'vendas') t.push(['admin/relatorio', 'Relatório']);
  function on(k) { return k === cur ? ' on' : ''; }
  $('#tabs').innerHTML = t.map(function (x) { return '<a class="' + on(x[0]) + '" href="#/' + x[0] + '">' + x[1] + '</a>'; }).join('');
  var b = abasLoja();
  if (isStaff()) b.push(['admin/', 'Painel', 'painel']);
  else if (papel() === 'vendas') b.push(['admin/lojistas', 'Lojistas', 'painel']);
  var painelOn = cur.indexOf('admin/') === 0;
  var bn = $('#bnav'); bn.classList.remove('hidden');
  bn.innerHTML = b.map(function (x) { var o = x[0].indexOf('admin/') === 0 ? painelOn : x[0] === cur; return '<a class="' + (o ? 'on' : '') + '" href="#/' + x[0] + '"' + (o ? ' aria-current="page"' : '') + '>' + ic(x[2]) + '<b>' + x[1] + '</b></a>'; }).join('');
  bn.style.setProperty('--n', b.length);
  $('#brandSub').textContent = isStaff() ? 'Lojistas · Painel' : 'Área do Lojista';
}
function render() {
  if (!S.me || !S.me.papel) return;
  fecharVisor(true);
  S.navs = (S.navs || 0) + 1;
  navTabs();
  var r = rota();
  px('PageView');
  window.scrollTo(0, 0);
  try {
    if (r[0] === 'conteudo') { renderConteudo(r[1]); return bannerPreview(); }
    if (r[0] === 'produtos') { renderProdutos(); return bannerPreview(); }
    if (r[0] === 'produto') { renderProduto(decodeURIComponent(r[1] || '')); return bannerPreview(); }
    if (r[0] === 'instagram') { renderInstaGrade(); return bannerPreview(); }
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
  view.innerHTML = '<div class="login"><h1>Área do Lojista</h1><p class="sub">Fotos, vídeos e legendas prontas para a sua loja postar a Indião.</p>' +
    '<div class="card"><ol class="passos"><li>Digite o e-mail da sua loja.</li><li>Abra o e-mail que vamos mandar e toque no link.</li><li>Pronto: você entra sem senha.</li></ol>' +
    '<label class="f" for="em">E-mail da loja</label><input class="inp big" id="em" type="email" inputmode="email" autocomplete="email" placeholder="seu@email.com">' +
    '<button class="btn t block big" id="go" style="margin-top:12px">Receber link de acesso</button>' +
    '<div id="codeBox" class="hidden"><p class="okbox">' + ic('check') + '<span>Enviamos o link. Abra o seu e-mail <b>neste celular</b> e toque em "Entrar". Não chegou? Veja a caixa de spam.</span></p>' +
    '<p class="sub" style="margin:10px 0 4px">Se o e-mail trouxer um código de números, digite aqui:</p>' +
    '<input class="inp big" id="cod" inputmode="numeric" maxlength="10" placeholder="Código"><button class="btn block big" id="ok" style="margin-top:8px">Entrar com o código</button></div>' +
    (msg ? '<p class="warnbox">' + esc(msg) + '</p>' : '') +
    '<p class="sub" style="margin-top:14px;font-size:14px">Área para lojistas parceiros e convidados da Indião. Depois de entrar, pedimos sua autorização antes de usar cookies de medição.</p>' +
    '<a class="btn ghost block" href="https://wa.me/' + WA_REP + '?text=' + encodeURIComponent('Olá! Quero ajuda para entrar na Área do Lojista Indião.') + '" target="_blank" rel="noopener">' + ic('wa') + 'Preciso de ajuda para entrar</a>' +
    '<p class="sub" style="margin-top:10px;font-size:14px;text-align:center">Ainda não revende? <a href="https://indiaostore.com.br/pages/b2b">Quero revender</a></p></div></div>';
  $('#go').onclick = async function () {
    var em = $('#em').value.trim().toLowerCase(); if (!em) { toast('Digite o e-mail da loja.'); $('#em').focus(); return; }
    this.disabled = true;
    var r = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true } });
    this.disabled = false;
    if (r.error) { toast('Não foi possível enviar: ' + r.error.message, 6000); return; }
    $('#codeBox').classList.remove('hidden'); this.textContent = 'Mandar o link de novo'; toast('Link enviado para ' + em);
  };
  $('#ok').onclick = async function () {
    var r = await sb.auth.verifyOtp({ email: $('#em').value.trim().toLowerCase(), token: $('#cod').value.trim(), type: 'email' });
    if (r.error) toast('Código errado ou vencido. Peça um link novo.', 5000);
  };
}
function renderSemAcesso(email) {
  $('#sair').classList.remove('hidden'); $('#rodape').classList.remove('hidden'); $('#ckPref').classList.add('hidden');
  view.innerHTML = '<div class="login"><h1>Acesso não liberado</h1><div class="card"><p>O e-mail <b>' + esc(email || '') + '</b> ainda não tem acesso à Área do Lojista.</p>' +
    '<p class="sub">A área é exclusiva para lojistas parceiros. Fale com o representante para liberar.</p>' +
    '<a class="btn wa block big" target="_blank" rel="noopener" href="https://wa.me/' + WA_REP + '?text=' + encodeURIComponent('Olá! Quero acesso à Área do Lojista Indião com o e-mail ' + (email || '')) + '">' + ic('wa') + 'Falar com o representante</a>' +
    '<button class="btn ghost block" style="margin-top:8px" onclick="document.getElementById(\'sair\').click()">Entrar com outro e-mail</button></div></div>';
}

// ---------- lojista: peças ----------
function tileConteudo(c) {
  var pt = partesTitulo(c);
  return '<a class="tile" href="#/conteudo/' + c.id + '">' + phHtml(c, 'r45') +
    '<div class="tx"><b>' + esc(pt.t) + '</b><span>' + qtdArq(c.arquivos.length) + '</span></div></a>';
}
function arqPorSku() { var m = {}; conteudosLojista().forEach(function (c) { c.skus.forEach(function (s) { m[s] = (m[s] || 0) + c.arquivos.length; }); }); return m; }
function contPorSku() { var m = {}; conteudosLojista().forEach(function (c) { c.skus.forEach(function (s) { m[s] = (m[s] || 0) + 1; }); }); return m; }
function tileProduto(p, mine, nArq) {
  var selo = mine ? '<span class="selo minha">' + ic('check') + 'Na sua loja</span>' : (p.selo === 'novidade' ? '<span class="selo">Novidade</span>' : p.selo === 'mais_pedido' ? '<span class="selo">Mais pedido</span>' : '');
  return '<a class="tile' + (mine ? ' mine' : '') + '" href="#/produto/' + encodeURIComponent(p.sku_base) + '"><div class="ph" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')">' + selo + '</div>' +
    '<div class="tx"><b>' + esc(p.nome) + '</b><span>' + esc(p.cores || '') + '</span>' +
    '<span class="tile-ft">' + (nArq ? ic('baixar') + nArq + (nArq === 1 ? ' foto' : ' fotos') + ' para baixar' : 'Fotos em breve') + '</span></div></a>';
}
// v1.4: todos os produtos, com os que a loja já tem primeiro. Produto sem "vender" só aparece para quem já comprou.
function produtosOrdenados(mine) {
  return S.produtos.filter(function (p) { return p.vender || mine[p.sku_base]; })
    .map(function (p, i) { return { p: p, i: i }; })
    .sort(function (a, b) { return (mine[b.p.sku_base] ? 1 : 0) - (mine[a.p.sku_base] ? 1 : 0) || a.i - b.i; })
    .map(function (x) { return x.p; });
}

// ---------- Instagram (grade no formato do perfil) ----------
var IG_PERFIL = 'https://www.instagram.com/indiaostore/';
var IG_PASSO = 12;
function igAtivos() { return S.insta.filter(function (x) { return x.ativo; }); }
function igCapaUrl(x) { if (!x || !x.capa) return ''; return x.capa.indexOf('img/') === 0 ? x.capa : (S.urls[x.capa] || ''); }
function igConteudo(x) {
  var c = x.conteudo_id && S.conteudos.find(function (c) { return c.id === x.conteudo_id; });
  if (!c) c = S.conteudos.find(function (c) { return c.ig_permalink && c.ig_permalink.replace(/\/?(\?.*)?$/, '/') === x.url; });
  return c && (isStaff() || visivel(c)) ? c : null;
}
function igTile(x) {
  var u = igCapaUrl(x), n = (x.skus || []).length;
  var ic2 = x.tipo === 'reel' || x.tipo === 'video' ? '▶' : x.tipo === 'carrossel' ? '❐' : '';
  return '<a class="igt" href="#/insta/' + x.id + '" style="' + (u ? "background-image:url('" + esc(u) + "')" : '') + '" aria-label="Post do Instagram' + (n ? ' com produto' : '') + '">' +
    (u ? '' : '<span class="igph">' + esc((x.legenda || x.titulo || 'Post do Instagram').slice(0, 90)) + '</span>') +
    (ic2 ? '<span class="igic">' + ic2 + '</span>' : '') +
    (n ? '<span class="igtag">' + ic('baixar') + esc(n === 1 ? ((produto(x.skus[0]) || {}).nome || x.skus[0]).replace(/^Camiseta |^Boné |^Cropped /, '') : n + ' produtos') + '</span>' : '') + '</a>';
}
function igGrade(lista, limite, idMais) {
  var h = '<div class="ig">' + lista.slice(0, limite).map(igTile).join('') + '</div>';
  if (lista.length > limite) h += '<button class="btn block big" id="' + idMais + '" style="margin-top:12px">Ver mais posts</button>';
  return h;
}

// ---------- lojista: início ----------
function renderInicio() {
  var lista = conteudosLojista(), kit = lista.filter(function (c) { return c.kit_semana; });
  var mine = minhasSkus(), apk = arqPorSku();
  var nome = (contaAtual() || {}).nome || S.me.nome || '';
  var h = '<h1 class="ola">Olá' + (nome ? ', ' + esc(nome) : '') + '!</h1><p class="sub">O que você quer fazer hoje?</p>';
  if (!isLojista() && !S.preview) h += '<p class="warnbox">Você está vendo a Área do Lojista como ' + esc(papel()) + ': aparece só o que está liberado e dentro da data. Para conferir o que uma loja vê (com "Na sua loja"), use <a href="#/admin/lojistas">Lojistas → Ver como esta loja</a>.</p>';
  var nTot = Object.keys(apk).reduce(function (s, k) { return s + apk[k]; }, 0);
  h += '<div class="acoes">' +
    '<a class="acao" href="#/produtos"><span class="acao-ic">' + ic('camisa') + '</span><span class="acao-tx"><b>Fotos dos produtos</b><small>' + (nTot ? nTot + ' fotos e vídeos para baixar e postar' : 'Baixe e poste na sua loja') + '</small></span>' + ic('seta') + '</a>' +
    '<a class="acao" href="#/instagram"><span class="acao-ic">' + ic('insta') + '</span><span class="acao-tx"><b>Posts do Instagram</b><small>Veja o que a Indião postou e baixe</small></span>' + ic('seta') + '</a>' +
    '<a class="acao" href="#/materiais"><span class="acao-ic">' + ic('livro') + '</span><span class="acao-tx"><b>Catálogos e materiais</b><small>Catálogo, guia de medidas e logos</small></span>' + ic('seta') + '</a>' +
    '<a class="acao verde" href="' + waGeral() + '" target="_blank" rel="noopener" data-wageral><span class="acao-ic">' + ic('wa') + '</span><span class="acao-tx"><b>Fazer pedido ou repor</b><small>Fale com o representante no WhatsApp</small></span>' + ic('seta') + '</a></div>';
  if (kit.length) {
    var k = capa(kit[0]);
    var nArq = kit.reduce(function (s, c) { return s + c.arquivos.length; }, 0);
    h += '<h2>Kit da semana</h2><div class="hero" style="' + (k && k.tipo === 'imagem' ? "background-image:url('" + esc(k.url) + "')" : '') + '"><div class="in"><b>' + esc(kit[0].titulo) + '</b>' +
      '<div style="margin:6px 0 12px;font-size:15px">' + qtdArq(nArq) + ' com legenda pronta</div>' +
      '<div class="duo"><button class="btn t big" type="button" data-tudo="' + kit.map(function (c) { return c.id; }).join(',') + '">' + ic('baixar') + 'Baixar o kit</button><a class="btn big" href="#/conteudo/' + kit[0].id + '">Ver o kit</a></div></div></div>';
  }
  var prods = produtosOrdenados(mine), minhas = prods.filter(function (p) { return mine[p.sku_base]; });
  if (minhas.length) {
    h += '<div class="h2row"><h2>Na sua loja <small>' + minhas.length + '</small></h2></div><p class="sub" style="margin-top:-6px">As peças que você já comprou. Toque para baixar as fotos.</p>' +
      '<div class="grid">' + minhas.slice(0, 4).map(function (p) { return tileProduto(p, true, apk[p.sku_base] || 0); }).join('') + '</div>' +
      (minhas.length > 4 ? '<a class="btn block big" style="margin-top:12px" href="#/produtos" data-filtro="minha">Ver as ' + minhas.length + ' peças da sua loja</a>' : '');
  }
  var novas = prods.filter(function (p) { return !mine[p.sku_base] && p.vender; });
  novas = novas.filter(function (p) { return p.selo === 'novidade'; }).concat(novas.filter(function (p) { return p.selo !== 'novidade'; }));
  if (novas.length) {
    h += '<h2>' + (minhas.length ? 'Novidades para a sua loja' : 'Produtos em destaque') + '</h2>' +
      (!minhas.length ? '<p class="sub" style="margin-top:-6px">' + (S.me.conta && S.me.conta.cliente === false ? 'Baixe o que quiser para conhecer a marca. Gostou? Toque em <b>Quero na minha loja</b>.' : 'Assim que os seus pedidos aparecerem aqui, as peças que você tem ficam em destaque.') + '</p>' : '') +
      '<div class="grid">' + novas.slice(0, minhas.length ? 4 : 6).map(function (p) { return tileProduto(p, false, apk[p.sku_base] || 0); }).join('') + '</div>' +
      '<a class="btn block big" style="margin-top:12px" href="#/produtos" data-filtro="todos">Ver todos os ' + prods.length + ' produtos</a>';
  }
  var igs = igAtivos();
  if (igs.length) {
    h += '<h2>Últimos posts do Instagram</h2>' + '<div class="ig">' + igs.slice(0, 6).map(igTile).join('') + '</div>' +
      '<a class="btn block big" style="margin-top:12px" href="#/instagram">Ver todos os ' + igs.length + ' posts</a>';
  }
  var extras = lista.filter(function (c) { return !c.kit_semana && (c.tema !== 'produto' || !c.skus.length); });
  if (extras.length) h += '<h2>Campanhas e datas</h2><div class="grid">' + extras.map(tileConteudo).join('') + '</div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-filtro]').forEach(function (a) { a.onclick = function () { S.f.prod = a.dataset.filtro; S.f.cat = 'Todas'; S.f.q = ''; }; });
}

// ---------- lojista: Instagram ----------
function renderInstaGrade() {
  var igs = igAtivos(), comProd = igs.filter(function (x) { return (x.skus || []).length; });
  if (!S.f.ig) S.f.ig = 'todos';
  var l = S.f.ig === 'prod' ? comProd : igs;
  S.igN = S.igN || IG_PASSO;
  var h = '<h1>Instagram da Indião</h1><p class="sub">Toque num post para ver os produtos dele e baixar as fotos.</p>' +
    '<div class="seg" role="tablist"><button type="button" class="' + (S.f.ig === 'todos' ? 'on' : '') + '" data-igf="todos">Todos<small>' + igs.length + '</small></button><button type="button" class="' + (S.f.ig === 'prod' ? 'on' : '') + '" data-igf="prod">Com produto<small>' + comProd.length + '</small></button></div>';
  h += l.length ? igGrade(l, S.igN, 'igMais') : '<div class="empty">Os posts entram aqui em breve.</div>';
  h += '<a class="btn ghost block" style="margin-top:10px" target="_blank" rel="noopener" href="' + IG_PERFIL + '">' + ic('insta') + 'Abrir @indiaostore no Instagram</a>';
  view.innerHTML = h;
  view.querySelectorAll('[data-igf]').forEach(function (b) { b.onclick = function () { S.f.ig = b.dataset.igf; S.igN = IG_PASSO; renderInstaGrade(); }; });
  var im = $('#igMais'); if (im) im.onclick = function () { S.igN += IG_PASSO; var y = window.scrollY; renderInstaGrade(); window.scrollTo(0, y); };
}
function prodLinha(s, o) {
  o = o || {};
  var p = produto(s), m = minhasSkus()[s], apk = arqPorSku(), n = apk[s] || 0;
  var conts = conteudosLojista().filter(function (c) { return c.skus.indexOf(s) >= 0; });
  var melhor = o.direto && o.direto.skus.indexOf(s) >= 0 ? o.direto : conts[0];
  var cta = ctaWa(s, m, 'block', false);
  if (o.cid) cta = cta.replace('data-cta=', 'data-cid="' + esc(o.cid) + '" data-cta=');
  return '<div class="pl"><a class="pl-top" href="#/produto/' + encodeURIComponent(s) + '"><span class="thumb" style="background-image:url(\'' + esc(fotoUrl(p)) + '\')"></span><span class="pl-tx"><b>' + esc(p ? p.nome : s) + '</b><small>REF ' + esc(s) + (p && p.cores ? ' · ' + esc(p.cores) : '') + '</small>' + (m ? '<span class="selo minha">' + ic('check') + 'Na sua loja</span>' : '') + '</span></a>' +
    '<div class="pl-btns">' + (o.baixar && melhor ? '<a class="btn t block" href="#/conteudo/' + melhor.id + '">' + ic('baixar') + 'Baixar conteúdo</a>' : '') +
    (o.todos !== false ? '<a class="btn block" href="#/produto/' + encodeURIComponent(s) + '">Ver todos os conteúdos' + (n ? ' (' + n + ')' : '') + '</a>' : '') + cta + '</div></div>';
}
function renderInsta(id) {
  var x = S.insta.find(function (i) { return i.id === id; });
  if (!x || (!x.ativo && !isStaff())) { view.innerHTML = voltarBtn('#/instagram', 'Instagram') + '<div class="empty">Post não encontrado.</div>'; return; }
  var direto = igConteudo(x), skus = x.skus || [];
  if (!S.pxi) S.pxi = {};
  if (!S.pxi[id] && skus.length) { S.pxi[id] = 1; px('ViewContent', { content_ids: skus, content_type: 'product', content_category: 'instagram' }); }
  var u = igCapaUrl(x), video = x.tipo === 'reel' || x.tipo === 'video';
  var h = voltarBtn('#/instagram', 'Instagram') + '<div class="two"><div>' +
    '<a class="igbig" href="' + esc(x.url) + '" target="_blank" rel="noopener" style="' + (u ? "background-image:url('" + esc(u) + "')" : '') + '">' + (video ? '<span class="igbig-play">▶</span>' : '') + '<span class="igbig-lb">' + ic('insta') + (video ? 'Assistir no Instagram' : 'Ver no Instagram') + '</span></a>' +
    (x.legenda ? '<p class="iglg">' + esc(x.legenda) + '</p>' : '') + (x.publicado_em ? '<p class="sub" style="font-size:13.5px">Publicado em ' + fmtData(x.publicado_em) + '</p>' : '') + '</div><div>';
  if (direto) h += '<button class="btn t block big" type="button" data-tudo="' + direto.id + '">' + ic('baixar') + 'Baixar o conteúdo deste post (' + direto.arquivos.length + ')</button>';
  h += '<h2>' + (skus.length === 1 ? 'Produto neste post' : 'Produtos neste post') + '</h2>';
  h += skus.length ? skus.map(function (s) { return prodLinha(s, { baixar: true, direto: direto }); }).join('')
    : '<div class="empty">Este post não tem produto marcado. Veja os produtos em <a href="#/produtos">Produtos</a>.</div>';
  if (isStaff()) h += '<a class="btn block" style="margin-top:8px" href="#/admin/instagram">Editar no painel</a>';
  h += '</div></div>';
  var outros = igAtivos().filter(function (i) { return i.id !== id; });
  if (outros.length) h += '<h2>Mais posts</h2>' + igGrade(outros, S.igN2 || IG_PASSO, 'igMais2');
  view.innerHTML = h;
  var im = $('#igMais2'); if (im) im.onclick = function () { S.igN2 = (S.igN2 || IG_PASSO) + IG_PASSO; var y = window.scrollY; renderInsta(id); window.scrollTo(0, y); };
}

// ---------- lojista: conteúdo ----------
function renderConteudo(id) {
  var c = S.conteudos.find(function (x) { return x.id === id; });
  if (!c || (!isStaff() && !visivel(c))) { view.innerHTML = voltarBtn('#/', 'Início') + '<div class="empty">Conteúdo não encontrado ou fora do ar.</div>'; return; }
  if (!S.pxv) S.pxv = {};
  if (!S.pxv[id]) { S.pxv[id] = 1; px('ViewContent', { content_ids: c.skus, content_type: 'product', content_category: 'conteudo_' + c.tema }); }
  var pt = partesTitulo(c);
  var h = voltarBtn('#/', 'Voltar') + '<h1>' + esc(pt.t) + '</h1>' + (pt.s ? '<p class="sub">' + esc(pt.s) + '</p>' : '') +
    '<div class="row" style="margin-bottom:12px">' + (c.kit_semana ? '<span class="tag t">Kit da semana</span>' : '') + (isStaff() ? '<span class="tag ' + STATUS[c.status][1] + '">' + STATUS[c.status][0] + '</span>' : '') + '</div>';
  if (c.arquivos.length > 1) h += '<button class="btn t block big" type="button" data-tudo="' + c.id + '">' + ic('baixar') + 'Baixar todas (' + c.arquivos.length + ')</button><p class="sub dica">Ou toque em <b>Baixar</b> embaixo de cada foto.</p>';
  h += midiaGrid(c) + legendaBox(c);
  if (c.skus.length) {
    h += '<h2>' + (c.skus.length === 1 ? 'Peça neste conteúdo' : 'Peças neste conteúdo') + '</h2>' + c.skus.map(function (s) { return prodLinha(s, { cid: c.id }); }).join('');
  }
  h += '<p class="sub" style="margin-top:16px;font-size:14px">Dica: marque @indiaostore no post. A gente reposta as melhores lojas.' + (c.ig_permalink ? ' <a target="_blank" rel="noopener" href="' + esc(c.ig_permalink) + '">Ver no nosso Instagram</a>' : '') + '</p>';
  if (isStaff()) h += '<a class="btn" href="#/admin/editar/' + c.id + '">Editar no painel</a>';
  view.innerHTML = h;
}

// ---------- lojista: produtos ----------
function renderProdutos() {
  var mine = minhasSkus(), apk = arqPorSku();
  if (!S.f.prod) S.f.prod = 'todos';   // v1.4: todos por padrão, com os da loja primeiro
  if (S.f.q == null) S.f.q = '';
  var todos = produtosOrdenados(mine);
  var nM = todos.filter(function (p) { return mine[p.sku_base]; }).length;
  var nNao = todos.length - nM;
  if (!nM && S.f.prod !== 'todos') S.f.prod = 'todos';
  var cats = ['Todas'].concat(todos.map(function (p) { return p.categoria; }).filter(function (v, i, s) { return s.indexOf(v) === i; }));
  var h = '<h1>Produtos</h1><p class="sub">Toque no produto para baixar as fotos.' + (nM ? ' Os que você tem na loja vêm primeiro.' : '') + '</p>' +
    '<label class="busca">' + ic('busca') + '<input type="search" id="pq" placeholder="Procurar pelo nome ou REF" value="' + esc(S.f.q) + '" enterkeyhint="search" autocomplete="off"></label>';
  if (nM) h += '<div class="seg" role="tablist">' + [['todos', 'Todos', todos.length], ['minha', 'Na minha loja', nM], ['nao', 'Ainda não tenho', nNao]].map(function (t) { return '<button type="button" class="' + (S.f.prod === t[0] ? 'on' : '') + '" data-p="' + t[0] + '">' + t[1] + '<small>' + t[2] + '</small></button>'; }).join('') + '</div>';
  h += '<div class="cats">' + cats.map(function (c) { return '<button type="button" class="chip' + (S.f.cat === c ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div><div id="plist"></div>';
  view.innerHTML = h;
  function lista() {
    var q = S.f.q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    var lst = todos.filter(function (p) {
      if (S.f.prod === 'minha' && !mine[p.sku_base]) return false;
      if (S.f.prod === 'nao' && mine[p.sku_base]) return false;
      if (S.f.cat !== 'Todas' && p.categoria !== S.f.cat) return false;
      if (q && (p.nome + ' ' + p.sku_base + ' ' + (p.cores || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(q) < 0) return false;
      return true;
    });
    $('#plist').innerHTML = (lst.length ? '<p class="sub cont">' + lst.length + (lst.length === 1 ? ' produto' : ' produtos') + '</p><div class="grid">' + lst.map(function (p) { return tileProduto(p, !!mine[p.sku_base], apk[p.sku_base] || 0); }).join('') + '</div>'
      : '<div class="empty">' + (q ? 'Nenhum produto com "' + esc(S.f.q) + '".' : S.f.prod === 'minha' ? 'Ainda não encontramos pedidos da sua loja aqui.' : 'Nada neste filtro.') + '<br><button class="btn" type="button" id="limpa" style="margin-top:10px">Ver todos os produtos</button></div>');
    var lp = $('#limpa'); if (lp) lp.onclick = function () { S.f.q = ''; S.f.cat = 'Todas'; S.f.prod = 'todos'; renderProdutos(); };
  }
  lista();
  $('#pq').oninput = function () { S.f.q = this.value; lista(); };
  view.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.f.prod = b.dataset.p; renderProdutos(); }; });
  view.querySelectorAll('[data-c]').forEach(function (b) { b.onclick = function () { S.f.cat = b.dataset.c; renderProdutos(); }; });
}
function renderProduto(sku) {
  var p = produto(sku); if (!p) { view.innerHTML = voltarBtn('#/produtos', 'Produtos') + '<div class="empty">Produto não encontrado.</div>'; return; }
  var comp = comprasAtuais().filter(function (c) { return c.sku_base === sku; }), m = comp.length > 0;
  px('ViewContent', { content_ids: [sku], content_type: 'product', content_category: p.categoria });
  var conts = conteudosLojista().filter(function (c) { return c.skus.indexOf(sku) >= 0; });
  var nArq = conts.reduce(function (s, c) { return s + c.arquivos.length; }, 0);
  var h = voltarBtn('#/produtos', 'Produtos') + '<div class="pd"><div class="pd-foto">' + (fotoUrl(p) ? '<img src="' + esc(fotoUrl(p)) + '" alt="' + esc(p.nome) + '">' : '<div class="pd-sem">Sem foto</div>') + '</div><div class="pd-info">' +
    '<h1>' + esc(p.nome) + '</h1><p class="ref">REF ' + esc(sku) + (p.selo === 'novidade' ? ' · <span class="selo">Novidade</span>' : '') + '</p>';
  if (m) {
    var ult = comp[0], porCor = {};
    comp.forEach(function (c) { var k = c.cor || 'Peças'; porCor[k] = (porCor[k] || 0) + Number(c.qtd || 0); });
    h += '<div class="mine-box">' + ic('check') + '<span><b>Na sua loja</b><br>' + Object.keys(porCor).map(function (k) { return esc(k) + ': ' + porCor[k] + ' peças'; }).join(' · ') + '<br><small>Último pedido em ' + fmtData(ult.data) + (ult.nf ? ' · NF ' + esc(ult.nf) : '') + '</small></span></div>';
  }
  h += '<div class="pd-cta">' + (nArq ? '<button class="btn t block big" type="button" data-tudo="' + conts.map(function (c) { return c.id; }).join(',') + '">' + ic('baixar') + 'Baixar todas as fotos (' + nArq + ')</button>' : '') +
    ctaWa(sku, m, 'block big', false) + '</div>';
  h += '<dl class="ficha">' + [['Cores', p.cores], ['Tamanhos', p.tamanhos], ['Grade', p.grade], ['Material', p.material], ['Coleção', p.colecao]].filter(function (x) { return x[1]; }).map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></div></div>';
  h += '<h2 id="fotos">Fotos e vídeos para baixar <small>' + nArq + '</small></h2>';
  if (!conts.length) h += '<div class="empty">Ainda sem fotos publicadas para este produto. O Marketing publica novidades toda semana.</div>';
  else {
    h += '<p class="sub dica">Toque em <b>Baixar</b> embaixo da foto. Para ver maior, toque na foto.</p>';
    conts.forEach(function (c) {
      if (conts.length > 1) { var pt = partesTitulo(c); h += '<h3 class="gtit">' + esc(pt.s || pt.t) + '</h3>'; }
      h += midiaGrid(c) + legendaBox(c);
    });
  }
  view.innerHTML = h;
}

// ---------- lojista: materiais (Catálogos) ----------
function renderMateriais() {
  var l = S.materiais.filter(function (x) { return x.ativo; });
  var h = '<h1>Catálogos e materiais</h1><p class="sub">Catálogos, guia de medidas, logos e selo de revendedor oficial.</p>';
  h += l.length ? '<div class="mats">' + l.map(function (x) {
    var ext = (x.path.split('.').pop() || '').toUpperCase();
    return '<div class="mat"><div class="mat-ic">' + esc(ext) + '</div><div class="mat-tx"><b>' + esc(x.titulo) + '</b><small>' + esc(x.descricao || '') + (x.bytes ? (x.descricao ? ' · ' : '') + (x.bytes / 1048576).toFixed(1).replace('.', ',') + ' MB' : '') + '</small></div><button class="btn t" type="button" data-m="' + x.id + '">' + ic('baixar') + 'Baixar</button></div>';
  }).join('') + '</div>' : '<div class="empty">Os materiais entram aqui em breve.</div>';
  view.innerHTML = h;
  view.querySelectorAll('[data-m]').forEach(function (b) {
    b.onclick = async function () {
      var x = S.materiais.find(function (m) { return m.id === b.dataset.m; });
      try { var r = chk(await sb.storage.from(BUCKET).createSignedUrl(x.path, 600, { download: x.path.split('/').pop() })); location.href = r.signedUrl; logEv('download', {}); toast('Baixando ' + x.titulo + '…'); } catch (e) { erro(e); }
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
$('#sair').onclick = function () { if (isLojista() && !confirm('Sair da Área do Lojista? Para entrar de novo, você recebe um link novo no e-mail.')) return; sb.auth.signOut().then(function () { location.hash = ''; location.reload(); }); };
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
