/* Tela: Histórico de simulações — DataTables */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, esc, brl, dataHora, store, chave, historico, toast, confirmar, linhas, DT_PT, valorOrdenavel, btnAcoes } = TC;

  let dtHist = null;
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

  tabelaHistorico();
  setTimeout(() => dtHist.columns.adjust(), 0);
})();
