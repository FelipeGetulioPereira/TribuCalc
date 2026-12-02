/* Tela: Criar conta */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, usuarios, hash, toast, flash, store, irPara } = TC;

  function forcaSenha(s) {
    let p = 0; if (s.length >= 8) p++; if (/[a-z]/i.test(s) && /\d/.test(s)) p++; if (/[^a-z0-9]/i.test(s)) p++; if (s.length >= 12) p++;
    return p;
  }
  $('#cad-senha').addEventListener('input', (e) => {
    const p = forcaSenha(e.target.value), cores = ['bg-danger', 'bg-danger', 'bg-warning', 'bg-info', 'bg-success'], txt = ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte'];
    const b = $('#forca-barra'); b.className = 'progress-bar ' + cores[p]; b.style.width = (p / 4 * 100) + '%';
    $('#forca-texto').textContent = e.target.value ? 'Força da senha: ' + txt[p] : 'Use 8+ caracteres, com letras, números e símbolo.';
  });

  $('#form-cadastro').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, s1 = $('#cad-senha'), s2 = $('#cad-senha2'), em = $('#cad-email');
    s1.setCustomValidity(/[a-z]/i.test(s1.value) && /\d/.test(s1.value) ? '' : 'fraca');
    s2.setCustomValidity(s1.value === s2.value ? '' : 'diferente');
    const lista = usuarios();
    const existe = lista.some((u) => u.email.toLowerCase() === em.value.trim().toLowerCase());
    em.setCustomValidity(existe ? 'existe' : '');
    $('#cad-email-fb').textContent = existe ? 'Este e-mail já está cadastrado.' : 'Informe um e-mail válido.';
    f.classList.add('was-validated');
    if (!f.checkValidity()) { toast('warning', 'Revise os campos destacados'); return; }
    lista.push({ nome: $('#cad-nome').value.trim(), email: em.value.trim(), senha: hash(s1.value), perfil: $('#cad-perfil').value });
    store.set('tc_usuarios', lista);
    flash('success', 'Conta criada com sucesso!', 'Agora é só entrar com seu e-mail e senha.');
    try { sessionStorage.setItem('tc_login_email', em.value.trim()); } catch (x) {}
    irPara('login');
  });
})();
