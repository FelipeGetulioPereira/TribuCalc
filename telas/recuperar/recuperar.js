/* Tela: Recuperar senha (simulação: nenhum e-mail é enviado) */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, toast } = TC;

  $('#form-recuperar').addEventListener('submit', (e) => {
    e.preventDefault(); const f = e.target; f.classList.add('was-validated');
    if (!f.checkValidity()) return;
    $('#rec-ok').classList.remove('d-none'); toast('success', 'Solicitação enviada');
  });
})();
