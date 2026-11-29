PROPOSTA DE PRODUTO DIGITAL
Nome, problema, solução, requisitos funcionais e wireframes
Projeto Web “Calculadora de Tributos” (HTML, CSS e JavaScript), com adequações de identidade visual e organização.

a. Nome do produto
TribuCalc — Calculadora e Simulador de Tributos

b. Logo do produto
- assets/img/logo.png
Conceito visual: o ícone reúne a letra “T”, uma calculadora e o símbolo de porcentagem, conectando a identidade da marca ao cálculo de tributos. O azul-marinho transmite confiança e profissionalismo; o verde destaca tecnologia, clareza e resultados. O logotipo utiliza o nome TribuCalc com o descritor “Calculadora Inteligente de Tributos”.

c. Problema que resolve
A apuração de tributos no Brasil envolve regras distintas conforme o tipo de contribuinte, atividade econômica e regime tributário. Uma pessoa empregada sob o regime CLT precisa compreender descontos como INSS e Imposto de Renda Retido na Fonte (IRRF). Já o microempreendedor individual (MEI) e as micro e pequenas empresas precisam acompanhar valores, limites e critérios próprios de recolhimento. Empresas optantes pelo Simples Nacional, por exemplo, dependem de receita bruta acumulada, atividade e anexos previstos na legislação.
A dificuldade não está apenas em executar operações matemáticas: é necessário localizar a regra aplicável, identificar os dados de entrada, consultar tabelas atualizadas e interpretar o resultado. A Lei Complementar nº 123/2006 institui tratamento diferenciado para microempresas e empresas de pequeno porte, incluindo regras de apuração e recolhimento de tributos (BRASIL, 2006). A variedade de regras e procedimentos exige atenção para evitar estimativas incorretas.
A complexidade também gera custos administrativos. Cabello e Nakao (2021), ao estudarem custos de conformidade do ICMS nos estados brasileiros, identificaram custo médio de mão de obra equivalente a 1,5% da obrigação principal e apontaram associação entre maior complexidade tributária e maiores custos de conformidade. O Ministério da Fazenda também descreve a multiplicidade de normas, legislações estaduais e municipais e regimes como fatores que elevam o custo burocrático de cumprimento das obrigações (BRASIL, Ministério da Fazenda, s.d.).
Diante desse cenário, o problema delimitado pelo projeto é: trabalhadores, MEIs e responsáveis por pequenas empresas podem ter dificuldade para realizar simulações tributárias iniciais, reunir informações cadastrais e comparar cenários em um único ambiente simples, especialmente quando precisam consultar diferentes regras e ferramentas.
O sistema não pretende substituir a escrituração contábil, a orientação profissional ou os sistemas oficiais de declaração. Seu propósito é apoiar simulações educativas e planejamento preliminar, deixando explícitas as premissas e limitações.
Evidências e relação com o produto
Evidência consultada	O que demonstra	Resposta proposta
Cabello e Nakao (2021)	Complexidade tributária está associada a custos de conformidade; estudo estima custo médio de mão de obra do ICMS em 1,5% da obrigação principal.	Centralizar simuladores e apresentar memória/resumo dos cálculos.
Ministério da Fazenda (s.d.)	Aponta multiplicidade de normas e legislações tributárias como fonte de custo burocrático.	Organizar calculadoras por perfil e tipo de tributo.
Lei Complementar nº 123/2006	Define regras do tratamento diferenciado às ME/EPP e do Simples Nacional.	Oferecer simulação orientativa para MEI e Simples Nacional.
INSS (2026) e Lei nº 15.270/2025	Tabelas e regras podem ser alteradas por atos normativos e por ano-calendário.	Identificar o ano-base das tabelas e permitir atualização controlada.

