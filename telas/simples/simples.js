/* Tela: Simples Nacional (Anexos I–V, Fator R) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, pct, val, fmtMoney, toast, empresas, ultimo, linhas, barra, COR, acoes, exigir } = TC;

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

  /* Empresas cadastradas no seletor */
  $('#sn-empresa').innerHTML = '<option value="">— preencher manualmente —</option>' + empresas().map((x) => `<option value="${esc(x.id)}">${esc(x.razao)}</option>`).join('');
  calcSimples(false);
})();
