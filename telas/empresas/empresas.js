/* Tela: Empresas — CRUD com DataTables + consulta de CNPJ na BrasilAPI */
(function () {
  'use strict';
  if (!TC.ativo) return;
  const { $, $$, esc, brl, val, fmtMoney, uid, maskCNPJ, cnpjValido, store, chave, empresas, toast, confirmar, DT_PT, valorOrdenavel, btnAcoes } = TC;

  let dtEmp = null;
  function tabelaEmpresas() {
    const dados = empresas().map((x) => [x.cnpj, x.razao, [x.cidade, x.uf].filter(Boolean).join('/'), x.regime, x.anexo, x.rbt, x.id]);
    if (!dtEmp) {
      dtEmp = new DataTable('#tb-empresas', {
        data: dados, language: DT_PT, order: [[1, 'asc']], pageLength: 10, scrollX: true,
        columns: [
          { render: (d, t) => (t === 'display' ? esc(maskCNPJ(d)) : d) },
          { className: 'wrap', render: (d, t) => (t === 'display' ? `<strong>${esc(d)}</strong>` : d) },
          { render: (d, t) => (t === 'display' ? esc(d) : d) },
          { render: (d, t) => (t === 'display' ? `<span class="chip">${esc(d)}</span>` : d) },
          { render: (d, t) => (t === 'display' ? esc(d) : d) },
          { className: 'text-end', render: valorOrdenavel(brl) },
          { className: 'text-end', orderable: false, searchable: false, render: (id) => btnAcoes(id, `<button class="btn btn-sm btn-outline-primary btn-acao" data-edit="${esc(id)}" aria-label="Editar" title="Editar"><i class="bi bi-pencil"></i></button>`) }
        ]
      });
    } else { dtEmp.clear().rows.add(dados).draw(false); }
  }

  const modalEmp = () => bootstrap.Modal.getOrCreateInstance('#modal-empresa');
  function abrirEmpresa(emp) {
    const f = $('#f-empresa'); f.reset(); f.classList.remove('was-validated'); $$('.is-invalid', f).forEach((x) => x.classList.remove('is-invalid'));
    $('#me-titulo').textContent = emp ? 'Editar empresa' : 'Nova empresa';
    $('#emp-id').value = emp ? emp.id : '';
    $('#emp-cnpj').value = emp ? maskCNPJ(emp.cnpj) : '';
    $('#emp-razao').value = emp ? emp.razao : ''; $('#emp-cidade').value = emp ? emp.cidade : ''; $('#emp-uf').value = emp ? emp.uf : '';
    $('#emp-cnae').value = emp ? emp.cnae : ''; $('#emp-regime').value = emp ? emp.regime : 'Simples Nacional'; $('#emp-anexo').value = emp ? emp.anexo : 'I';
    $('#emp-rbt').value = fmtMoney(emp ? emp.rbt : 0);
    modalEmp().show();
  }

  $('#emp-novo').addEventListener('click', () => abrirEmpresa(null));
  $('#modal-empresa').addEventListener('shown.bs.modal', () => $('#emp-cnpj').focus());
  $('#emp-cnpj').addEventListener('input', (e) => { e.target.value = maskCNPJ(e.target.value); e.target.setCustomValidity(''); e.target.classList.remove('is-invalid'); });

  $('#tb-empresas').addEventListener('click', (e) => {
    const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
    if (ed) abrirEmpresa(empresas().find((x) => x.id === ed.dataset.edit));
    if (del) {
      const emp = empresas().find((x) => x.id === del.dataset.del);
      confirmar('Excluir empresa?', `${emp.razao} (${maskCNPJ(emp.cnpj)}) será removida. Esta ação não pode ser desfeita.`, 'Excluir', () => {
        store.set(chave('emp'), empresas().filter((x) => x.id !== emp.id)); tabelaEmpresas();
        toast('danger', 'Empresa excluída', emp.razao + ' foi removida do cadastro.');
      });
    }
  });

  $('#emp-buscar').addEventListener('click', async () => {
    const inp = $('#emp-cnpj'), btn = $('#emp-buscar'), sp = btn.querySelector('.spinner-border');
    if (!cnpjValido(inp.value)) { inp.setCustomValidity('x'); inp.classList.add('is-invalid'); toast('warning', 'CNPJ inválido', 'Confira os 14 dígitos.'); return; }
    btn.disabled = true; sp.classList.remove('d-none');
    try {
      const d = await API.consultarCNPJ(inp.value);
      $('#emp-razao').value = d.razao; $('#emp-cidade').value = d.municipio; $('#emp-uf').value = d.uf; $('#emp-cnae').value = d.cnae;
      $('#emp-regime').value = d.mei ? 'MEI' : d.simples ? 'Simples Nacional' : 'Lucro Presumido';
      toast('success', 'CNPJ encontrado', `${d.razao} · ${d.situacao || 'situação não informada'}`);
    } catch (err) {
      toast('danger', 'Não foi possível consultar o CNPJ', err.status === 404 ? 'CNPJ não encontrado na Receita Federal.' : 'BrasilAPI indisponível. Preencha os dados manualmente.');
    } finally { btn.disabled = false; sp.classList.add('d-none'); }
  });

  $('#f-empresa').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, cnpj = $('#emp-cnpj');
    cnpj.setCustomValidity(cnpjValido(cnpj.value) ? '' : 'inválido');
    const id = $('#emp-id').value, dig = cnpj.value.replace(/\D/g, '');
    const dup = empresas().some((x) => x.cnpj === dig && x.id !== id);
    if (dup) cnpj.setCustomValidity('duplicado');
    f.classList.add('was-validated');
    if (!f.checkValidity()) { toast('warning', dup ? 'Este CNPJ já está cadastrado' : 'Revise os campos destacados'); return; }
    const reg = { id: id || uid(), cnpj: dig, razao: $('#emp-razao').value.trim(), cidade: $('#emp-cidade').value.trim(), uf: $('#emp-uf').value.trim().toUpperCase(), cnae: $('#emp-cnae').value.trim(), regime: $('#emp-regime').value, anexo: $('#emp-anexo').value, rbt: val('emp-rbt') };
    const lista = empresas(); const i = lista.findIndex((x) => x.id === reg.id);
    if (i >= 0) lista[i] = reg; else lista.push(reg);
    store.set(chave('emp'), lista); modalEmp().hide(); tabelaEmpresas();
    toast('success', i >= 0 ? 'Empresa atualizada com sucesso!' : 'Empresa cadastrada com sucesso!', reg.razao);
  });

  tabelaEmpresas();
  setTimeout(() => dtEmp.columns.adjust(), 0);
})();