d. Descrição da solução
O TribuCalc será uma aplicação web responsiva que reúne calculadoras tributárias, cadastro simplificado de empresas, histórico de simulações e consulta a serviços externos. O usuário acessa o sistema por uma conta, escolhe a calculadora adequada e informa os dados solicitados. O sistema valida os campos, executa a regra correspondente e apresenta o resultado acompanhado de um resumo dos componentes calculados.
A versão do projeto enviada já contém interface em HTML, CSS e JavaScript puro, Bootstrap 5.3, DataTables 2 e armazenamento de demonstração no localStorage. Não há back-end: autenticação, cadastro e dados são simulados no navegador. As integrações previstas no código são API Ninjas (conversão USD/BRL) e BrasilAPI (consulta de CNPJ e taxas). Portanto, a proposta descreve a evolução funcional da interface existente, não um sistema corporativo com autenticação segura ou banco de dados em servidor.
Módulos previstos
•	Painel: Resumo de empresas cadastradas, indicadores e atalhos para as calculadoras.
•	Salário líquido CLT: Estimativa de INSS, IRRF e salário líquido a partir do salário bruto, dependentes, pensão e outros descontos.
•	DAS do MEI: Estimativa mensal e anual, com seleção de atividade e opção de MEI caminhoneiro; alerta de limite de faturamento.
•	Simples Nacional: Estimativa de alíquota efetiva e DAS conforme anexo; opção de cálculo do Fator R.
•	Comparador de regimes: Comparação estimada entre Simples Nacional e Lucro Presumido.
•	Compras internacionais: Estimativa de Imposto de Importação e ICMS, com conversão USD/BRL via API Ninjas.
•	Empresas: Cadastro, edição, exclusão e consulta de CNPJ via BrasilAPI.
•	Histórico: Consulta, ordenação, pesquisa e exclusão de simulações salvas com DataTables.
•	Configurações e ajuda: Perfil, preferência de tema, chave API e orientações/fontes.
Fluxo geral da solução
1.	INÍCIO → Login ou criação de conta
2.	→ Painel principal
3.	→ Escolher módulo (CLT / MEI / Simples / Comparador / Importação)
4.	→ Informar dados e validar campos
5.	→ Consultar API externa quando o módulo exigir
6.	→ Executar cálculo com regras e tabelas do ano-base
7.	→ Exibir resultado, detalhamento e alertas
8.	→ Salvar simulação no histórico (opcional)
9.	→ Consultar histórico, empresas ou configurações
Regra de contingência: se uma API estiver indisponível, a interface deve informar a falha e identificar claramente eventual valor de referência/offline. Nunca apresentar cotação estimada como cotação atual.
Aviso de responsabilidade: os valores são estimativas para fins educacionais e de planejamento inicial. Situações específicas, alterações legislativas e regras estaduais/municipais devem ser confirmadas em fontes oficiais e com profissional contábil.

e. Público-alvo
Trabalhadores CLT — Pessoas que desejam estimar o salário líquido mensal e entender o impacto de INSS, IRRF, dependentes e outros descontos. Não precisam dominar contabilidade para preencher os campos básicos.
Microempreendedores individuais (MEI) — Profissionais autônomos formalizados que desejam estimar o DAS, acompanhar o faturamento anual e visualizar alertas de aproximação/excesso do limite aplicável.
Microempresas e empresas de pequeno porte — Empreendedores e gestores que precisam de uma estimativa preliminar de tributos, comparar cenários de regimes e organizar dados cadastrais de suas empresas.
Contadores, auxiliares fiscais e estudantes — Público que pode utilizar os simuladores como apoio didático, conferência preliminar ou demonstração de cenários, sem substituir sistemas fiscais oficiais.
Consumidores que realizam compras internacionais — Pessoas físicas interessadas em estimar o custo total de uma compra em moeda estrangeira, considerando conversão cambial e tributos simulados.
Perfil de uso: pessoas com conhecimentos digitais básicos, que utilizam computador ou celular e precisam de uma interface guiada, com rótulos objetivos, validação de campos, mensagens de erro compreensíveis e resultados apresentados em reais. A interface deve ser responsiva e acessível por navegador.

