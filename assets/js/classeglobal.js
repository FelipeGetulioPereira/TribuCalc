/* TribuCalc — JavaScript global, carregado por todas as telas.
 * Utilidades, armazenamento, sessão, proteção das páginas, tema, notificações, modal de confirmação,
 * montagem do layout (cabeçalho, menu lateral, rodapé) e peças de resultado compartilhadas pelas calculadoras.
 * Cada tela usa o objeto global `TC` no seu próprio arquivo JS (telas/<tela>/<tela>.js).
 *
 * Toda tela fica em telas/<nome>/<nome>.html, sempre na mesma profundidade,
 * por isso os caminhos relativos abaixo (../../assets, ../<nome>/<nome>.html) valem para todas.
 */
(function () {
  'use strict';

  const RAIZ = '../../';
  const url = (tela) => `../${tela}/${tela}.html`;

  /* ================= Utilidades ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const USD = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' });
  const brl = (v) => BRL.format(v || 0);
  const usd = (v) => USD.format(v || 0);
  const pct = (v, d = 2) => (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%';
  const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const mem = {};
  const store = {
    get(k, def) { try { const v = localStorage.getItem(k); return v === null ? (k in mem ? mem[k] : def) : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : def; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  const sess = {
    get() { try { return JSON.parse(sessionStorage.getItem('tc_sessao') || localStorage.getItem('tc_sessao') || 'null') || mem.sessao || null; } catch (e) { return mem.sessao || null; } },
    set(v, lembrar) { mem.sessao = v; try { (lembrar ? localStorage : sessionStorage).setItem('tc_sessao', JSON.stringify(v)); } catch (e) {} },
    clear() { mem.sessao = null; try { localStorage.removeItem('tc_sessao'); sessionStorage.removeItem('tc_sessao'); } catch (e) {} },
    lembrada() { try { return !!localStorage.getItem('tc_sessao'); } catch (e) { return false; } }
  };

  /* Máscara monetária: o usuário digita só números e o campo formata em centavos (1.234,56) */
  const parseMoney = (s) => { const d = String(s || '').replace(/\D/g, ''); return d ? parseInt(d, 10) / 100 : 0; };
  const fmtMoney = (v) => (v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  document.addEventListener('input', (e) => {
    if (e.target.classList && e.target.classList.contains('money')) {
      e.target.value = fmtMoney(parseMoney(e.target.value));
      e.target.classList.remove('is-invalid');
    }
  });
  const val = (id) => parseMoney($('#' + id).value);

  /* CNPJ: máscara e dígitos verificadores */
  const maskCNPJ = (v) => v.replace(/\D/g, '').slice(0, 14).replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
  function cnpjValido(c) {
    c = c.replace(/\D/g, '');
    if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
    const calc = (n) => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += +c[i] * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
    return calc(12) === +c[12] && calc(13) === +c[13];
  }

  /* Hash simples para não guardar a senha em texto puro (simulação; não é segurança real) */
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return 'h' + h.toString(16); }

  /* ================= Notificações ================= */
  const ICONES = { success: 'check-circle-fill', danger: 'x-octagon-fill', warning: 'exclamation-triangle-fill', info: 'info-circle-fill' };
  function toast(tipo, titulo, msg = '') {
    const el = document.createElement('div');
    el.className = `toast align-items-center text-bg-${tipo}`;
    el.setAttribute('role', tipo === 'danger' ? 'alert' : 'status');
    el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi bi-${ICONES[tipo]}"></i><div><strong>${esc(titulo)}</strong>${msg ? `<div class="small">${esc(msg)}</div>` : ''}</div></div><button type="button" class="btn-close ${tipo === 'warning' ? '' : 'btn-close-white'} me-2 m-auto" data-bs-dismiss="toast" aria-label="Fechar"></button></div>`;
    $('#toasts').appendChild(el);
    const t = new bootstrap.Toast(el, { delay: tipo === 'danger' ? 5000 : 3500 });
    el.addEventListener('hidden.bs.toast', () => el.remove());
    t.show();
  }

  /* Mensagem que sobrevive à troca de página (ex.: "Bem-vindo" depois do login) */
  function flash(tipo, titulo, msg = '') {
    try { const l = JSON.parse(sessionStorage.getItem('tc_flash') || '[]'); l.push([tipo, titulo, msg]); sessionStorage.setItem('tc_flash', JSON.stringify(l)); } catch (e) {}
  }
  function mostrarFlash() {
    try { const l = JSON.parse(sessionStorage.getItem('tc_flash') || '[]'); sessionStorage.removeItem('tc_flash'); l.forEach((m) => toast(...m)); } catch (e) {}
  }
  const irPara = (tela) => { location.href = url(tela); };

  let confirmarAcao = null;
  const modalConfirmar = () => bootstrap.Modal.getOrCreateInstance('#modal-confirmar');
  function confirmar(titulo, texto, botao, fn) {
    $('#mc-titulo').textContent = titulo; $('#mc-texto').textContent = texto;
    $('#mc-ok').innerHTML = `<i class="bi bi-trash3 me-1"></i>${esc(botao)}`;
    confirmarAcao = fn; modalConfirmar().show();
  }

  /* ================= Tema claro/escuro (persistente) ================= */
  function aplicarTema(t, salvar = true) {
    document.documentElement.setAttribute('data-bs-theme', t);
    if (salvar) { try { localStorage.setItem('tc_tema', t); } catch (e) {} }
    const btn = $('#btn-tema');
    if (btn) {
      btn.innerHTML = `<i class="bi bi-${t === 'dark' ? 'sun' : 'moon-stars'}"></i>`;
      btn.setAttribute('aria-label', t === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro');
    }
    const r = $(`input[name=cfg-tema][value=${t}]`); if (r) r.checked = true;
  }
  const temaAtual = () => document.documentElement.getAttribute('data-bs-theme') || 'light';

  /* Exibir/ocultar senha */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.toggle-pass'); if (!b) return;
    const inp = document.getElementById(b.dataset.target);
    const mostrar = inp.type === 'password';
    inp.type = mostrar ? 'text' : 'password';
    b.innerHTML = `<i class="bi bi-eye${mostrar ? '-slash' : ''}"></i>`;
    b.setAttribute('aria-pressed', String(mostrar));
    b.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Exibir senha');
    inp.focus();
  });

  /* ================= Usuários e sessão (simulados no navegador) ================= */
  function usuarios() {
    const u = store.get('tc_usuarios', null);
    if (u) return u;
    const seed = [{ nome: 'Aluno', email: 'aluno@tribucalc.com', senha: hash('aluno@123'), perfil: 'Dono de pequena empresa' }];
    store.set('tc_usuarios', seed); return seed;
  }
  let usuario = null;
  const chave = (k) => `tc_${k}_${usuario.email}`;
  const historico = () => store.get(chave('hist'), []);
  const empresas = () => store.get(chave('emp'), []);

  /* Dados de exemplo da conta de demonstração (usa o motor de cálculo: a tela de login carrega taxes.js) */
  function seedDemo() {
    if (usuario.email !== 'aluno@tribucalc.com' || store.get(chave('seed'), false)) return;
    const agora = Date.now(), h = (d) => new Date(agora - d * 864e5).toISOString();
    const s1 = Tax.salarioLiquido({ bruto: 4800 }), s2 = Tax.salarioLiquido({ bruto: 9200, dependentes: 1 });
    const m = Tax.mei({ atividade: 'servicos', faturamentoAnual: 60000 });
    const sn = Tax.simples({ anexo: 'I', rbt12: 540000, receitaMes: 45000 });
    store.set(chave('hist'), [
      { id: uid(), data: h(6), tipo: 'Salário', desc: 'Salário bruto ' + brl(4800), base: 4800, tributos: s1.totalTributos, det: [['INSS', s1.inss.valor], ['IRRF', s1.irrf.valor], ['Líquido', s1.liquido]] },
      { id: uid(), data: h(4), tipo: 'Salário', desc: 'Salário bruto ' + brl(9200) + ', 1 dependente', base: 9200, tributos: s2.totalTributos, det: [['INSS', s2.inss.valor], ['IRRF', s2.irrf.valor], ['Líquido', s2.liquido]] },
      { id: uid(), data: h(3), tipo: 'MEI', desc: 'MEI de serviços', base: 60000, tributos: m.anual, det: [['DAS mensal', m.mensal], ['DAS anual', m.anual]] },
      { id: uid(), data: h(1), tipo: 'Simples', desc: 'Anexo I, RBT12 ' + brl(540000), base: 45000, tributos: sn.das, det: [['Alíquota efetiva', pct(sn.efetiva)], ['DAS', sn.das]] }
    ]);
    store.set(chave('emp'), [
      { id: uid(), cnpj: '00000000000191', razao: 'BANCO DO BRASIL SA', cidade: 'BRASILIA', uf: 'DF', cnae: 'Bancos múltiplos, com carteira comercial', regime: 'Lucro Real', anexo: 'I', rbt: 0 },
      { id: uid(), cnpj: '11222333000181', razao: 'Padaria Exemplo Ltda (fictícia)', cidade: 'Campinas', uf: 'SP', cnae: 'Padaria e confeitaria', regime: 'Simples Nacional', anexo: 'I', rbt: 540000 }
    ]);
    store.set(chave('seed'), true);
  }

  function entrar(u, lembrar) {
    usuario = { nome: u.nome, email: u.email, perfil: u.perfil };
    sess.set(usuario, lembrar);
    seedDemo();
  }

  function atualizarCabecalho() {
    if (!usuario) return;
    const primeiro = usuario.nome.split(' ')[0];
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('user-nome', primeiro); set('ola-nome', primeiro); set('user-email', usuario.email);
    set('avatar', usuario.nome.trim()[0].toUpperCase());
  }

  /* ================= Layout ================= */
  const MENU = [
    ['Geral', [['painel', 'grid-1x2', 'Painel']]],
    ['Calculadoras', [['salario', 'person-badge', 'Salário líquido'], ['mei', 'shop', 'MEI'], ['simples', 'building', 'Simples Nacional'], ['comparador', 'layout-split', 'Comparar regimes'], ['importacao', 'box-seam', 'Compras internacionais']]],
    ['Registros', [['empresas', 'briefcase', 'Empresas'], ['historico', 'clock-history', 'Histórico']]],
    ['Conta', [['configuracoes', 'gear', 'Configurações'], ['ajuda', 'question-circle', 'Ajuda']]]
  ];

  function htmlApp(tela, titulo) {
    const menu = MENU.map(([grupo, itens]) => `<span class="nav-label">${grupo}</span>` + itens.map(([r, ic, nome]) =>
      `<a class="side-link${r === tela ? ' active' : ''}" href="${url(r)}"${r === tela ? ' aria-current="page"' : ''}><i class="bi bi-${ic}"></i>${nome}</a>`).join('')).join('');
    return `
  <header class="app-header navbar sticky-top px-3">
    <button class="btn btn-icon d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#sidebar" aria-controls="sidebar" aria-label="Abrir menu"><i class="bi bi-list fs-4"></i></button>
    <a class="brand-lockup small-lockup text-decoration-none" href="${url('painel')}">
      <img class="logo-img logo-light" src="${RAIZ}assets/img/logo.png" alt="TribuCalc — Calculadora inteligente de tributos">
      <img class="logo-img logo-dark" src="${RAIZ}assets/img/logo-dark.png" alt="" aria-hidden="true">
    </a>
    <nav aria-label="breadcrumb" class="d-none d-md-block ms-4 me-auto">
      <ol class="breadcrumb mb-0"><li class="breadcrumb-item"><a href="${url('painel')}">Início</a></li><li class="breadcrumb-item active" aria-current="page" id="crumb">${esc(titulo)}</li></ol>
    </nav>
    <div class="d-flex align-items-center gap-2 ms-auto">
      <button class="btn btn-icon theme-toggle" type="button" id="btn-tema" aria-label="Ativar modo escuro" title="Alternar modo claro/escuro"><i class="bi bi-moon-stars"></i></button>
      <div class="dropdown">
        <button class="btn user-btn dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false"><span class="avatar" id="avatar">D</span><span class="d-none d-sm-inline" id="user-nome">aluno</span></button>
        <ul class="dropdown-menu dropdown-menu-end">
          <li><h6 class="dropdown-header" id="user-email">aluno@tribucalc.com</h6></li>
          <li><a class="dropdown-item" href="${url('configuracoes')}"><i class="bi bi-gear me-2"></i>Configurações</a></li>
          <li><a class="dropdown-item" href="${url('ajuda')}"><i class="bi bi-question-circle me-2"></i>Ajuda</a></li>
          <li><hr class="dropdown-divider"></li>
          <li><button class="dropdown-item text-danger" id="btn-sair"><i class="bi bi-box-arrow-right me-2"></i>Sair</button></li>
        </ul>
      </div>
    </div>
  </header>
  <div class="app-body">
    <aside class="offcanvas-lg offcanvas-start sidebar" tabindex="-1" id="sidebar" aria-label="Menu principal">
      <div class="offcanvas-header d-lg-none"><span class="fw-semibold">Menu</span><button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#sidebar" aria-label="Fechar"></button></div>
      <nav class="offcanvas-body flex-column">${menu}</nav>
    </aside>
    <main class="content" id="conteudo" tabindex="-1"></main>
  </div>
  <footer class="app-footer">
    <span>© 2026 TribuCalc · Projeto acadêmico de Interface Homem-Computador</span>
    <span>Valores estimados com base na legislação de 2026 · <a href="${url('ajuda')}">Fontes</a></span>
  </footer>`;
  }

  const HTML_AUTH_MARCA = `
  <aside class="auth-brand">
    <div class="brand-lockup">
      <img class="logo-img" src="${RAIZ}assets/img/logo-dark.png" alt="TribuCalc — Calculadora inteligente de tributos">
    </div>
    <h1 class="auth-title">Saiba quanto vai para o Leão antes de fechar a conta.</h1>
    <ul class="auth-points">
      <li><i class="bi bi-person-badge"></i> Salário líquido com INSS e IRRF de 2026</li>
      <li><i class="bi bi-shop"></i> DAS do MEI e do Simples Nacional</li>
      <li><i class="bi bi-layout-split"></i> Simples × Lucro Presumido lado a lado</li>
      <li><i class="bi bi-box-seam"></i> Imposto de compras internacionais com cotação do dia</li>
    </ul>
    <svg class="auth-art" viewBox="0 0 420 260" aria-hidden="true">
      <defs><linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient></defs>
      <rect x="40" y="30" width="200" height="210" rx="16" fill="url(#g1)" stroke="#fff" stroke-opacity=".35"/>
      <rect x="62" y="52" width="156" height="44" rx="8" fill="#fff" fill-opacity=".9"/>
      <text x="206" y="82" text-anchor="end" font-family="Inter" font-weight="700" font-size="20" fill="#1d4f66">R$ 4.498,49</text>
      <g fill="#fff" fill-opacity=".55"><rect x="62" y="110" width="34" height="26" rx="6"/><rect x="103" y="110" width="34" height="26" rx="6"/><rect x="144" y="110" width="34" height="26" rx="6"/><rect x="62" y="144" width="34" height="26" rx="6"/><rect x="103" y="144" width="34" height="26" rx="6"/><rect x="144" y="144" width="34" height="26" rx="6"/><rect x="62" y="178" width="34" height="26" rx="6"/><rect x="103" y="178" width="34" height="26" rx="6"/><rect x="144" y="178" width="34" height="26" rx="6"/></g>
      <rect x="185" y="110" width="33" height="94" rx="6" fill="#e3120b"/>
      <rect x="262" y="70" width="130" height="150" rx="10" fill="#fff" fill-opacity=".92"/>
      <g fill="#2e6f8e"><rect x="280" y="92" width="70" height="8" rx="4"/><rect x="280" y="112" width="94" height="6" rx="3" fill-opacity=".35"/><rect x="280" y="126" width="80" height="6" rx="3" fill-opacity=".35"/><rect x="280" y="140" width="88" height="6" rx="3" fill-opacity=".35"/></g>
      <rect x="280" y="164" width="60" height="10" rx="5" fill="#1d4f66"/><rect x="280" y="184" width="94" height="18" rx="5" fill="#2e6f8e" fill-opacity=".15"/>
    </svg>
  </aside>`;

  const HTML_COMUNS = `
<div class="modal fade" id="modal-confirmar" tabindex="-1" aria-labelledby="mc-titulo" aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
    <div class="modal-body text-center p-4">
      <div class="confirm-icon"><i class="bi bi-exclamation-triangle"></i></div>
      <h2 class="h5 mt-3" id="mc-titulo">Excluir registro?</h2>
      <p class="text-body-secondary mb-4" id="mc-texto">Esta ação não pode ser desfeita.</p>
      <div class="d-flex gap-2 justify-content-center"><button class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-danger" id="mc-ok"><i class="bi bi-trash3 me-1"></i>Excluir</button></div>
    </div>
  </div></div>
</div>
<div class="toast-container position-fixed top-0 end-0 p-3" id="toasts" aria-live="polite" aria-atomic="false"></div>`;

  /* Envolve a <section class="view"> da página no layout da sua área (pública ou logada) */
  function montar(area, tela, titulo) {
    const view = $('.view');
    const casca = document.createElement('div');
    if (area === 'auth') {
      casca.id = 'auth'; casca.className = 'auth';
      casca.innerHTML = HTML_AUTH_MARCA + '<main class="auth-main"></main>';
      $('.auth-main', casca).appendChild(view);
    } else {
      casca.id = 'app'; casca.className = 'app';
      casca.innerHTML = htmlApp(tela, titulo);
      $('#conteudo', casca).appendChild(view);
    }
    document.body.prepend(casca);
    document.body.insertAdjacentHTML('beforeend', HTML_COMUNS);

    $('#mc-ok').addEventListener('click', () => { modalConfirmar().hide(); if (confirmarAcao) confirmarAcao(); confirmarAcao = null; });
    const btnTema = $('#btn-tema');
    if (btnTema) btnTema.addEventListener('click', () => { const t = temaAtual() === 'dark' ? 'light' : 'dark'; aplicarTema(t); toast('info', t === 'dark' ? 'Modo escuro ativado' : 'Modo claro ativado'); });
    const btnSair = $('#btn-sair');
    if (btnSair) btnSair.addEventListener('click', () => { sess.clear(); usuario = null; flash('info', 'Você saiu da sua conta'); irPara('login'); });

    document.body.classList.add('tc-pronto');
  }

  /* ================= Proteção das páginas ================= */
  const PUBLICAS = ['login', 'cadastro', 'recuperar'];
  const PRIVADAS = ['painel', 'salario', 'mei', 'simples', 'comparador', 'importacao', 'empresas', 'historico', 'configuracoes', 'ajuda'];

  function iniciar() {
    const area = document.body.dataset.area, tela = document.body.dataset.tela, titulo = document.body.dataset.titulo || '';
    const s = sess.get();
    if (s && usuarios().some((u) => u.email === s.email)) usuario = s;
    if (area === 'app' && !usuario) { if (PRIVADAS.includes(tela)) store.set('tc_destino', tela); location.replace(url('login')); return false; }
    if (area === 'auth' && usuario) { location.replace(url('painel')); return false; }
    montar(area, tela, titulo);
    aplicarTema(temaAtual(), false);
    atualizarCabecalho();
    mostrarFlash();
    return true;
  }

  /* ================= Peças compartilhadas pelas calculadoras ================= */
  const ultimo = {};
  function salvarHistorico(item) {
    const h = historico(); h.push({ id: uid(), data: new Date().toISOString(), ...item }); store.set(chave('hist'), h);
    toast('success', 'Simulação salva com sucesso!', 'Disponível em Histórico.');
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-salvar]'); if (!b) return;
    const it = ultimo[b.dataset.salvar]; if (it) salvarHistorico(it);
  });

  function linhas(rows, total) {
    return `<table class="lines"><tbody>${rows.map(([l, v, s]) => `<tr><td>${esc(l)}${s ? `<small>${esc(s)}</small>` : ''}</td><td>${esc(v)}</td></tr>`).join('')}${total ? `<tr class="total"><td>${esc(total[0])}</td><td>${esc(total[1])}</td></tr>` : ''}</tbody></table>`;
  }
  function barra(partes) {
    const tot = partes.reduce((a, p) => a + Math.max(0, p.v), 0) || 1;
    return `<div class="stack-bar" role="img" aria-label="${esc(partes.map((p) => p.l + ' ' + pct(p.v / tot, 1)).join(', '))}">${partes.map((p) => `<span style="width:${(Math.max(0, p.v) / tot * 100).toFixed(2)}%;background:${p.c}"></span>`).join('')}</div><div class="legend">${partes.filter((p) => p.v > 0).map((p) => `<span><i style="background:${p.c}"></i>${esc(p.l)} ${pct(p.v / tot, 1)}</span>`).join('')}</div>`;
  }
  const COR = { liq: 'var(--tc-primary)', inss: '#8aa6b3', ir: '#e3120b', out: '#c9d3d8', icms: '#d98c2b' };
  const acoes = (k) => `<div class="result-actions"><button class="btn btn-primary" type="button" data-salvar="${k}"><i class="bi bi-floppy me-1"></i>Salvar no histórico</button><a class="btn btn-outline-secondary" href="${url('historico')}">Ver histórico</a></div>`;
  const vazio = (t) => `<div class="empty"><i class="bi bi-calculator"></i>${esc(t)}</div>`;

  function exigir(id, ok, msg, avisar) {
    const el = $('#' + id); el.classList.toggle('is-invalid', !ok && avisar);
    if (!ok && avisar) { toast('warning', msg); el.focus(); }
    return ok;
  }

  /* ================= DataTables (Empresas e Histórico) ================= */
  const DT_PT = {
    decimal: ',', thousands: '.', emptyTable: 'Nenhum registro encontrado', info: 'Mostrando _START_ a _END_ de _TOTAL_', infoEmpty: '0 registros',
    infoFiltered: '(filtrado de _MAX_)', lengthMenu: '_MENU_ por página', loadingRecords: 'Carregando…', search: 'Pesquisar:', zeroRecords: 'Nada encontrado para a pesquisa',
    paginate: { first: 'Primeira', last: 'Última', next: 'Próxima', previous: 'Anterior' }, aria: { orderable: 'Ordenar por esta coluna', orderableReverse: 'Inverter ordem' }
  };
  const valorOrdenavel = (fmt) => (d, type) => (type === 'display' || type === 'filter' ? fmt(d) : d);
  const btnAcoes = (id, extra) => `<div class="d-inline-flex gap-1">${extra}<button class="btn btn-sm btn-outline-danger btn-acao" data-del="${esc(id)}" aria-label="Excluir" title="Excluir"><i class="bi bi-trash3"></i></button></div>`;

  /* ================= API pública para os JS das telas ================= */
  window.TC = {
    $, $$, esc, brl, usd, pct, dataHora, uid, store, sess, parseMoney, fmtMoney, val, maskCNPJ, cnpjValido, hash,
    toast, flash, confirmar, aplicarTema, temaAtual, url, irPara,
    usuarios, entrar, chave, historico, empresas, atualizarCabecalho,
    get usuario() { return usuario; },
    ultimo, linhas, barra, COR, acoes, vazio, exigir, DT_PT, valorOrdenavel, btnAcoes
  };
  /* false quando a página redirecionou (ex.: tela logada sem sessão): o JS da tela não deve rodar */
  window.TC.ativo = iniciar();
})();
