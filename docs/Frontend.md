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

**Propósito:** Navbar sticky em topo de todas as páginas.

**Features:**
- Logo com ícone MapPin
- Links de navegação demonstrativa (Mapa, Pessoas, Perfil, Config)
- Responsivo: esconde texto em mobile, mantém ícone
- Contraste suficiente para acessibilidade (slate-900 em fundo branco)

**Props:** Nenhuma. Renderiza estaticamente.

**Uso:**
```tsx
import Header from "@/components/Header";
// No layout.tsx
<Header />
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

Padrão usado em Mapa, Pessoas, Perfil, Configurações:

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

## Próximos componentes (Fase 2+)

- `Button` (shadcn/ui) com variants (primary, secondary, destructive)
- `Input` (shadcn/ui) com validation
- `Dialog` (shadcn/ui) para modais
- `Avatar` (custom) com suporte a 10 avatares pré-definidos (Fase 3)
- `Badge` (shadcn/ui) para status de vínculos
- `NotificationToast` (custom ou shadcn/ui Sonner) para mensagens

## Histórico

- 2026-12-25 — Criação do documento na Fase 1 (design system inicial, Header e
  CardEmConstrucao).
- 2026-12-25 — Fase 2: documentados `AvisoAguardandoLiberacao` (aviso de
  permissão pendente, RN-PERM-005) e `PermissaoToggle` (painel admin de
  permissões em `app/configuracoes/page.tsx`).
