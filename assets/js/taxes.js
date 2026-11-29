/* TribuCalc — motor de cálculo tributário (valores vigentes em 2026)
 * Fontes: Portaria Interministerial MPS/MF nº 13/2026 (INSS), Lei nº 15.270/2025 (IRRF),
 * LC nº 123/2006 com redação da LC nº 155/2016 (Simples Nacional), Decreto nº 12.797/2025
 * (salário mínimo), Portaria MF nº 1.342/2026 e Lei nº 15.502/2026 (Remessa Conforme).
 * Valores são estimativas para fins educacionais e não substituem um contador.
 */
(function (root) {
  'use strict';

  const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

  const SALARIO_MINIMO = 1621.0;

  /* ---------- INSS empregado (progressivo) ---------- */
  const INSS_FAIXAS = [
    { ate: 1621.0, aliq: 0.075 },
    { ate: 2902.84, aliq: 0.09 },
    { ate: 4354.27, aliq: 0.12 },
    { ate: 8475.55, aliq: 0.14 }
  ];
  const INSS_TETO = 8475.55;

  function inss(bruto) {
    let desconto = 0, anterior = 0;
    const base = Math.min(Math.max(bruto, 0), INSS_TETO);
    const detalhe = [];
    for (const f of INSS_FAIXAS) {
      if (base <= anterior) break;
      const parcela = Math.min(base, f.ate) - anterior;
      const valor = parcela * f.aliq;
      detalhe.push({ de: anterior, ate: f.ate, aliq: f.aliq, valor: r2(valor) });
      desconto += valor;
      anterior = f.ate;
    }
    return { valor: r2(desconto), detalhe, aliqEfetiva: bruto > 0 ? desconto / bruto : 0 };
  }

  /* ---------- IRRF mensal 2026 ---------- */
  const IRRF_FAIXAS = [
    { ate: 2428.8, aliq: 0, ded: 0 },
    { ate: 2826.65, aliq: 0.075, ded: 182.16 },
    { ate: 3751.05, aliq: 0.15, ded: 394.16 },
    { ate: 4664.68, aliq: 0.225, ded: 675.49 },
    { ate: Infinity, aliq: 0.275, ded: 908.73 }
  ];
  const DEDUCAO_DEPENDENTE = 189.59;
  const DESCONTO_SIMPLIFICADO = 607.2;

  function irTabela(base) {
    const f = IRRF_FAIXAS.find((x) => base <= x.ate);
    return { valor: Math.max(0, base * f.aliq - f.ded), aliq: f.aliq };
  }

  /* Redução da Lei 15.270/2025 — calculada sobre os rendimentos tributáveis do mês */
  function reducaoIR(rendimentos, impostoTabela) {
    let red = 0;
    if (rendimentos <= 5000) red = Math.min(312.89, impostoTabela);
    else if (rendimentos <= 7350) red = Math.max(0, 978.62 - 0.133145 * rendimentos);
    return Math.min(red, impostoTabela);
  }

  function irrf(bruto, inssValor, dependentes = 0, pensao = 0) {
    const baseLegal = Math.max(0, bruto - inssValor - dependentes * DEDUCAO_DEPENDENTE - pensao);
    const baseSimpl = Math.max(0, bruto - DESCONTO_SIMPLIFICADO);
    const tLegal = irTabela(baseLegal), tSimpl = irTabela(baseSimpl);
    const usaSimpl = tSimpl.valor < tLegal.valor;
    const t = usaSimpl ? tSimpl : tLegal;
    const reducao = reducaoIR(bruto, t.valor);
    return {
      base: r2(usaSimpl ? baseSimpl : baseLegal),
      modalidade: usaSimpl ? 'Desconto simplificado' : 'Deduções legais',
      aliqNominal: t.aliq,
      impostoTabela: r2(t.valor),
      reducao: r2(reducao),
      valor: r2(Math.max(0, t.valor - reducao))
    };
  }

  function salarioLiquido({ bruto, dependentes = 0, pensao = 0, outros = 0 }) {
    const i = inss(bruto);
    const ir = irrf(bruto, i.valor, dependentes, pensao);
    const liquido = bruto - i.valor - ir.valor - pensao - outros;
    return {
      bruto, inss: i, irrf: ir, pensao, outros,
      fgts: r2(bruto * 0.08),
      liquido: r2(liquido),
      totalTributos: r2(i.valor + ir.valor),
      cargaPct: bruto > 0 ? (i.valor + ir.valor) / bruto : 0
    };
  }

  /* ---------- Simples Nacional (LC 123/2006, Anexos I a V) ---------- */
  const SIMPLES = {
    I:   { nome: 'Anexo I — Comércio', faixas: [[180000, .04, 0], [360000, .073, 5940], [720000, .095, 13860], [1800000, .107, 22500], [3600000, .143, 87300], [4800000, .19, 378000]] },
    II:  { nome: 'Anexo II — Indústria', faixas: [[180000, .045, 0], [360000, .078, 5940], [720000, .10, 13860], [1800000, .112, 22500], [3600000, .147, 85500], [4800000, .30, 720000]] },
    III: { nome: 'Anexo III — Serviços (Fator R ≥ 28%)', faixas: [[180000, .06, 0], [360000, .112, 9360], [720000, .135, 17640], [1800000, .16, 35640], [3600000, .21, 125640], [4800000, .33, 648000]] },
    IV:  { nome: 'Anexo IV — Serviços (limpeza, obras, advocacia)', faixas: [[180000, .045, 0], [360000, .09, 8100], [720000, .102, 12420], [1800000, .14, 39780], [3600000, .22, 183780], [4800000, .33, 828000]] },
    V:   { nome: 'Anexo V — Serviços intelectuais (Fator R < 28%)', faixas: [[180000, .155, 0], [360000, .18, 4500], [720000, .195, 9900], [1800000, .205, 17100], [3600000, .23, 62100], [4800000, .305, 540000]] }
  };
  const LIMITE_SIMPLES = 4800000;

  function simples({ anexo, rbt12, receitaMes, folha12 = 0, fatorR = false }) {
    let anexoUsado = anexo, fr = null;
    if (fatorR) {
      fr = rbt12 > 0 ? folha12 / rbt12 : 0;
      anexoUsado = fr >= 0.28 ? 'III' : 'V';
    }
    const tab = SIMPLES[anexoUsado];
    if (rbt12 > LIMITE_SIMPLES) {
      return { erro: 'Receita bruta acima de R$ 4,8 milhões: a empresa não pode optar pelo Simples Nacional.' };
    }
    const base12 = rbt12 > 0 ? rbt12 : receitaMes * 12; // início de atividade: proporcionaliza
    const idx = tab.faixas.findIndex((f) => base12 <= f[0]);
    const [, nominal, deduzir] = tab.faixas[idx];
    const efetiva = base12 > 0 ? Math.max(0, (base12 * nominal - deduzir) / base12) : nominal;
    const das = receitaMes * efetiva;
    const cppFora = anexoUsado === 'IV' ? folha12 / 12 * 0.20 : 0; // Anexo IV recolhe CPP fora do DAS
    return {
      anexo: anexoUsado, anexoNome: tab.nome, faixa: idx + 1, nominal, deduzir,
      efetiva, das: r2(das), cppFora: r2(cppFora), fatorR: fr,
      total: r2(das + cppFora), receitaMes
    };
  }

  /* ---------- MEI (DAS fixo) ---------- */
  const MEI_LIMITE = 81000;
  function mei({ atividade, caminhoneiro = false, faturamentoAnual = 0 }) {
    const inssMei = r2(SALARIO_MINIMO * (caminhoneiro ? 0.12 : 0.05));
    const icms = atividade === 'comercio' || atividade === 'misto' ? 1 : 0;
    const iss = atividade === 'servicos' || atividade === 'misto' ? 5 : 0;
    const limite = caminhoneiro ? 251600 : MEI_LIMITE;
    const excesso = Math.max(0, faturamentoAnual - limite);
    let alerta = null;
    if (excesso > 0 && excesso <= limite * 0.2) alerta = 'Faturamento acima do limite em até 20%: o MEI será desenquadrado no ano seguinte e pagará DAS complementar sobre o excesso.';
    else if (excesso > limite * 0.2) alerta = 'Faturamento acima do limite em mais de 20%: desenquadramento retroativo a janeiro, com tributação pelo Simples Nacional.';
    return {
      inss: inssMei, icms, iss, mensal: r2(inssMei + icms + iss),
      anual: r2((inssMei + icms + iss) * 12), limite, excesso, alerta,
      usoLimite: limite ? faturamentoAnual / limite : 0
    };
  }

  /* ---------- Lucro Presumido (estimativa mensal) ---------- */
  function presumido({ atividade, receitaMes, folhaMes = 0, issIcms = 0 }) {
    const presIR = atividade === 'servicos' ? 0.32 : 0.08;
    const presCS = atividade === 'servicos' ? 0.32 : 0.12;
    const baseIR = receitaMes * presIR, baseCS = receitaMes * presCS;
    const irpj = baseIR * 0.15 + Math.max(0, baseIR - 20000) * 0.10;
    const csll = baseCS * 0.09;
    const pis = receitaMes * 0.0065, cofins = receitaMes * 0.03;
    const municipalEstadual = receitaMes * issIcms;
    const cpp = folhaMes * 0.278; // 20% patronal + RAT 2% + terceiros 5,8% (média)
    const itens = { IRPJ: irpj, CSLL: csll, PIS: pis, COFINS: cofins, [atividade === 'servicos' ? 'ISS' : 'ICMS']: municipalEstadual, 'INSS patronal': cpp };
    const total = Object.values(itens).reduce((a, b) => a + b, 0);
    Object.keys(itens).forEach((k) => (itens[k] = r2(itens[k])));
    return { itens, total: r2(total), efetiva: receitaMes > 0 ? total / receitaMes : 0 };
  }

  /* ---------- Compras internacionais (Remessa Conforme 2026) ---------- */
  function importacao({ produtoUSD, freteUSD = 0, cotacao, remessaConforme = true, icms = 0.17 }) {
    const aduaneiroUSD = produtoUSD + freteUSD;
    let iiUSD, regra;
    if (aduaneiroUSD > 3000) {
      return { erro: 'Acima de US$ 3.000 a compra sai do regime de tributação simplificada e segue o regime comum de importação.' };
    }
    if (remessaConforme) {
      if (aduaneiroUSD <= 50) { iiUSD = 0; regra = 'Alíquota zero (até US$ 50, Remessa Conforme)'; }
      else { iiUSD = Math.max(0, aduaneiroUSD * 0.6 - 30); regra = '60% com dedução de US$ 30 (Remessa Conforme)'; }
    } else { iiUSD = aduaneiroUSD * 0.6; regra = '60% sem dedução (loja fora do Remessa Conforme)'; }
    const aduaneiroBRL = aduaneiroUSD * cotacao, iiBRL = iiUSD * cotacao;
    const baseICMS = (aduaneiroBRL + iiBRL) / (1 - icms); // ICMS "por dentro"
    const icmsBRL = baseICMS * icms;
    const tributos = iiBRL + icmsBRL;
    return {
      aduaneiroUSD: r2(aduaneiroUSD), aduaneiroBRL: r2(aduaneiroBRL), iiUSD: r2(iiUSD), iiBRL: r2(iiBRL),
      icmsBRL: r2(icmsBRL), tributos: r2(tributos), total: r2(aduaneiroBRL + tributos), regra,
      cargaPct: aduaneiroBRL > 0 ? tributos / aduaneiroBRL : 0, cotacao
    };
  }

  const api = { r2, SALARIO_MINIMO, INSS_FAIXAS, INSS_TETO, IRRF_FAIXAS, DEDUCAO_DEPENDENTE, DESCONTO_SIMPLIFICADO, SIMPLES, LIMITE_SIMPLES, MEI_LIMITE, inss, irrf, salarioLiquido, simples, mei, presumido, importacao };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tax = api;
})(typeof window !== 'undefined' ? window : globalThis);
