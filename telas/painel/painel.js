/* Tela: Painel (indicadores, resumo das simulações, acesso rápido) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, dataHora, historico, empresas, url } = TC;

  const h = historico();
  $('#st-hist').textContent = h.length;
  $('#st-hist-sub').textContent = h.length ? 'última em ' + dataHora(h.reduce((a, b) => (a.data > b.data ? a : b)).data) : 'nenhuma ainda';
  $('#st-emp').textContent = empresas().length;

  const soma = {}; h.forEach((x) => (soma[x.tipo] = (soma[x.tipo] || 0) + x.tributos));
  const ent = Object.entries(soma).sort((a, b) => b[1] - a[1]), max = ent.length ? ent[0][1] : 1;
  $('#painel-barras').innerHTML = ent.length
    ? ent.map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><div class="track"><div class="fill" style="width:${(v / max * 100).toFixed(1)}%"></div></div><b>${brl(v)}</b></div>`).join('') + '<p class="small text-body-secondary mb-0">Soma dos tributos das simulações salvas.</p>'
    : `<div class="empty"><i class="bi bi-bar-chart"></i>Salve uma simulação para ver o resumo aqui.<div class="mt-3"><a class="btn btn-primary btn-sm" href="${url('salario')}">Fazer a primeira</a></div></div>`;

  API.cotacaoDolar().then((c) => { $('#st-usd').textContent = brl(c.valor); $('#st-usd-sub').textContent = c.offline ? c.motivo.toLowerCase() + ' · referência' : 'atualizado agora'; });
  API.taxas().then((t) => {
    const s = t.lista.find((x) => /selic/i.test(x.nome)), i = t.lista.find((x) => /ipca/i.test(x.nome));
    $('#st-selic').textContent = s && s.valor != null ? s.valor.toLocaleString('pt-BR') + '% a.a.' : '—';
    $('#st-selic-sub').textContent = t.offline ? 'BrasilAPI indisponível' : 'IPCA 12 meses: ' + (i && i.valor != null ? i.valor.toLocaleString('pt-BR') + '%' : '—');
  });
})();
