# TribuCalc — Calculadora de Tributos (Parte 2: implementação da interface)

Interface web em **HTML, CSS e JavaScript puro**, com **Bootstrap 5.3** (grid + Flexbox) e **DataTables 2**.
Não há back-end: login, cadastro e dados são simulados no navegador (`localStorage`).

**Conta de demonstração:** `aluno@tribucalc.com` / `aluno@123`

## Estrutura

```
index.html              → todas as telas (SPA com rotas por #hash)
assets/css/style.css    → tema, layout, modo escuro
assets/js/taxes.js      → motor de cálculo (tabelas 2026)
assets/js/api.js        → integrações: API Ninjas e BrasilAPI
assets/js/app.js        → rotas, login, tema, calculadoras, CRUD, DataTables, mensagens
assets/vendor/          → Bootstrap, Bootstrap Icons, jQuery, DataTables (cópias locais)
```

## Telas (13) — use para os wireframes da Parte 1

| # | Rota | Tela |
|---|------|------|
| 1 | `#login` | Login (exibir/ocultar senha, lembrar de mim) |
| 2 | `#cadastro` | Criar conta (força da senha, confirmação) |
| 3 | `#recuperar` | Recuperar senha |
| 4 | `#painel` | Painel (indicadores, resumo, acesso rápido) |
| 5 | `#salario` | Salário líquido CLT (INSS + IRRF 2026) |
| 6 | `#mei` | DAS do MEI |
| 7 | `#simples` | Simples Nacional (Anexos I–V, Fator R) |
| 8 | `#comparador` | Simples × Lucro Presumido |
| 9 | `#importacao` | Compras internacionais (API Ninjas) |
| 10 | `#empresas` | Empresas — CRUD com DataTables + BrasilAPI |
| 11 | `#historico` | Histórico de simulações — DataTables |
| 12 | `#configuracoes` | Perfil, tema, chave da API |
| 13 | `#ajuda` | FAQ e fontes |

Padrão de interface em todas as telas internas: **cabeçalho** (logo, breadcrumb, botão de tema, menu do usuário), **menu lateral** (vira gaveta no celular), **área de conteúdo** e **rodapé**.

## Requisitos funcionais atendidos

- **RF01** – Login com validação e botão para **exibir/ocultar a senha**.
- **RF02** – Cadastro de usuário com medidor de força e confirmação de senha.
- **RF03** – Recuperação de senha (simulada).
- **RF04** – **Modo escuro persistente**: botão no cabeçalho e opção em Configurações; salvo em `localStorage` e aplicado antes da página desenhar.
- **RF05** – Cálculo do salário líquido (INSS progressivo, IRRF com a redução da Lei 15.270/2025, dependentes, pensão).
- **RF06** – Cálculo do DAS do MEI (inclui MEI caminhoneiro e alerta de limite de faturamento).
- **RF07** – Cálculo do Simples Nacional (alíquota efetiva, Fator R, CPP do Anexo IV).
- **RF08** – Comparação Simples Nacional × Lucro Presumido.
- **RF09** – **Integração com a API Ninjas** (*Currency Conversion API*, `/v1/convertcurrency`) para obter a cotação USD→BRL no cálculo de compras internacionais e no painel.
- **RF10** – **Integração com a BrasilAPI** (gratuita, sem chave): consulta de CNPJ (`/api/cnpj/v1/{cnpj}`) no cadastro de empresas e Selic/IPCA (`/api/taxas/v1`) no painel.
- **RF11** – **DataTables** no Histórico e em Empresas (pesquisa, ordenação, paginação, tradução pt-BR).
- **RF12** – CRUD de empresas (incluir, editar, excluir com confirmação).
- **RF13** – Salvar/excluir simulações no histórico, com mensagem de **sucesso** ao salvar e mensagem **vermelha** ao excluir.
- **RF14** – Perfil do usuário e gerenciamento da chave da API.

## Chave da API Ninjas

1. Crie uma conta gratuita em <https://api-ninjas.com/register> e copie a chave.
2. Ou cole a chave em **Configurações → Chave da API Ninjas** (fica só no navegador), ou preencha `API_NINJAS_KEY` em `assets/js/api.js` antes de publicar.

Sem chave, o sistema usa uma cotação de referência e avisa o usuário.
> Observação: como é um projeto só com front-end, a chave fica visível no código do navegador. Use uma chave gratuita, só para o trabalho.

## Como hospedar (gera a URL pedida no item 2.d)

Os arquivos são estáticos; qualquer opção abaixo funciona. Envie **o conteúdo desta pasta** (o `index.html` na raiz).

**Azure Static Web Apps / Azure Storage (static website)** – no Portal Azure, crie uma Storage Account → *Static website* → habilite, defina `index.html` como documento de índice e envie os arquivos para o contêiner `$web`. A URL aparece em *Primary endpoint*.

**AWS S3** – crie um bucket, ative *Static website hosting* (index `index.html`), libere leitura pública na política do bucket e envie os arquivos. A URL aparece nas propriedades do bucket.

**GCP Cloud Storage** – crie um bucket, envie os arquivos, conceda `allUsers` → *Storage Object Viewer* e acesse `https://storage.googleapis.com/NOME-DO-BUCKET/index.html`.

**GitHub Pages (mais rápido)** – crie um repositório, envie os arquivos, vá em *Settings → Pages → Deploy from branch → main / root*. A URL fica `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

**Netlify Drop** – arraste a pasta para <https://app.netlify.com/drop>.

Para testar localmente: `python -m http.server` dentro da pasta e abra <http://localhost:8000>.

## Fontes das tabelas (2026)

- Decreto nº 12.797/2025 — salário mínimo R$ 1.621,00
- Portaria Interministerial MPS/MF nº 13/2026 — faixas do INSS (teto R$ 8.475,55)
- Lei nº 15.270/2025 — redução do IRRF para rendimentos até R$ 7.350,00
- LC nº 123/2006, com redação da LC nº 155/2016 — Anexos I a V do Simples Nacional
- Portaria MF nº 1.342/2026 e Lei nº 15.502/2026 — Remessa Conforme (II zero até US$ 50; 60% com dedução de US$ 30 até US$ 3.000)

Os resultados são estimativas educacionais e não substituem a orientação de um contador.
