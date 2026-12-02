/* Tela: Simples × Lucro Presumido */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, pct, val, toast, ultimo, linhas, acoes, exigir } = TC;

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
  calcComp(false);
})();