f. Requisitos funcionais
Os requisitos abaixo formalizam funções identificadas no projeto enviado e acrescentam critérios verificáveis para a proposta. Os RF de login e persistência são requisitos de interface/protótipo; a versão atual usa localStorage e não deve ser considerada autenticação segura em produção.
RF01 – Login com validação e botão para exibir/ocultar a senha.
RF02 – Cadastro de usuário com medidor de força e confirmação de senha.
RF03 – Recuperação de senha (simulada).
RF04 – Modo escuro persistente: botão no cabeçalho e opção em Configurações; salvo em localStorage e aplicado antes da página desenhar.
RF05 – Cálculo do salário líquido (INSS progressivo, IRRF com a redução da Lei 15.270/2025, dependentes, pensão).
RF06 – Cálculo do DAS do MEI (inclui MEI caminhoneiro e alerta de limite de faturamento).
RF07 – Cálculo do Simples Nacional (alíquota efetiva, Fator R, CPP do Anexo IV).
RF08 – Comparação Simples Nacional × Lucro Presumido.
RF09 – Integração com a API Ninjas (Currency Conversion API, /v1/convertcurrency) para obter a cotação USD→BRL no cálculo de compras internacionais e no painel.
RF10 – Integração com a BrasilAPI (gratuita, sem chave): consulta de CNPJ (/api/cnpj/v1/{cnpj}) no cadastro de empresas e Selic/IPCA (/api/taxas/v1) no painel.
RF11 – DataTables no Histórico e em Empresas (pesquisa, ordenação, paginação, tradução pt-BR).
RF12 – CRUD de empresas (incluir, editar, excluir com confirmação).
RF13 – Salvar/excluir simulações no histórico, com mensagem de sucesso ao salvar e mensagem vermelha ao excluir.
RF14 – Perfil do usuário e gerenciamento da chave da API.
Critérios gerais de aceitação
•	Campos obrigatórios devem ser validados antes do cálculo ou gravação.
•	Valores monetários devem ser exibidos em Real (R$), com duas casas decimais.
•	Erros de integração devem gerar mensagem clara e não bloquear os demais módulos.
•	O modo de tema escolhido deve continuar ativo após atualizar a página.
•	As tabelas devem permitir pesquisar, ordenar e navegar entre páginas.
•	Os resultados devem informar o ano-base e a natureza estimativa do cálculo.

