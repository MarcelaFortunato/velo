## 🎯 Objetivo

Isolar completamente os ambientes de **Preview** (usado pelo pipeline de CI/CD e testes E2E do Playwright) e **Produção**, garantindo que execuções automatizadas nunca poluam ou alterem dados reais de clientes no banco de produção.

---

## 🗄️ 1. Separação de Projetos Supabase

Foram configurados dois projetos distintos no Supabase, sincronizados pelas mesmas migrações (`supabase/migrations`) e Edge Functions (`supabase/functions/credit-analysis`):

| Ambiente | Projeto Supabase | Project Ref | Finalidade |
|---|---|---|---|
| **Production** | `Velô` | `xqoydnjlxkgqyexiyhzm` | Aplicação em produção (`velo-marcelafortunato.vercel.app`) |
| **Preview / E2E** | `velo-sprint-preview` | `ulracqwlvjgtptzuymqt` | Deploys de Preview na Vercel e suíte E2E do Playwright |

- Todas as 4 migrações SQL foram aplicadas via `supabase db push` no projeto de Preview.
- As policies de **RLS** (`Anyone can create orders` e `Anyone can view orders by order number`), colunas e triggers (`update_orders_updated_at`) foram auditadas e estão idênticas entre Preview e Produção.
- A Edge Function `credit-analysis` foi publicada no projeto de Preview (`supabase functions deploy credit-analysis`) e validada com retorno `200 OK`.

---

## ⚙️ 2. Variáveis de Ambiente na Vercel e Remoção de Segredos do Git

- Configuradas na Vercel (`marcela-fortunato/velo`) variáveis segregadas por ambiente:
  - **Production**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID` e `VITE_SUPABASE_PUBLISHABLE_KEY` apontando para o projeto de **Produção**.
  - **Preview / Development**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY` e `DATABASE_URL_TEST` apontando para o projeto de **Preview**.
- Removidos do rastreamento do Git arquivos sensíveis/temporários que estavam versionados (`.env`, `docs/db-password.txt` e `supabase/.temp`), adicionando `.env.example` com placeholders seguros e reforçando o `.gitignore`.

---

## 🚢 3. Decisão Arquitetural no Fluxo de Promote (`VITE_*` Build-Time vs `vercel promote`)

### Por que o `vercel promote` original causaria vazamento de ambiente?
1. No Vite, variáveis prefixadas com `VITE_*` (`import.meta.env.VITE_SUPABASE_*`) são **substituídas estaticamente por strings literais dentro do bundle JavaScript em tempo de build** (`vite build` / `vercel build`).
2. O comando `vercel promote <preview-url>` **não executa um novo build**: ele apenas re-aponta o domínio de produção para o artefato estático já compilado no deploy de Preview.
3. Portanto, promover diretamente o artefato gerado com `vercel pull --environment=preview` faria com que a aplicação em **Produção** servisse o bundle compilado com as credenciais do **Supabase de Preview**.

### Escolha adotada e justificativa
Optamos por realizar **build e deploy dedicados de Produção no job `promote`** a partir do **mesmo commit (`$GITHUB_SHA`) recém-validado** pelos testes unitários e E2E:

1. **`build-and-deploy` (Preview)**: executa `vercel pull --environment=preview` → `vercel build` → `vercel deploy --prebuilt --target=preview`.
2. **`e2e-tests`**: executa o Playwright contra a `BASE_URL` do deploy de Preview, conectando o helper de banco (`DATABASE_URL_TEST`) exclusivamente ao Postgres de Preview e publicando os relatórios (Playwright HTML + TestDino) apontando para a URL de Preview.
3. **`promote` (somente em `push` na `main`, após `e2e-tests` passar)**: executa `vercel pull --environment=production` → `vercel build --prod` → `vercel deploy --prebuilt --prod`.

**Por que essa abordagem?**
- Mantém o padrão nativo do Vite (`import.meta.env.VITE_SUPABASE_*`) e o gerenciamento por ambiente da Vercel (`Preview` vs `Production`), sem exigir endpoints extras de configuração em runtime (`/api/config`) nem acoplamento de URLs no código da SPA.
- Em Pull Requests (`pull_request` → `main`), roda apenas `unit-tests` → `build-and-deploy` (Preview) → `e2e-tests`, bloqueando qualquer promoção antes do merge.
- Garante que o bundle publicado em produção contenha exclusivamente o `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` de produção, construído sobre o exato commit aprovado na regressão E2E.

---

## ✅ Checklist de Validação

- [x] Dois projetos Supabase ativos e isolados (`Produção` vs `Preview`)
- [x] Migrações, policies de RLS e Edge Function `credit-analysis` sincronizadas entre os dois projetos
- [x] Pedidos criados na suíte E2E gravados apenas no banco de Preview (0 registros criados/alterados em Produção)
- [x] Bundle em Produção (`velo-marcelafortunato.vercel.app`) apontando para o Supabase de Produção
- [x] Testes unitários (17/17) e E2E Playwright (22/22) passando
- [x] Nenhum segredo ou `.env` commitado no repositório
