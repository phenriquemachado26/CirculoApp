# Frontend — CírculoApp

## Design System

### Tipografia

- **Fonte primária:** Inter (via `next/font/google`)
- **Tamanhos base:** 16px
- **Escala de títulos:** 1.5x, 2x, 2.5x, 3x, 3.5x, 4x, 5x (Tailwind padrão)
- **Pesos:** 400 (regular), 500 (medium), 600 (semibold), 700 (bold)

### Cores

Baseadas no protótipo fornecido e inspiradas na identidade indigo/slate:

#### Paleta luz (padrão)

- **Fundo:** `bg-background` = #FFFFFF
- **Texto primário:** `text-foreground` = #0F172A (slate-900)
- **Texto secundário:** `text-muted-foreground` = #64748B (slate-500)
- **Acento primário:** `bg-accent` = #4F46E5 (indigo-600)
- **Acento em texto:** `text-accent` = #4F46E5
- **Borda:** `border-border` = #E2E8F0 (slate-200)
- **Destrutivo:** `bg-destructive` = #EF4444 (red-500)

#### Paleta escura (`.dark`)

- **Fundo:** `bg-background` = #0F172A (slate-900)
- **Texto primário:** `text-foreground` = #F8FAFC (slate-50)
- **Acento primário:** `bg-accent` = #6366F1 (indigo-500)

### Tokens de espaçamento

- Usar escala Tailwind padrão: 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px, 96px.
- Padding padrão de container: `px-4` (mobile), `px-6` (tablet+).
- Margin entre seções: `mb-8` ou `mb-16`.

### Bordas e sombras

- **Radius padrão:** `rounded-lg` (8px)
- **Shadow (cards):** Tailwind padrão (`shadow`, `shadow-md`)
- **Foco visível:** `:focus-visible` com `outline-2 outline-accent`

## Componentes

### 1. `Header` (components/Header.tsx)

**Propósito:** Navbar sticky em topo das páginas internas (Mapa, Pessoas,
Perfil, Configurações). **Não aparece na tela de login sem sessão** (`/`) —
Client Component (`usePathname()`), mas a decisão de ocultar depende também
de ter sessão ou não (prop `temSessao`, calculada no `layout.tsx` via
`auth()`): sem sessão, `/` é a tela de login (T-01) com seu próprio layout
de duas colunas, sem cabeçalho; **com sessão, o cabeçalho reaparece mesmo em
`/`** — senão o usuário autenticado fica sem nenhum link de navegação na
home (bug real encontrado em produção logo após o primeiro login bem-sucedido
da Fase 3, ver `docs/Memoria.md`).

**Features:**
- Logo com ícone MapPin
- Links de navegação (Mapa, Pessoas, Perfil, Config)
- Responsivo: esconde texto em mobile, mantém ícone
- Contraste suficiente para acessibilidade (slate-900 em fundo branco)
- Oculto apenas em `/` **sem sessão** (Fase 3)

**Props:**
```ts
interface HeaderProps {
  temSessao: boolean;
}
```

**Uso:**
```tsx
import Header from "@/components/Header";
import { auth } from "@/auth";
// No layout.tsx (Server Component)
const session = await auth();
<Header temSessao={!!session} />
```

### 2. `CardEmConstrucao` (components/CardEmConstrucao.tsx)

**Propósito:** Placeholder reutilizável para seções ainda em desenvolvimento.

**Features:**
- Exibe título, descrição e fase de desenvolvimento
- Aviso visual com badge de cor (indigo)
- Reutilizável em qualquer página demonstrativa

**Props:**
```ts
interface CardEmConstrucaoProps {
  titulo: string;
  descricao: string;
  fase?: string; // default: "Fase 2"
}
```

**Uso:**
```tsx
import CardEmConstrucao from "@/components/CardEmConstrucao";

<CardEmConstrucao
  titulo="Mapa de Localização"
  descricao="Visualize a localização em tempo real de pessoas vinculadas..."
  fase="Fase 5"
/>
```

### 3. `AvisoAguardandoLiberacao` (components/AvisoAguardandoLiberacao.tsx)

**Propósito:** Aviso de "aguardando liberação" (RN-PERM-005) — exibido quando a
conta autenticada ainda não tem uma permissão específica (perfil/vínculos/mapa)
habilitada por um admin.

**Features:**
- Cartão de destaque em amarelo (`yellow-50`/`yellow-950` claro/escuro), ícone
  `Clock` (lucide-react)
