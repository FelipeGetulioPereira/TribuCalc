/* Tela: Salário líquido (INSS + IRRF 2026) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, brl, pct, val, toast, ultimo, linhas, barra, COR, acoes, vazio, exigir } = TC;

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
  calcSalario(false);
})();
