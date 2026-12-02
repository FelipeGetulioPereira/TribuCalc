/* Tela: Login */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, usuarios, hash, toast, flash, entrar, store, url } = TC;

  /* E-mail recém-cadastrado vem preenchido */
  try { const em = sessionStorage.getItem('tc_login_email'); if (em) { $('#login-email').value = em; sessionStorage.removeItem('tc_login_email'); } } catch (e) {}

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
      flash('success', 'Bem-vindo, ' + u.nome.split(' ')[0] + '!');
      const destino = store.get('tc_destino', '') || 'painel'; store.del('tc_destino');
      location.href = url(destino);
    }, 700);
  });
  $('#login-senha').addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
})();
