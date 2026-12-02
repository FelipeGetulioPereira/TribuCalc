/* Tela: DAS do MEI */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, pct, val, toast, ultimo, linhas, acoes } = TC;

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
        <div class="progress limite" role="progressbar" aria-valuenow="${Math.round(r.usoLimite * 100)}" aria-valuemin="0" aria-valuemax="100"><div class="progress-bar ${r.usoLimite > 1 ? 'bg-danger' : r.usoLimite > .8 ? 'bg-warning' : ''}" style="width:${Math.min(100, r.usoLimite * 100)}%"></div></div></div>
      ${r.alerta ? `<div class="alert alert-danger mt-3 mb-0 small"><i class="bi bi-exclamation-triangle me-1"></i>${esc(r.alerta)}</div>` : r.usoLimite > .8 ? '<div class="alert alert-warning mt-3 mb-0 small">Você está perto do limite do MEI. Planeje a migração para ME no Simples Nacional.</div>' : ''}
      ${acoes('mei')}`;
    ultimo.mei = { tipo: 'MEI', desc: 'MEI de ' + nomes[at].toLowerCase() + (cam ? ' (caminhoneiro)' : ''), base: fat, tributos: r.anual, det: [['DAS mensal', r.mensal], ['DAS anual', r.anual], ['Faturamento anual', fat]] };
    if (avisar) toast('success', 'Cálculo concluído');
  }

  $('#f-mei').addEventListener('submit', (e) => { e.preventDefault(); calcMEI(true); });
  $('#f-mei').addEventListener('input', () => calcMEI(false));
  $('#f-mei').addEventListener('change', () => calcMEI(false));
  calcMEI(false);
})();
