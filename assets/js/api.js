/* TribuCalc — integrações com APIs externas
 *  - API Ninjas  (Currency Conversion API) → cotação USD/BRL para o cálculo de importação
 *  - BrasilAPI   (CNPJ e Taxas)            → dados cadastrais da empresa e Selic/CDI/IPCA
 * Se a rede ou a chave falhar, as funções devolvem valores de referência marcados como offline,
 * para que a interface continue utilizável e informe o usuário.
 */
(function (root) {
  'use strict';

  const CONFIG = {
    // Cole aqui a chave gratuita obtida em https://api-ninjas.com/register
    // (também pode ser informada pelo usuário na tela Configurações).
    API_NINJAS_KEY: '',
    COTACAO_REFERENCIA: 5.35,
    TAXAS_REFERENCIA: [
      { nome: 'Selic', valor: null },
      { nome: 'CDI', valor: null },
      { nome: 'IPCA', valor: null }
    ]
  };

  function chaveNinjas() {
    try { return localStorage.getItem('tc_ninjas_key') || CONFIG.API_NINJAS_KEY; } catch (e) { return CONFIG.API_NINJAS_KEY; }
  }

  async function getJSON(url, opts = {}, timeout = 8000) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { ...opts, signal: ctrl.signal });
      if (!res.ok) {
        const err = new Error('HTTP ' + res.status);
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } finally { clearTimeout(t); }
  }

  /** API Ninjas — GET /v1/convertcurrency?have=USD&want=BRL&amount=1 */
  async function cotacaoDolar() {
    const key = chaveNinjas();
    if (!key) return { valor: CONFIG.COTACAO_REFERENCIA, offline: true, motivo: 'Chave da API Ninjas não configurada' };
    try {
      const d = await getJSON('https://api.api-ninjas.com/v1/convertcurrency?have=USD&want=BRL&amount=1', { headers: { 'X-Api-Key': key } });
      if (typeof d.new_amount !== 'number') throw new Error('Resposta inesperada');
      return { valor: d.new_amount, offline: false, quando: d.timestamp ? new Date(d.timestamp * 1000) : new Date() };
    } catch (e) {
      return { valor: CONFIG.COTACAO_REFERENCIA, offline: true, motivo: e.status === 401 || e.status === 400 ? 'Chave da API Ninjas inválida' : 'API Ninjas indisponível' };
    }
  }

  /** BrasilAPI — GET /api/cnpj/v1/{cnpj} */
  async function consultarCNPJ(cnpj) {
    const n = String(cnpj).replace(/\D/g, '');
    const d = await getJSON('https://brasilapi.com.br/api/cnpj/v1/' + n, {}, 12000);
    return {
      cnpj: n,
      razao: d.razao_social || '',
      fantasia: d.nome_fantasia || '',
      cnae: d.cnae_fiscal_descricao || '',
      municipio: d.municipio || '',
      uf: d.uf || '',
      situacao: d.descricao_situacao_cadastral || '',
      simples: d.opcao_pelo_simples === true,
      mei: d.opcao_pelo_mei === true
    };
  }

  /** BrasilAPI — GET /api/taxas/v1 (Selic, CDI, IPCA) */
  async function taxas() {
    try {
      const d = await getJSON('https://brasilapi.com.br/api/taxas/v1');
      if (!Array.isArray(d) || !d.length) throw new Error('vazio');
      return { lista: d, offline: false };
    } catch (e) {
      return { lista: CONFIG.TAXAS_REFERENCIA, offline: true };
    }
  }

  root.API = { CONFIG, cotacaoDolar, consultarCNPJ, taxas, chaveNinjas };
})(window);