- Mensagem nomeando a funcionalidade bloqueada e explicando que um admin fará a
  revisão
- Navegação preservada: link para voltar à página inicial (usuário nunca fica
  "preso")
- Client Component (`"use client"`), sem chamadas a Server Actions

**Props:**
```ts
interface AvisoAguardandoLiberacaoProps {
  funcionalidade: string; // ex: "Mapa", "Pessoas vinculadas", "Meu perfil"
}
```

**Uso:**
```tsx
import AvisoAguardandoLiberacao from "@/components/AvisoAguardandoLiberacao";

<AvisoAguardandoLiberacao funcionalidade="Mapa" />
```

### 4. `PermissaoToggle` (interno de `app/configuracoes/page.tsx`)

**Propósito:** Painel admin de gerenciamento de permissões (Fase 2) — toggle
individual de uma permissão (perfil/vínculos/mapa) de uma conta pendente.

**Features:**
- Componente de servidor interno (não exportado, não reutilizável fora desta
  página) — renderizado dentro do loop de contas pendentes em
  `ConfiguracoesPage`
- Cada instância é um `<form>` com Server Action inline (`"use server"`) que
  chama `atualizarPermissao(contaId, funcionalidade, novoEstado)`
- Botão alterna cor/rótulo conforme estado atual (`habilitada` → vermelho
  "Desabilitar"; `!habilitada` → verde "Habilitar")
- Autorização de admin já verificada antes, na própria `ConfiguracoesPage`
  (`session.user.papel !== "admin"`), e novamente no servidor dentro da Server
  Action (defesa em profundidade)

**Props:**
```ts
{
  contaId: number;
  funcionalidade: Funcionalidade; // "perfil" | "vinculos" | "mapa"
  habilitada: boolean;
}
```

**Uso:** Apenas interno a `app/configuracoes/page.tsx`, dentro do mapeamento
de `contasPendentes` retornado por `listarContasPendentes()`.

### 5. `RequerLogin` (components/RequerLogin.tsx)

**Propósito:** Prompt de login (RN-AUTH-008) — exibido no lugar de qualquer
conteúdo quando um visitante sem sessão acessa Mapa, Pessoas vinculadas, Meu
Perfil ou Configurações. Substitui o shell demonstrativo que essas telas
mostravam para visitante anônimo na Fase 1 (RN-PERM-004, revogada).

**Features:**
- Server Component, mesmo padrão visual de `AvisoAguardandoLiberacao`
  (cartão centralizado, ícone, texto, ação)
- Form inline com Server Action (`"use server"`) chamando `signIn("google")`
  — mesmo padrão já usado em `app/page.tsx`

**Props:**
```ts
interface RequerLoginProps {
  funcionalidade: string; // ex: "Mapa", "Pessoas Vinculadas", "Meu perfil"
}
```

**Uso:**
```tsx
import RequerLogin from "@/components/RequerLogin";

<RequerLogin funcionalidade="Mapa" />
```

### 6. `PerfilForm` (components/PerfilForm.tsx)

**Propósito:** Formulário real de edição de perfil (Fase 3, PBI 04) —
nome de exibição, apelido e avatar, todos opcionais (RN-PERFIL-001 a 005).

**Features:**
- Client Component (`"use client"`), `useTransition` para chamar a Server
  Action `atualizarPerfil` sem bloquear a UI
- Campos de texto controlados com `aria-invalid`/`aria-describedby` ligados
  a mensagens de erro por campo
- Email da conta Google exibido em cartão somente leitura, explicitamente
  identificado como não editável (RN-PERFIL-002)
- Seletor de avatar: `role="radiogroup"` com um `role="radio"` por opção
  (10 avatares fixos, `lib/perfil/avatares.ts`, ícones `lucide-react`),
  alternável (clicar no já selecionado desmarca)
- Mensagem de sucesso (ícone `CheckCircle2`) e erro geral (`erroGeral`)
  distintos dos erros por campo

**Props:**
```ts
interface PerfilFormProps {
  valoresIniciais: {
    nomeExibicao: string | null;
    apelido: string | null;
    avatarSlug: string | null;
  };
  email: string;
}
```

**Uso:**
```tsx
import PerfilForm from "@/components/PerfilForm";

<PerfilForm
  email={session.user.email}
  valoresIniciais={{ nomeExibicao: perfil?.nome_exibicao ?? null, apelido: perfil?.apelido ?? null, avatarSlug: perfil?.avatar_slug ?? null }}
/>
```

