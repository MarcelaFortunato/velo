# Velô Sprint — Desafio Final

> **Especialização em Automação de Testes com Apoio da IA — Ambiente de Preview com Banco Isolado**

Aplicação web em React para configuração e compra do veículo elétrico **Velô Sprint**, estruturada com pipeline de Continuous Deployment (GitHub Actions + Vercel) e isolamento completo de bancos de dados e Edge Functions no Supabase entre **Preview/E2E** e **Produção**.

## Sobre o Projeto

Uma SPA (Single Page Application) que permite:
- Personalizar cores, rodas e opcionais do veículo
- Calcular preços em tempo real
- Realizar pedidos com análise de crédito
- Consultar status de pedidos

**Especificações do Velô Sprint:** 450 km de autonomia | 0-100 km/h em 3.2s | 500 cv

---

## Stack Tecnológica

| Categoria | Tecnologias |
|-----------|-------------|
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| **Estado** | Zustand (global), React Hook Form (formulários) |
| **Validação** | Zod |
| **Data Fetching** | TanStack Query |
| **Backend** | Supabase (PostgreSQL + Edge Functions) |

---

## Instalação

```bash
# Instalar dependências
yarn install

# Rodar em desenvolvimento
yarn dev
```

Acesse: `http://localhost:5173`

---

## Configuração do Supabase

### 1. Criar Projeto

1. Acesse [supabase.com](https://supabase.com) e crie uma conta
2. Clique em **New Project**
3. Escolha um nome e senha para o banco
4. Aguarde a criação (~2 minutos)

### 2. Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env` na raiz do projeto (nunca faça commit do `.env`):

```env
VITE_SUPABASE_PROJECT_ID="seu_project_id"
VITE_SUPABASE_PUBLISHABLE_KEY="sua_chave_publishable"
VITE_SUPABASE_URL="https://seu_project_id.supabase.co"
DATABASE_URL_TEST="postgresql://postgres.seu_project_id:sua_senha@aws-0-us-west-2.pooler.supabase.com:5432/postgres"
```

> Encontre essas informações em: **Project Settings → API** e **Connect → Session Pooler**

### 3. Ambientes Isolados (Preview vs Produção)

O projeto utiliza **dois projetos Supabase distintos** sincronizados pelas mesmas migrações (`supabase/migrations`) e Edge Functions (`supabase/functions`):

| Ambiente | Projeto Supabase | Project Ref | Uso |
|----------|------------------|-------------|-----|
| **Production** | `Velô` | `xqoydnjlxkgqyexiyhzm` | Produção na Vercel (`--environment=production`) |
| **Preview / E2E** | `velo-sprint-preview` | `ulracqwlvjgtptzuymqt` | Deploys de Preview na Vercel e testes E2E Playwright |

Como variáveis `VITE_*` são embutidas estaticamente no bundle JavaScript em tempo de build pelo Vite:
1. O job `build-and-deploy` executa `vercel pull --environment=preview` + `vercel build` + `vercel deploy --prebuilt --target=preview`.
2. O job `e2e-tests` roda o Playwright contra a URL de Preview e o banco de Preview (`DATABASE_URL_TEST`), sem tocar no banco de produção.
3. Após aprovação nos testes E2E (em push na `main`), o job `promote` executa `vercel pull --environment=production` + `vercel build --prod` + `vercel deploy --prebuilt --prod` no mesmo commit validado, garantindo que o bundle em produção aponte para o Supabase de produção (já que `vercel promote` apenas re-apontaria o domínio para o bundle pré-compilado com as variáveis de preview).

### 4. Deploy do Supabase (banco + functions)

```bash
# Verificar projetos disponíveis e qual está vinculado
yarn supabase projects list

# Vincular projeto alvo (sempre conferir o --project-ref antes de db push / functions deploy!)
yarn supabase link --project-ref <project_ref>

# Aplicar migrações (cria tabelas e policies de RLS)
yarn supabase db push

# Deploy das Edge Functions
yarn supabase functions deploy credit-analysis --project-ref <project_ref>
```

Pronto! O banco e as functions estarão configurados.

---

## Estrutura Principal

```
src/
├── pages/           # Páginas da aplicação
├── components/      # Componentes React
│   ├── configurator/   # Configurador do carro
│   ├── landing/        # Landing page
│   └── ui/             # Componentes shadcn/ui
├── store/           # Estado global (Zustand)
├── hooks/           # Hooks customizados
└── integrations/    # Cliente Supabase
```

---

## Rotas

| Rota | Descrição |
|------|-----------|
| `/` | Landing page |
| `/configure` | Configurador do veículo |
| `/order` | Checkout/Pedido |
| `/success` | Confirmação do pedido |
| `/lookup` | Consulta de pedidos |

---

## Modelo de Preços

- **Preço base:** R$ 40.000
- **Rodas Sport:** +R$ 2.000
- **Precision Park:** +R$ 5.500
- **Flux Capacitor:** +R$ 5.000
- **Financiamento:** 12x com juros de 2% a.m.

---

## Banco de Dados

**Tabela `orders`** — campos principais:
- `order_number` — Formato: VLO-XXXXXX
- `color`, `wheel_type`, `optionals` — Configuração
- `customer_name`, `customer_email`, `customer_cpf` — Cliente
- `payment_method`, `total_price` — Pagamento
- `status` — pending, approved, rejected, analysis

---

## Análise de Crédito

| Score | Resultado |
|-------|-----------|
| > 700 | Aprovado |
| 501-700 | Em análise |
| ≤ 500 | Reprovado |

*Se entrada ≥ 50% do total, aprova mesmo com score < 700*

---

## Fluxo Principal

```
Landing → Configurador → Checkout → Análise de Crédito → Confirmação
```

---

## Scripts

```bash
npm run dev      # Desenvolvimento
npm run build    # Build de produção
npm run lint     # Verificar código
```