Fluxos de navegação
Fluxo de acesso: Login → Painel. Se não possuir conta: Login → Cadastro → Painel. Se esquecer a senha: Login → Recuperação → Login.
Fluxo de cálculo: Painel → selecionar calculadora → preencher dados → validar → calcular → visualizar detalhamento → salvar opcionalmente → Histórico.
Fluxo de empresas: Painel → Empresas → informar CNPJ → consultar BrasilAPI → revisar/preencher dados complementares → salvar → tabela DataTables → editar/excluir.
Fluxo de tema: qualquer tela interna → alternar tema no cabeçalho ou Configurações → gravar preferência → aplicar a preferência em todas as telas e no próximo acesso.
Fluxo de integração: Importação → solicitar cotação à API Ninjas → receber USD/BRL e timestamp → calcular tributos. Em erro, apresentar aviso de indisponibilidade e opção de usar cotação manual/de referência identificada.
Observações técnicas importantes sobre o projeto enviado
•	O README informa que a aplicação é front-end estático, sem back-end, e que login, cadastro e dados são simulados no localStorage. Para uso real, será necessário back-end, autenticação adequada, banco de dados e proteção de credenciais.
•	A chave da API Ninjas não deve ficar exposta em JavaScript público em uma implantação real. Recomenda-se intermediar a chamada por back-end.
•	A API Ninjas documenta o endpoint /v1/convertcurrency, os parâmetros have, want e amount, o cabeçalho X-Api-Key e o campo new_amount. A documentação informa que a cota gratuita tem atualização diária, não necessariamente em tempo real.
•	A BrasilAPI é usada pelo código para CNPJ e taxas. O projeto deve tratar erros, limites de uso e mudanças de contrato da API.
•	O código do projeto contém tabelas tributárias identificadas como ano-base 2026. Antes de uso efetivo, cada regra deve ser revisada contra a legislação oficial vigente. Em especial, valores e regras de MEI, Simples Nacional e importação devem ser validados por profissional da área.
•	Os wireframes incluem telas presentes no README e na interface, com recuperação de senha representada separadamente. O requisito de login com ocultar/exibir senha e o tema persistente são explicitados para avaliação.
Referências (formato ABNT)
BRASIL. Lei Complementar nº 123, de 14 de dezembro de 2006. Institui o Estatuto Nacional da Microempresa e da Empresa de Pequeno Porte. Brasília, DF: Presidência da República, 2006. Disponível em: https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm. Acesso em: 29 nov. 2026.
BRASIL. Lei nº 15.270, de 26 de novembro de 2025. Altera a legislação do imposto sobre a renda para instituir redução do imposto devido nas bases de cálculo mensal e anual e tributação mínima para pessoas físicas de altas rendas. Brasília, DF: Presidência da República, 2025. Disponível em: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm. Acesso em: 29 nov. 2026.
BRASIL. Ministério da Fazenda. Perguntas e respostas: Reforma Tributária. Brasília, DF: Ministério da Fazenda, [s.d.]. Disponível em: https://www.gov.br/fazenda/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria/perguntas-e-respostas/. Acesso em: 29 nov. 2026.
BRASIL. Ministério da Previdência Social; Ministério da Fazenda. Portaria Interministerial MPS/MF nº 13, de 9 de janeiro de 2026. Dispõe sobre o reajuste dos benefícios pagos pelo INSS e demais valores constantes do Regulamento da Previdência Social. Diário Oficial da União: seção 1, Brasília, DF, 12 jan. 2026. Disponível em: https://www.gov.br/previdencia/pt-br/assuntos/rpps/legislacao-dos-rpps/arquivos/2025/PortariaInterministerialMPSMF13de9dejaneirode2026.pdf. Acesso em: 29 nov. 2026.
BRASIL. Instituto Nacional do Seguro Social. Tabela de contribuição mensal. Brasília, DF: INSS, 2026. Disponível em: https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal. Acesso em: 29 nov. 2026.
CABELLO, Otávio Gomes; NAKAO, Silvio Hiroshi. Complexidade, conformidade e arrecadação tributária. Economia e Sociedade, Campinas, v. 30, n. 3, 2021. DOI: https://doi.org/10.1590/1982-3533.2021v30n3art10. Disponível em: https://www.scielo.br/j/ecos/a/hnG6GcVvV5zQRvsgpStD3Wb/. Acesso em: 29 nov. 2026.
API NINJAS. Currency Conversion API. [S. l.], [s. d.]. Disponível em: https://api-ninjas.com/api/convertcurrency. Acesso em: 29 nov. 2026.
BRASILAPI. Documentação da API. [S. l.], [s. d.]. Disponível em: https://brasilapi.com.br/docs. Acesso em: 29 nov. 2026.
DATATABLES. DataTables manual. [S. l.], [s. d.]. Disponível em: https://datatables.net/manual/. Acesso em: 29 nov. 2026.
Nota de atualização e responsabilidade
Este documento foi elaborado com base nos arquivos do projeto Calculadora de Tributos enviados pelo usuário e em fontes públicas consultadas em 29 de novembro de 2026. As referências normativas e os valores devem ser novamente conferidos antes de qualquer uso financeiro, fiscal ou comercial. A proposta não constitui aconselhamento tributário.