## Layouts e padrões

### Página com seção centralizada

Padrão usado em home e 404:

```tsx
<main className="flex flex-col min-h-screen">
  <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
    <div className="max-w-2xl w-full">
      {/* conteúdo */}
    </div>
  </section>
</main>
```

Vantagens:
- Altura mínima = tela cheia
- Conteúdo centralizado verticalmente
- Responsivo em mobile (`px-4`) e desktop (`max-w-2xl`)

### Página com shell demonstrativo

Padrão usado em Mapa e Pessoas, **só depois de autenticado e com permissão**
(sem sessão, a rota mostra `RequerLogin`, não este shell — RN-AUTH-008):

```tsx
<main className="flex flex-col min-h-screen">
  <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
    <div className="max-w-2xl w-full">
      <h1>Título</h1>
      <CardEmConstrucao {...props} />
    </div>
  </section>
</main>
```

### Tela de login em duas colunas (home, Fase 3)

Padrão usado só em `app/page.tsx` (T-01), a pedido explícito do usuário —
layout de marca (`grid lg:grid-cols-2`, empilha em mobile), usando somente
os tokens de cor já definidos em `app/globals.css` (nenhuma cor nova):

```tsx
<div className="min-h-screen grid lg:grid-cols-2">
  <section className="bg-muted text-foreground ...">{/* painel de marca */}</section>
  <section className="bg-background ...">{/* cartão de login/autenticação */}</section>
</div>
```

O `Header` não é renderizado nesta rota (ver componente `Header` acima).

## Acessibilidade

### Contraste

- **Texto em fundo claro:** slate-900 sobre branco (21:1 — AAA)
- **Acento:** indigo-600 sobre branco (5.5:1 — AA para small text, AAA para large)
- **Texto em acento:** branco sobre indigo-600 (5.5:1 — AA+)

Testado com https://webaim.org/resources/contrastchecker/

### Foco visível

- Todos os links e botões usam `:focus-visible` com `outline-2 outline-accent`
- Ordem de tabulação segue fluxo do DOM (nenhuma reordenação CSS)

### Semântica

- Usar tags semânticas: `<header>`, `<main>`, `<section>`, `<nav>`, `<footer>`
- Todos os links internos usam `<Link>` do Next.js (não `<a>` nativo)
- Botões desabilitados recebem `disabled` e `cursor-not-allowed`

### ARIA

- Nenhum ARIA label necessário em Fase 1 (shells demonstrativos)
- A partir da Fase 2, adicionar `aria-label` em ícones isolados (ex.: Header)
- Usar `aria-current="page"` em links de navegação quando apropriado

### Mobile

- Tamanho mínimo de toque: 44x44px (Tailwind `px-6 py-3` atende)
- Viewport: `<meta name="viewport" content="width=device-width, initial-scale=1" />`
  (automaticamente adicionado pelo Next.js)
- Testado em iPhone 12/14 e Pixel 6/8

## Próximos componentes (Fase 4+)

- `Button` (shadcn/ui) com variants (primary, secondary, destructive)
- `Input` (shadcn/ui) com validation
- `Dialog` (shadcn/ui) para modais
- `Badge` (shadcn/ui) para status de vínculos
- `NotificationToast` (custom ou shadcn/ui Sonner) para mensagens

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (design system inicial, Header e
  CardEmConstrucao).
- 2026-12-25 — Fase 2: documentados `AvisoAguardandoLiberacao` (aviso de
  permissão pendente, RN-PERM-005) e `PermissaoToggle` (painel admin de
  permissões em `app/configuracoes/page.tsx`).
- 2026-12-26 — Fase 3: novos componentes `RequerLogin` (RN-AUTH-008) e
  `PerfilForm` (seletor de avatar + formulário real de perfil); `Header`
  passa a se ocultar na rota `/`; tela inicial (T-01) redesenhada como login
  em duas colunas, usando apenas tokens de cor já existentes.
- 2026-12-26 — Correção pós-primeiro-login real: `Header` ganhou a prop
  `temSessao` (calculada em `layout.tsx` via `auth()`) — ocultar o
  cabeçalho em `/` só deveria valer para visitante sem sessão; usuário
  autenticado tinha ficado sem nenhum link de navegação na home.
