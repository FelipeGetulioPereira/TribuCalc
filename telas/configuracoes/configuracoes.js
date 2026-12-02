/* Tela: Configurações (perfil, tema, chave da API Ninjas) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, $$, brl, usuarios, store, sess, toast, confirmar, aplicarTema, temaAtual, atualizarCabecalho } = TC;
  const usuario = TC.usuario;

  $('#pf-nome').value = usuario.nome; $('#pf-email').value = usuario.email; $('#pf-perfil').value = usuario.perfil || 'Trabalhador CLT';
  try { $('#cfg-key').value = localStorage.getItem('tc_ninjas_key') || ''; } catch (e) {}
  aplicarTema(temaAtual(), false);

  $$('input[name=cfg-tema]').forEach((r) => r.addEventListener('change', () => aplicarTema(r.value)));

  $('#f-perfil').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; f.classList.add('was-validated'); if (!f.checkValidity()) return;
    const lista = usuarios(), u = lista.find((x) => x.email === usuario.email);
    u.nome = $('#pf-nome').value.trim(); u.perfil = $('#pf-perfil').value; store.set('tc_usuarios', lista);
    usuario.nome = u.nome; usuario.perfil = u.perfil; sess.set(usuario, sess.lembrada());
    atualizarCabecalho(); f.classList.remove('was-validated'); toast('success', 'Perfil salvo com sucesso!');
  });

  $('#f-api').addEventListener('submit', async (e) => {
    e.preventDefault(); const k = $('#cfg-key').value.trim();
    if (!k) { toast('warning', 'Cole a chave antes de salvar'); return; }
    try { localStorage.setItem('tc_ninjas_key', k); } catch (x) {}
    const c = await API.cotacaoDolar();
    if (c.offline) toast('danger', 'Chave salva, mas o teste falhou', c.motivo + '.');
    else toast('success', 'Chave salva e testada!', 'US$ 1 = ' + brl(c.valor));
  });

  $('#cfg-key-del').addEventListener('click', () => {
    confirmar('Remover a chave?', 'A cotação do dólar passará a usar o valor de referência.', 'Remover', () => {
      try { localStorage.removeItem('tc_ninjas_key'); } catch (x) {} $('#cfg-key').value = '';
      toast('danger', 'Chave removida');
    });
  });
})();
