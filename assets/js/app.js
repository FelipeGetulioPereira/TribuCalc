/* TribuCalc — interface: rotas, autenticação simulada, tema, calculadoras, CRUD e tabelas */
(function () {
  'use strict';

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
    clear() { mem.sessao = null; try { localStorage.removeItem('tc_sessao'); sessionStorage.removeItem('tc_sessao'); } catch (e) {} }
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

  let confirmarAcao = null;
  const modalConfirmar = () => bootstrap.Modal.getOrCreateInstance('#modal-confirmar');
  function confirmar(titulo, texto, botao, fn) {
    $('#mc-titulo').textContent = titulo; $('#mc-texto').textContent = texto;
    $('#mc-ok').innerHTML = `<i class="bi bi-trash3 me-1"></i>${esc(botao)}`;
    confirmarAcao = fn; modalConfirmar().show();
  }
  $('#mc-ok').addEventListener('click', () => { modalConfirmar().hide(); if (confirmarAcao) confirmarAcao(); confirmarAcao = null; });

  /* ================= Tema claro/escuro (persistente) ================= */
  function aplicarTema(t, salvar = true) {
    document.documentElement.setAttribute('data-bs-theme', t);
    if (salvar) { try { localStorage.setItem('tc_tema', t); } catch (e) {} }
    const btn = $('#btn-tema');
    btn.innerHTML = `<i class="bi bi-${t === 'dark' ? 'sun' : 'moon-stars'}"></i>`;
    btn.setAttribute('aria-label', t === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro');
    const r = $(`input[name=cfg-tema][value=${t}]`); if (r) r.checked = true;
  }
  const temaAtual = () => document.documentElement.getAttribute('data-bs-theme') || 'light';
  $('#btn-tema').addEventListener('click', () => { const t = temaAtual() === 'dark' ? 'light' : 'dark'; aplicarTema(t); toast('info', t === 'dark' ? 'Modo escuro ativado' : 'Modo claro ativado'); });
  $$('input[name=cfg-tema]').forEach((r) => r.addEventListener('change', () => aplicarTema(r.value)));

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

  // Login
  $('#form-login').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, email = $('#login-email'), senha = $('#login-senha');
    f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    const btn = f.querySelector('[type=submit]'), sp = btn.querySelector('.spinner-border');
    btn.disabled = true; sp.classList.remove('d-none');
    setTimeout(() => {
      btn.disabled = false; sp.classList.add('d-none');
      const u = usuarios().find((x) => x.email.toLowerCase() === email.value.trim().toLowerCase());
      if (!u || u.senha !== hash(senha.value)) {
        f.classList.remove('was-validated');
        senha.classList.add('is-invalid'); senha.value = '';
        toast('danger', 'E-mail ou senha incorretos', 'Confira os dados e tente novamente.');
        senha.focus(); return;
      }
      entrar(u, $('#login-lembrar').checked);
      f.reset(); f.classList.remove('was-validated');
      toast('success', 'Bem-vindo, ' + u.nome.split(' ')[0] + '!');
      location.hash = store.get('tc_destino', '') || 'painel'; store.del('tc_destino');
    }, 700);
  });
  $('#login-senha').addEventListener('input', (e) => e.target.classList.remove('is-invalid'));

  // Cadastro
  function forcaSenha(s) {
    let p = 0; if (s.length >= 8) p++; if (/[a-z]/i.test(s) && /\d/.test(s)) p++; if (/[^a-z0-9]/i.test(s)) p++; if (s.length >= 12) p++;
    return p;
  }
  $('#cad-senha').addEventListener('input', (e) => {
    const p = forcaSenha(e.target.value), cores = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'], txt = ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte'];
    const b = $('#forca-barra'); b.className = 'progress-bar ' + cores[p]; b.style.width = (p / 4 * 100) + '%';
    $('#forca-texto').textContent = e.target.value ? 'Força da senha: ' + txt[p] : 'Use 8+ caracteres, com letras, números e símbolo.';
  });
  $('#form-cadastro').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, s1 = $('#cad-senha'), s2 = $('#cad-senha2'), em = $('#cad-email');
    s1.setCustomValidity(/[a-z]/i.test(s1.value) && /\d/.test(s1.value) ? '' : 'fraca');
    s2.setCustomValidity(s1.value === s2.value ? '' : 'diferente');
    const lista = usuarios();
    const existe = lista.some((u) => u.email.toLowerCase() === em.value.trim().toLowerCase());
    em.setCustomValidity(existe ? 'existe' : '');
    $('#cad-email-fb').textContent = existe ? 'Este e-mail já está cadastrado.' : 'Informe um e-mail válido.';
    f.classList.add('was-validated');
    if (!f.checkValidity()) { toast('warning', 'Revise os campos destacados'); return; }
    lista.push({ nome: $('#cad-nome').value.trim(), email: em.value.trim(), senha: hash(s1.value), perfil: $('#cad-perfil').value });
    store.set('tc_usuarios', lista);
    toast('success', 'Conta criada com sucesso!', 'Agora é só entrar com seu e-mail e senha.');
    $('#login-email').value = em.value.trim();
    f.reset(); f.classList.remove('was-validated'); $('#forca-barra').style.width = 0;
    location.hash = 'login';
  });

  // Recuperar
  $('#form-recuperar').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    $('#rec-ok').classList.remove('d-none'); toast('success', 'Solicitação enviada');
  });

  $('#btn-sair').addEventListener('click', () => { sess.clear(); usuario = null; toast('info', 'Você saiu da sua conta'); location.hash = 'login'; });

  /* ================= Rotas ================= */
  const PUBLICAS = ['login', 'cadastro', 'recuperar'];
  const PRIVADAS = ['painel', 'salario', 'mei', 'simples', 'comparador', 'importacao', 'empresas', 'historico', 'configuracoes', 'ajuda'];
  const aoAbrir = {};

  function rota() {
    let r = (location.hash || '').replace('#', '') || (usuario ? 'painel' : 'login');
    if (!usuario && !PUBLICAS.includes(r)) { if (PRIVADAS.includes(r)) store.set('tc_destino', r); r = 'login'; history.replaceState(null, '', '#login'); }
    if (usuario && PUBLICAS.includes(r)) { r = 'painel'; history.replaceState(null, '', '#painel'); }
    const publica = PUBLICAS.includes(r);
    $('#auth').classList.toggle('d-none', !publica);
    $('#app').classList.toggle('d-none', publica);
    if (publica) {
      $$('[data-auth]').forEach((s) => s.classList.toggle('d-none', s.dataset.auth !== r));
      $('#rec-ok').classList.add('d-none');
      document.title = { login: 'Entrar', cadastro: 'Criar conta', recuperar: 'Recuperar senha' }[r] + ' · TribuCalc';
      return;
    }
    if (!PRIVADAS.includes(r)) r = '404';
    $$('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === r));
    $$('.side-link').forEach((a) => { const on = a.dataset.route === r; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const titulo = $(`.view[data-view="${r}"]`).dataset.title;
    $('#crumb').textContent = titulo; document.title = titulo + ' · TribuCalc';
    const oc = bootstrap.Offcanvas.getInstance('#sidebar'); if (oc) oc.hide();
    atualizarCabecalho();
    if (aoAbrir[r]) aoAbrir[r]();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', rota);

  function atualizarCabecalho() {
    if (!usuario) return;
    $('#user-nome').textContent = usuario.nome.split(' ')[0];
    $('#ola-nome').textContent = usuario.nome.split(' ')[0];
    $('#user-email').textContent = usuario.email;
    $('#avatar').textContent = usuario.nome.trim()[0].toUpperCase();
  }

  /* ================= Histórico (salvar) ================= */
  function salvarHistorico(item) {
    const h = historico(); h.push({ id: uid(), data: new Date().toISOString(), ...item }); store.set(chave('hist'), h);
    toast('success', 'Simulação salva com sucesso!', 'Disponível em Histórico.');
  }
  const ultimo = {};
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
  const acoes = (k) => `<div class="result-actions"><button class="btn btn-primary" type="button" data-salvar="${k}"><i class="bi bi-floppy me-1"></i>Salvar no histórico</button><a class="btn btn-outline-secondary" href="#historico">Ver histórico</a></div>`;

  function exigir(id, ok, msg, avisar) {
    const el = $('#' + id); el.classList.toggle('is-invalid', !ok && avisar);
    if (!ok && avisar) { toast('warning', msg); el.focus(); }
    return ok;
  }

  /* ================= Calculadora: Salário ================= */
  function calcSalario(avisar) {
    const bruto = val('sal-bruto');
    if (!exigir('sal-bruto', bruto > 0, 'Informe o salário bruto', avisar)) return;
    const dep = Math.max(0, parseInt($('#sal-dep').value, 10) || 0);
    const r = Tax.salarioLiquido({ bruto, dependentes: dep, pensao: val('sal-pensao'), outros: val('sal-outros') });
    const isento = r.irrf.valor === 0 && r.irrf.impostoTabela > 0;
    $('#r-salario').innerHTML = `
      <div class="result-kicker">Salário líquido estimado</div>
      <div class="result-big">${brl(r.liquido)}</div>
      <div class="result-note">Tributos retidos: <strong>${brl(r.totalTributos)}</strong> (${pct(r.cargaPct, 1)} do bruto) ${isento ? '<span class="chip ms-1">Isento de IR pela Lei 15.270/2025</span>' : ''}</div>
      ${barra([{ l: 'Líquido', v: r.liquido, c: COR.liq }, { l: 'INSS', v: r.inss.valor, c: COR.inss }, { l: 'IRRF', v: r.irrf.valor, c: COR.ir }, { l: 'Outros', v: r.pensao + r.outros, c: COR.out }])}
      ${linhas([
        ['Salário bruto', brl(r.bruto)],
        ['INSS', '− ' + brl(r.inss.valor), 'Alíquota efetiva ' + pct(r.inss.aliqEfetiva) + (bruto > Tax.INSS_TETO ? ' · limitado ao teto' : '')],
        ['IRRF', '− ' + brl(r.irrf.valor), `${r.irrf.modalidade} · base ${brl(r.irrf.base)} · tabela ${brl(r.irrf.impostoTabela)}${r.irrf.reducao ? ' − redução ' + brl(r.irrf.reducao) : ''}`],
        ['Pensão e outros descontos', '− ' + brl(r.pensao + r.outros)]
      ], ['Líquido a receber', brl(r.liquido)])}
      <p class="small text-body-secondary mt-3 mb-0"><i class="bi bi-piggy-bank me-1"></i>O empregador ainda deposita ${brl(r.fgts)} de FGTS (8%), que não sai do seu salário.</p>
      ${acoes('salario')}`;
    ultimo.salario = { tipo: 'Salário', desc: 'Salário bruto ' + brl(bruto) + (dep ? `, ${dep} dependente(s)` : ''), base: bruto, tributos: r.totalTributos, det: [['INSS', r.inss.valor], ['IRRF', r.irrf.valor], ['Líquido', r.liquido]] };
    if (avisar) toast('success', 'Cálculo concluído');
  }
  $('#f-salario').addEventListener('submit', (e) => { e.preventDefault(); calcSalario(true); });
  $('#f-salario').addEventListener('reset', () => setTimeout(() => { $('#sal-bruto').value = '0,00'; $('#r-salario').innerHTML = vazio('Informe o salário bruto e clique em Calcular.'); }, 0));
  $('#f-salario').addEventListener('input', () => calcSalario(false));
  aoAbrir.salario = () => { if (!$('#r-salario').innerHTML.trim()) calcSalario(false); };
  const vazio = (t) => `<div class="empty"><i class="bi bi-calculator"></i>${esc(t)}</div>`;

  /* ================= Calculadora: MEI ================= */
  function calcMEI(avisar) {
    const at = $('input[name=mei-at]:checked').value, cam = $('#mei-cam').checked, fat = val('mei-fat');
    const r = Tax.mei({ atividade: at, caminhoneiro: cam, faturamentoAnual: fat });
    const nomes = { comercio: 'Comércio/indústria', servicos: 'Serviços', misto: 'Comércio e serviços' };
    $('#r-mei').innerHTML = `
      <div class="result-kicker">DAS mensal em 2026</div>
      <div class="result-big">${brl(r.mensal)}</div>
      <div class="result-note">${brl(r.anual)} por ano · vencimento todo dia 20</div>
      ${linhas([
        ['INSS', brl(r.inss), (cam ? '12%' : '5%') + ' do salário mínimo de ' + brl(Tax.SALARIO_MINIMO)],
        ['ICMS', brl(r.icms), 'Devido por comércio e indústria'],
        ['ISS', brl(r.iss), 'Devido por prestação de serviços']
      ], ['Total do DAS', brl(r.mensal)])}
      <div class="mt-4"><div class="d-flex justify-content-between small mb-1"><span>Uso do limite anual (${brl(r.limite)})</span><strong>${pct(Math.min(r.usoLimite, 9.99), 0)}</strong></div>
        <div class="progress" style="height:10px" role="progressbar" aria-valuenow="${Math.round(r.usoLimite * 100)}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${r.usoLimite > 1 ? 'bg-danger' : r.usoLimite > .8 ? 'bg-warning' : ''}" style="width:${Math.min(100, r.usoLimite * 100)}%"></div></div></div>
      ${r.alerta ? `<div class="alert alert-danger mt-3 mb-0 small"><i class="bi bi-exclamation-triangle me-1"></i>${esc(r.alerta)}</div>` : r.usoLimite > .8 ? '<div class="alert alert-warning mt-3 mb-0 small">Você está perto do limite do MEI. Planeje a migração para ME no Simples Nacional.</div>' : ''}
      ${acoes('mei')}`;
    ultimo.mei = { tipo: 'MEI', desc: 'MEI de ' + nomes[at].toLowerCase() + (cam ? ' (caminhoneiro)' : ''), base: fat, tributos: r.anual, det: [['DAS mensal', r.mensal], ['DAS anual', r.anual], ['Faturamento anual', fat]] };
    if (avisar) toast('success', 'Cálculo concluído');
  }
  $('#f-mei').addEventListener('submit', (e) => { e.preventDefault(); calcMEI(true); });
  $('#f-mei').addEventListener('input', () => calcMEI(false));
  $('#f-mei').addEventListener('change', () => calcMEI(false));
  aoAbrir.mei = () => { if (!$('#r-mei').innerHTML.trim()) calcMEI(false); };

  /* ================= Calculadora: Simples ================= */
  function calcSimples(avisar) {
    const rbt = val('sn-rbt'), mes = val('sn-mes'), folha = val('sn-folha');
    if (!exigir('sn-mes', mes > 0, 'Informe a receita do mês', avisar)) return;
    const r = Tax.simples({ anexo: $('#sn-anexo').value, rbt12: rbt, receitaMes: mes, folha12: folha, fatorR: $('#sn-fr').checked });
    if (r.erro) { $('#r-simples').innerHTML = `<div class="alert alert-danger mb-0"><i class="bi bi-x-octagon me-1"></i>${esc(r.erro)}</div>`; if (avisar) toast('danger', 'Fora do Simples Nacional', r.erro); ultimo.simples = null; return; }
    $('#r-simples').innerHTML = `
      <div class="result-kicker">DAS estimado do mês</div>
      <div class="result-big">${brl(r.das)}</div>
      <div class="result-note">Alíquota efetiva <strong>${pct(r.efetiva)}</strong> · ${esc(r.anexoNome)}, ${r.faixa}ª faixa</div>
      ${barra([{ l: 'Receita líquida de DAS', v: mes - r.das, c: COR.liq }, { l: 'DAS', v: r.das, c: COR.ir }, { l: 'CPP fora do DAS', v: r.cppFora, c: COR.inss }])}
      ${linhas([
        ['Receita do mês', brl(mes)],
        ['Alíquota nominal da faixa', pct(r.nominal, 1)],
        ['Parcela a deduzir', brl(r.deduzir)],
        ['Alíquota efetiva', pct(r.efetiva), rbt > 0 ? `(${brl(rbt)} × ${pct(r.nominal, 1)} − ${brl(r.deduzir)}) ÷ ${brl(rbt)}` : 'Início de atividade: RBT12 proporcionalizado'],
        ...(r.fatorR !== null ? [['Fator R', pct(r.fatorR, 1), r.fatorR >= .28 ? 'Igual ou acima de 28% → Anexo III' : 'Abaixo de 28% → Anexo V']] : []),
        ...(r.cppFora ? [['CPP (INSS patronal 20%) fora do DAS', brl(r.cppFora), 'Obrigatória no Anexo IV']] : [])
      ], ['Total de tributos', brl(r.total)])}
      ${rbt > 3600000 ? '<div class="alert alert-warning small mt-3 mb-0">Acima do sublimite de R$ 3,6 milhões, ICMS e ISS passam a ser recolhidos fora do DAS.</div>' : ''}
      ${acoes('simples')}`;
    ultimo.simples = { tipo: 'Simples', desc: `Anexo ${r.anexo}, RBT12 ${brl(rbt)}`, base: mes, tributos: r.total, det: [['Alíquota efetiva', pct(r.efetiva)], ['DAS', r.das], ['CPP fora do DAS', r.cppFora]] };
    if (avisar) toast('success', 'Cálculo concluído');
  }
  $('#f-simples').addEventListener('submit', (e) => { e.preventDefault(); calcSimples(true); });
  $('#f-simples').addEventListener('input', () => calcSimples(false));
  $('#f-simples').addEventListener('change', () => calcSimples(false));
  $('#sn-fr').addEventListener('change', (e) => { $('#sn-anexo').disabled = e.target.checked; });
  $('#sn-empresa').addEventListener('change', (e) => {
    const emp = empresas().find((x) => x.id === e.target.value); if (!emp) return;
    $('#sn-anexo').value = emp.anexo; $('#sn-rbt').value = fmtMoney(emp.rbt); calcSimples(false);
    toast('info', 'Dados carregados', emp.razao);
  });
  aoAbrir.simples = () => {
    const sel = $('#sn-empresa'), atual = sel.value;
    sel.innerHTML = '<option value="">— preencher manualmente —</option>' + empresas().map((x) => `<option value="${esc(x.id)}">${esc(x.razao)}</option>`).join('');
    sel.value = atual; calcSimples(false);
  };

  /* ================= Comparador ================= */
  function calcComp(avisar) {
    const at = $('input[name=cp-at]:checked').value, mes = val('cp-mes'), folha = val('cp-folha');
    if (!exigir('cp-mes', mes > 0, 'Informe o faturamento mensal', avisar)) return;
    const pres = Tax.presumido({ atividade: at, receitaMes: mes, folhaMes: folha, issIcms: (parseFloat($('#cp-iss').value) || 0) / 100 });
    const anexo = at === 'comercio' ? 'I' : 'III';
    const sn = Tax.simples({ anexo, rbt12: mes * 12, receitaMes: mes, folha12: folha * 12, fatorR: at === 'servicos' });
    if (sn.erro) { $('#r-comp').innerHTML = `<div class="alert alert-danger mb-0">${esc(sn.erro)}</div>`; return; }
    const melhor = sn.total <= pres.total ? 'Simples Nacional' : 'Lucro Presumido';
    const eco = Math.abs(pres.total - sn.total), max = Math.max(pres.total, sn.total) || 1;
    $('#r-comp').innerHTML = `
      <div class="result-kicker">Regime mais econômico</div>
      <div class="result-big">${esc(melhor)}</div>
      <div class="result-note">Economia estimada de <strong>${brl(eco)}</strong> por mês, ou ${brl(eco * 12)} por ano.</div>
      <div class="mt-4">
        <div class="hbar"><span>Simples (Anexo ${sn.anexo})</span><div class="track"><div class="fill ${melhor === 'Simples Nacional' ? 'best' : 'alt'}" style="width:${sn.total / max * 100}%"></div></div><b>${brl(sn.total)}</b></div>
        <div class="hbar"><span>Lucro Presumido</span><div class="track"><div class="fill ${melhor === 'Lucro Presumido' ? 'best' : 'alt'}" style="width:${pres.total / max * 100}%"></div></div><b>${brl(pres.total)}</b></div>
      </div>
      <div class="row g-3"><div class="col-sm-6">${linhas([['Alíquota efetiva', pct(sn.efetiva)], ['DAS', brl(sn.das)], ...(sn.fatorR !== null ? [['Fator R', pct(sn.fatorR, 1)]] : [])], ['Simples', brl(sn.total)])}</div>
      <div class="col-sm-6">${linhas(Object.entries(pres.itens).map(([k, v]) => [k, brl(v)]), ['Presumido', brl(pres.total)])}</div></div>
      <p class="small text-body-secondary mt-3 mb-0">Presumido: presunção de ${at === 'servicos' ? '32%' : '8% (IRPJ) e 12% (CSLL)'}, PIS 0,65%, COFINS 3% e INSS patronal médio de 27,8% sobre a folha. Considera RBT12 = faturamento mensal × 12.</p>
      ${acoes('comp')}`;
    ultimo.comp = { tipo: 'Comparador', desc: `${at === 'servicos' ? 'Serviços' : 'Comércio'} · melhor: ${melhor}`, base: mes, tributos: Math.min(sn.total, pres.total), det: [['Simples Nacional', sn.total], ['Lucro Presumido', pres.total], ['Economia mensal', eco]] };
    if (avisar) toast('success', 'Comparação concluída');
  }
  $('#f-comp').addEventListener('submit', (e) => { e.preventDefault(); calcComp(true); });
  $('#f-comp').addEventListener('input', () => calcComp(false));
  $('#f-comp').addEventListener('change', () => calcComp(false));
  aoAbrir.comparador = () => { if (!$('#r-comp').innerHTML.trim()) calcComp(false); };

  /* ================= Importação (API Ninjas) ================= */
  async function buscarCotacao(avisar) {
    const info = $('#imp-cot-info'), btn = $('#imp-atualizar');
    info.textContent = 'Consultando API Ninjas…'; btn.disabled = true;
    const c = await API.cotacaoDolar();
    btn.disabled = false;
    $('#imp-cot').value = c.valor.toFixed(4);
    if (c.offline) {
      info.innerHTML = `<span class="text-warning-emphasis"><i class="bi bi-wifi-off me-1"></i>${esc(c.motivo)}. Usando cotação de referência — ajuste se necessário.</span>`;
      if (avisar) toast('warning', 'Cotação de referência', c.motivo + '. Configure a chave em Configurações.');
    } else {
      info.innerHTML = `<i class="bi bi-check-circle me-1 text-success"></i>Cotação da API Ninjas em ${esc(c.quando.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}`;
      if (avisar) toast('success', 'Cotação atualizada', 'US$ 1 = ' + brl(c.valor));
    }
    calcImp(false);
  }
  function calcImp(avisar) {
    const prod = val('imp-prod'), frete = val('imp-frete'), cot = parseFloat($('#imp-cot').value);
    if (!exigir('imp-prod', prod > 0, 'Informe o valor do produto', avisar)) return;
    if (!(cot > 0)) { if (avisar) toast('warning', 'Informe a cotação do dólar'); return; }
    const r = Tax.importacao({ produtoUSD: prod, freteUSD: frete, cotacao: cot, remessaConforme: $('#imp-rc').checked, icms: parseFloat($('#imp-icms').value) });
    if (r.erro) { $('#r-imp').innerHTML = `<div class="alert alert-danger mb-0"><i class="bi bi-x-octagon me-1"></i>${esc(r.erro)}</div>`; if (avisar) toast('danger', 'Fora da tributação simplificada'); ultimo.imp = null; return; }
    $('#r-imp').innerHTML = `
      <div class="result-kicker">Custo final da compra</div>
      <div class="result-big">${brl(r.total)}</div>
      <div class="result-note">Tributos: <strong>${brl(r.tributos)}</strong> (${pct(r.cargaPct, 1)} sobre o valor da compra) · ${esc(r.regra)}</div>
      ${barra([{ l: 'Produto + frete', v: r.aduaneiroBRL, c: COR.liq }, { l: 'Imposto de Importação', v: r.iiBRL, c: COR.ir }, { l: 'ICMS', v: r.icmsBRL, c: COR.icms }])}
      ${linhas([
        ['Valor aduaneiro', brl(r.aduaneiroBRL), usd(r.aduaneiroUSD) + ' × ' + cot.toLocaleString('pt-BR', { minimumFractionDigits: 4 })],
        ['Imposto de Importação', brl(r.iiBRL), usd(r.iiUSD)],
        ['ICMS', brl(r.icmsBRL), 'Cálculo "por dentro": (valor + II) ÷ (1 − alíquota) × alíquota']
      ], ['Total a pagar', brl(r.total)])}
      ${acoes('imp')}`;
    ultimo.imp = { tipo: 'Importação', desc: `Compra de ${usd(r.aduaneiroUSD)}${$('#imp-rc').checked ? ' (Remessa Conforme)' : ''}`, base: r.aduaneiroBRL, tributos: r.tributos, det: [['Imposto de Importação', r.iiBRL], ['ICMS', r.icmsBRL], ['Total', r.total], ['Cotação', 'R$ ' + cot.toFixed(4)]] };
    if (avisar) toast('success', 'Cálculo concluído');
  }
  $('#f-imp').addEventListener('submit', (e) => { e.preventDefault(); calcImp(true); });
  $('#f-imp').addEventListener('input', () => calcImp(false));
  $('#f-imp').addEventListener('change', () => calcImp(false));
  $('#imp-atualizar').addEventListener('click', () => buscarCotacao(true));
  aoAbrir.importacao = () => { if (!$('#imp-cot').value) buscarCotacao(false); };

  /* ================= DataTables ================= */
  const DT_PT = {
    decimal: ',', thousands: '.', emptyTable: 'Nenhum registro encontrado', info: 'Mostrando _START_ a _END_ de _TOTAL_', infoEmpty: '0 registros',
    infoFiltered: '(filtrado de _MAX_)', lengthMenu: '_MENU_ por página', loadingRecords: 'Carregando…', search: 'Pesquisar:', zeroRecords: 'Nada encontrado para a pesquisa',
    paginate: { first: 'Primeira', last: 'Última', next: 'Próxima', previous: 'Anterior' }, aria: { orderable: 'Ordenar por esta coluna', orderableReverse: 'Inverter ordem' }
  };
  const valorOrdenavel = (fmt) => (d, type) => (type === 'display' || type === 'filter' ? fmt(d) : d);
  const btnAcoes = (id, extra) => `<div class="d-inline-flex gap-1">${extra}<button class="btn btn-sm btn-outline-danger btn-acao" data-del="${esc(id)}" aria-label="Excluir" title="Excluir"><i class="bi bi-trash3"></i></button></div>`;

  let dtHist = null, dtEmp = null;
  function tabelaHistorico() {
    const dados = historico().map((h) => [h.data, h.tipo, h.desc, h.base, h.tributos, h.id]);
    if (!dtHist) {
      dtHist = new DataTable('#tb-hist', {
        data: dados, language: DT_PT, order: [[0, 'desc']], pageLength: 10, lengthMenu: [5, 10, 25, 50], responsive: false, scrollX: true,
        columns: [
          { render: valorOrdenavel(dataHora) },
          { render: (d, t) => (t === 'display' ? `<span class="chip">${esc(d)}</span>` : d) },
          { className: 'wrap', render: (d, t) => (t === 'display' ? esc(d) : d) },
          { className: 'text-end', render: valorOrdenavel(brl) },
          { className: 'text-end fw-semibold', render: valorOrdenavel(brl) },
          { className: 'text-end', orderable: false, searchable: false, render: (id) => btnAcoes(id, `<button class="btn btn-sm btn-outline-primary btn-acao" data-ver="${esc(id)}" aria-label="Ver detalhes" title="Ver detalhes"><i class="bi bi-eye"></i></button>`) }
        ]
      });
    } else { dtHist.clear().rows.add(dados).draw(false); }
  }
  aoAbrir.historico = () => { tabelaHistorico(); setTimeout(() => dtHist.columns.adjust(), 0); };

  $('#tb-hist').addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]'), ver = e.target.closest('[data-ver]');
    if (del) {
      const it = historico().find((x) => x.id === del.dataset.del);
      confirmar('Excluir simulação?', `"${it.desc}" será removida do histórico. Esta ação não pode ser desfeita.`, 'Excluir', () => {
        store.set(chave('hist'), historico().filter((x) => x.id !== it.id)); tabelaHistorico();
        toast('danger', 'Simulação excluída', 'O registro foi removido do histórico.');
      });
    }
    if (ver) {
      const it = historico().find((x) => x.id === ver.dataset.ver);
      $('#md-titulo').textContent = it.tipo + ' · ' + dataHora(it.data);
      $('#md-corpo').innerHTML = `<p class="mb-2">${esc(it.desc)}</p>` + linhas((it.det || []).map(([k, v]) => [k, typeof v === 'number' ? brl(v) : v]), ['Tributos', brl(it.tributos)]);
      $('#md-copiar').onclick = async () => {
        const txt = `TribuCalc — ${it.tipo}\n${it.desc}\n` + (it.det || []).map(([k, v]) => `${k}: ${typeof v === 'number' ? brl(v) : v}`).join('\n') + `\nTributos: ${brl(it.tributos)}`;
        try { await navigator.clipboard.writeText(txt); toast('success', 'Resumo copiado'); } catch (err) { toast('warning', 'Não foi possível copiar', 'O navegador bloqueou a área de transferência.'); }
      };
      bootstrap.Modal.getOrCreateInstance('#modal-detalhe').show();
    }
  });
  $('#hist-limpar').addEventListener('click', () => {
    if (!historico().length) { toast('info', 'O histórico já está vazio'); return; }
    confirmar('Limpar todo o histórico?', `Todas as ${historico().length} simulações serão excluídas.`, 'Excluir tudo', () => {
      store.set(chave('hist'), []); tabelaHistorico(); toast('danger', 'Histórico apagado', 'Todas as simulações foram excluídas.');
    });
  });

  /* ================= Empresas (CRUD + BrasilAPI) ================= */
  function tabelaEmpresas() {
    const dados = empresas().map((x) => [x.cnpj, x.razao, [x.cidade, x.uf].filter(Boolean).join('/'), x.regime, x.anexo, x.rbt, x.id]);
    if (!dtEmp) {
      dtEmp = new DataTable('#tb-empresas', {
        data: dados, language: DT_PT, order: [[1, 'asc']], pageLength: 10, scrollX: true,
        columns: [
          { render: (d, t) => (t === 'display' ? esc(maskCNPJ(d)) : d) },
          { className: 'wrap', render: (d, t) => (t === 'display' ? `<strong>${esc(d)}</strong>` : d) },
          { render: (d, t) => (t === 'display' ? esc(d) : d) },
          { render: (d, t) => (t === 'display' ? `<span class="chip">${esc(d)}</span>` : d) },
          { render: (d, t) => (t === 'display' ? esc(d) : d) },
          { className: 'text-end', render: valorOrdenavel(brl) },
          { className: 'text-end', orderable: false, searchable: false, render: (id) => btnAcoes(id, `<button class="btn btn-sm btn-outline-primary btn-acao" data-edit="${esc(id)}" aria-label="Editar" title="Editar"><i class="bi bi-pencil"></i></button>`) }
        ]
      });
    } else { dtEmp.clear().rows.add(dados).draw(false); }
  }
  aoAbrir.empresas = () => { tabelaEmpresas(); setTimeout(() => dtEmp.columns.adjust(), 0); };

  const modalEmp = () => bootstrap.Modal.getOrCreateInstance('#modal-empresa');
  function abrirEmpresa(emp) {
    const f = $('#f-empresa'); f.reset(); f.classList.remove('was-validated'); $$('.is-invalid', f).forEach((x) => x.classList.remove('is-invalid'));
    $('#me-titulo').textContent = emp ? 'Editar empresa' : 'Nova empresa';
    $('#emp-id').value = emp ? emp.id : '';
    $('#emp-cnpj').value = emp ? maskCNPJ(emp.cnpj) : '';
    $('#emp-razao').value = emp ? emp.razao : ''; $('#emp-cidade').value = emp ? emp.cidade : ''; $('#emp-uf').value = emp ? emp.uf : '';
    $('#emp-cnae').value = emp ? emp.cnae : ''; $('#emp-regime').value = emp ? emp.regime : 'Simples Nacional'; $('#emp-anexo').value = emp ? emp.anexo : 'I';
    $('#emp-rbt').value = fmtMoney(emp ? emp.rbt : 0);
    modalEmp().show();
  }
  $('#emp-novo').addEventListener('click', () => abrirEmpresa(null));
  $('#modal-empresa').addEventListener('shown.bs.modal', () => $('#emp-cnpj').focus());
  $('#emp-cnpj').addEventListener('input', (e) => { e.target.value = maskCNPJ(e.target.value); e.target.setCustomValidity(''); e.target.classList.remove('is-invalid'); });
  $('#tb-empresas').addEventListener('click', (e) => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (ed) abrirEmpresa(empresas().find((x) => x.id === ed.dataset.edit));
    if (del) {
      const emp = empresas().find((x) => x.id === del.dataset.del);
      confirmar('Excluir empresa?', `${emp.razao} (${maskCNPJ(emp.cnpj)}) será removida. Esta ação não pode ser desfeita.`, 'Excluir', () => {
        store.set(chave('emp'), empresas().filter((x) => x.id !== emp.id)); tabelaEmpresas();
        toast('danger', 'Empresa excluída', emp.razao + ' foi removida do cadastro.');
      });
    }
  });
  $('#emp-buscar').addEventListener('click', async () => {
    const inp = $('#emp-cnpj'), btn = $('#emp-buscar'), sp = btn.querySelector('.spinner-border');
    if (!cnpjValido(inp.value)) { inp.setCustomValidity('x'); inp.classList.add('is-invalid'); toast('warning', 'CNPJ inválido', 'Confira os 14 dígitos.'); return; }
    btn.disabled = true; sp.classList.remove('d-none');
    try {
      const d = await API.consultarCNPJ(inp.value);
      $('#emp-razao').value = d.razao; $('#emp-cidade').value = d.municipio; $('#emp-uf').value = d.uf; $('#emp-cnae').value = d.cnae;
      $('#emp-regime').value = d.mei ? 'MEI' : d.simples ? 'Simples Nacional' : 'Lucro Presumido';
      toast('success', 'CNPJ encontrado', `${d.razao} · ${d.situacao || 'situação não informada'}`);
    } catch (err) {
      toast('danger', 'Não foi possível consultar o CNPJ', err.status === 404 ? 'CNPJ não encontrado na Receita Federal.' : 'BrasilAPI indisponível. Preencha os dados manualmente.');
    } finally { btn.disabled = false; sp.classList.add('d-none'); }
  });
  $('#f-empresa').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, cnpj = $('#emp-cnpj');
    cnpj.setCustomValidity(cnpjValido(cnpj.value) ? '' : 'inválido');
    const id = $('#emp-id').value, dig = cnpj.value.replace(/\D/g, '');
    const dup = empresas().some((x) => x.cnpj === dig && x.id !== id);
    if (dup) cnpj.setCustomValidity('duplicado');
    f.classList.add('was-validated');
    if (!f.checkValidity()) { toast('warning', dup ? 'Este CNPJ já está cadastrado' : 'Revise os campos destacados'); return; }
    const reg = { id: id || uid(), cnpj: dig, razao: $('#emp-razao').value.trim(), cidade: $('#emp-cidade').value.trim(), uf: $('#emp-uf').value.trim().toUpperCase(), cnae: $('#emp-cnae').value.trim(), regime: $('#emp-regime').value, anexo: $('#emp-anexo').value, rbt: val('emp-rbt') };
    const lista = empresas(); const i = lista.findIndex((x) => x.id === reg.id);
    if (i >= 0) lista[i] = reg; else lista.push(reg);
    store.set(chave('emp'), lista); modalEmp().hide(); tabelaEmpresas();
    toast('success', i >= 0 ? 'Empresa atualizada com sucesso!' : 'Empresa cadastrada com sucesso!', reg.razao);
  });

  /* ================= Painel ================= */
  aoAbrir.painel = async () => {
    const h = historico();
    $('#st-hist').textContent = h.length;
    $('#st-hist-sub').textContent = h.length ? 'última em ' + dataHora(h.reduce((a, b) => (a.data > b.data ? a : b)).data) : 'nenhuma ainda';
    $('#st-emp').textContent = empresas().length;
    const soma = {}; h.forEach((x) => (soma[x.tipo] = (soma[x.tipo] || 0) + x.tributos));
    const ent = Object.entries(soma).sort((a, b) => b[1] - a[1]), max = ent.length ? ent[0][1] : 1;
    $('#painel-barras').innerHTML = ent.length
      ? ent.map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><div class="track"><div class="fill" style="width:${(v / max * 100).toFixed(1)}%"></div></div><b>${brl(v)}</b></div>`).join('') + '<p class="small text-body-secondary mb-0">Soma dos tributos das simulações salvas.</p>'
      : `<div class="empty"><i class="bi bi-bar-chart"></i>Salve uma simulação para ver o resumo aqui.<div class="mt-3"><a class="btn btn-primary btn-sm" href="#salario">Fazer a primeira</a></div></div>`;
    API.cotacaoDolar().then((c) => { $('#st-usd').textContent = brl(c.valor); $('#st-usd-sub').textContent = c.offline ? c.motivo.toLowerCase() + ' · referência' : 'atualizado agora'; });
    API.taxas().then((t) => {
      const s = t.lista.find((x) => /selic/i.test(x.nome)), i = t.lista.find((x) => /ipca/i.test(x.nome));
      $('#st-selic').textContent = s && s.valor != null ? s.valor.toLocaleString('pt-BR') + '% a.a.' : '—';
      $('#st-selic-sub').textContent = t.offline ? 'BrasilAPI indisponível' : 'IPCA 12 meses: ' + (i && i.valor != null ? i.valor.toLocaleString('pt-BR') + '%' : '—');
    });
  };

  /* ================= Configurações ================= */
  aoAbrir.configuracoes = () => {
    $('#pf-nome').value = usuario.nome; $('#pf-email').value = usuario.email; $('#pf-perfil').value = usuario.perfil || 'Trabalhador CLT';
    try { $('#cfg-key').value = localStorage.getItem('tc_ninjas_key') || ''; } catch (e) {}
    aplicarTema(temaAtual(), false);
  };
  $('#f-perfil').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; f.classList.add('was-validated'); if (!f.checkValidity()) return;
    const lista = usuarios(), u = lista.find((x) => x.email === usuario.email);
    u.nome = $('#pf-nome').value.trim(); u.perfil = $('#pf-perfil').value; store.set('tc_usuarios', lista);
    usuario.nome = u.nome; usuario.perfil = u.perfil; sess.set(usuario, !!(function () { try { return localStorage.getItem('tc_sessao'); } catch (x) { return null; } })());
    atualizarCabecalho(); f.classList.remove('was-validated'); toast('success', 'Perfil salvo com sucesso!');
  });
  $('#f-api').addEventListener('submit', async (e) => {
    e.preventDefault(); const k = $('#cfg-key').value.trim();
    if (!k) { toast('warning', 'Cole a chave antes de salvar'); return; }
    try { localStorage.setItem('tc_ninjas_key', k); } catch (x) {}
    const c = await API.cotacaoDolar();
    if (c.offline) toast('danger', 'Chave salva, mas o teste falhou', c.motivo + '.');
    else { toast('success', 'Chave salva e testada!', 'US$ 1 = ' + brl(c.valor)); $('#imp-cot').value = ''; }
  });
  $('#cfg-key-del').addEventListener('click', () => {
    confirmar('Remover a chave?', 'A cotação do dólar passará a usar o valor de referência.', 'Remover', () => {
      try { localStorage.removeItem('tc_ninjas_key'); } catch (x) {} $('#cfg-key').value = ''; $('#imp-cot').value = '';
      toast('danger', 'Chave removida');
    });
  });

  /* ================= Início ================= */
  aplicarTema(temaAtual(), false);
  const s = sess.get();
  if (s && usuarios().some((u) => u.email === s.email)) usuario = s;
  rota();
})();
