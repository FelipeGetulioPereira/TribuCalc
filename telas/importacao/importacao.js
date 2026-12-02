/* Tela: Compras internacionais (cotação pela API Ninjas) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, usd, pct, val, toast, ultimo, linhas, barra, COR, acoes, exigir } = TC;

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
  buscarCotacao(false);
})();
