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

**Propósito:** Barra de identidade, fixa no topo, exibida **somente quando há
sessão** (ADR-012) — `app/layout.tsx` decide isso num único ponto: com sessão,
renderiza `<Header/>` (que por sua vez renderiza `<Sidebar/>` dentro de si,
ambos posicionados com `fixed`); sem sessão, renderiza `children` puro — nem
Header nem Sidebar aparecem na tela de login (`/`, T-01) nem nos prompts
`RequerLogin`. Isso substitui o mecanismo anterior (ocultar por
`pathname === "/"`), que exigia uma prop `temSessao` e ainda deixava o usuário
autenticado sem navegação na home antes da correção pós-produção da Fase 3.

**Features:**
- Botão de menu (hamburger, só em mobile, `md:hidden`) que abre/fecha o
  `Sidebar` — o estado (`mobileOpen`) vive aqui e é passado como prop
- Logo com ícone MapPin, sempre linkando para `/visao-geral` (T-06) —
  "sempre que clicar no ícone CírculoApp, direciona para a Visão Geral"
- Identidade do usuário: avatar escolhido (ícone de `lib/perfil/avatares.ts`,
  ou inicial do nome se nenhum avatar foi salvo), nome de exibição/apelido/
  nome da conta Google (nessa ordem de prioridade), email, papel
  ("Administrador"/"Usuário") — dados reais vindos de `session.user` +
  `obterPerfil()`, buscados uma vez em `layout.tsx` e passados como props
- Botão "Sair", sempre visível para qualquer usuário autenticado em qualquer
  tela — usa a Server Action `sairAction` (`lib/actions/auth.ts`) como
  `action` do `<form>`, porque `Header` é Client Component e não pode declarar
  uma closure `"use server"` inline
- Responsivo: esconde texto/nome em telas pequenas, mantém ícones

**Props:**
```ts
interface HeaderProps {
  nome: string;
  email: string;
  papel: "usuario" | "admin";
  avatarSlug: string | null;
  convitesPendentes: number; // Fase 4 — repassado ao Sidebar (badge de "Pessoas")
  permissoes: { perfil: boolean; vinculos: boolean; mapa: boolean }; // RN-PERM-009 — repassado ao Sidebar
}
```

**Uso:**
```tsx
import Header from "@/components/Header";
import { auth } from "@/auth";
import { obterPerfil } from "@/lib/actions/perfil";
import { contarConvitesPendentes } from "@/lib/actions/vinculos";
import { listarPermissoes } from "@/lib/auth/permissoes";
// No layout.tsx (Server Component)
const session = await auth();
const [perfil, convitesPendentes, permissoes] = session?.user
  ? await Promise.all([
      obterPerfil(),
      contarConvitesPendentes(),
      listarPermissoes(session.user.contaId),
    ])
  : [null, 0, []];
{session?.user && (
  <Header
    nome={perfil?.nome_exibicao || perfil?.apelido || session.user.name || session.user.email || "Conta"}
    email={session.user.email ?? ""}
    papel={session.user.papel}
    avatarSlug={perfil?.avatar_slug ?? null}
    convitesPendentes={convitesPendentes}
    permissoes={permissoesMenu} // derivado de `permissoes`, ver RN-PERM-009
  />
)}
```

### 1b. `Sidebar` (components/Sidebar.tsx)

**Propósito:** Menu lateral de navegação entre funcionalidades (Visão Geral,
Mapa, Pessoas, Perfil, Configurações), renderizado por dentro de `Header`
(que detém o estado de abrir/fechar no mobile) — ver ADR-012.

**Features:**
- Client Component (`usePathname()` para destacar o item ativo,
  `aria-current="page"`)
- Desktop (`md:` e acima): coluna fixa sempre visível (`fixed ... md:block`,
  largura `w-60`)
- Mobile: painel deslizante em overlay, só renderizado quando `mobileOpen`
  é verdadeiro; clicar num link ou no fundo fecha o menu (`onNavigate`)
- Self-contained: não gerencia sozinho o estado de abertura (isso é do
  `Header`, que é quem tem o botão hamburger), mas toda a apresentação do
  menu (desktop vs. mobile) é decidida dentro do próprio componente
- Badge (Fase 4): quando `convitesPendentes > 0`, mostra um indicador
  numérico arredondado ao lado do rótulo "Pessoas" (único item com badge);
  rótulo do link passa a ficar em `<span className="flex-1">` para o badge
  poder ficar alinhado ao final da linha
- Filtragem por permissão (RN-PERM-009, 2026-12-26): cada item (exceto
  "Visão Geral") declara qual permissão exige (`mapa`/`vinculos`/`perfil`,
  ou `admin` para "Configurações"); `itensVisiveis` filtra a lista contra as
  props `permissoes`/`isAdmin` antes de renderizar — uma conta sem a
  permissão correspondente simplesmente não vê o item no menu (continua
  vendo o aviso de "aguardando liberação" se acessar a URL direta).

**Props:**
```ts
interface SidebarProps {
  mobileOpen: boolean;
  onNavigate: () => void;
  convitesPendentes: number; // Fase 4 — badge ao lado de "Pessoas"
  permissoes: { perfil: boolean; vinculos: boolean; mapa: boolean }; // RN-PERM-009
  isAdmin: boolean; // RN-PERM-009 — exibe "Configurações"
}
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
individual de uma permissão (perfil/vínculos/mapa) de **qualquer conta**
(RN-PERM-008 — não só as pendentes).

**Features:**
- Componente de servidor interno (não exportado, não reutilizável fora desta
  página) — renderizado dentro do loop de **todas as contas** (RN-PERM-008,
  correção 2026-12-26: `ConfiguracoesPage` lista cada conta já logada ao menos
  uma vez, não só as pendentes) em `ConfiguracoesPage`
- Cada instância é um `<form>` com Server Action inline (`"use server"`) que
  chama `atualizarPermissao(contaId, funcionalidade, novoEstado)`
- Botão alterna cor/rótulo conforme estado atual (`habilitada` →
  `bg-destructive/80` "Desabilitar"; `!habilitada` → `bg-accent` "Habilitar")
  — usa os tokens de cor do design system (antes eram `bg-red-500`/
  `bg-green-500` hardcoded; padronizado em 2026-12-26)
- Autorização de admin já verificada antes, na própria `ConfiguracoesPage`
  (`session.user.papel !== "admin"`), e novamente no servidor dentro da Server
  Action (defesa em profundidade)
- Layout interno (2026-12-26): mudou de linha horizontal
  (`flex items-center justify-between`) para cartão vertical
  (`flex flex-col gap-2`, botão de largura total no final), para caber bem
  dentro do novo grid `sm:grid-cols-3` de permissões por conta em
  `ConfiguracoesPage` (antes era uma lista empilhada `space-y-3`)

**Props:**
```ts
{
  contaId: number;
  funcionalidade: Funcionalidade; // "perfil" | "vinculos" | "mapa"
  habilitada: boolean;
}
```

**Uso:** Apenas interno a `app/configuracoes/page.tsx`, dentro do mapeamento
de `contas` retornado por `listarTodasContas()` (renomeada de
`listarContasPendentes()` em 2026-12-26 — RN-PERM-008). Cada conta com alguma
permissão ainda desabilitada exibe um selo amarelo "Aguardando liberação" ao
lado do e-mail, mas a conta continua visível e gerenciável mesmo depois de
totalmente liberada.

### 4b. `ListaContasPermissoes` (components/configuracoes/ListaContasPermissoes.tsx)

**Propósito:** Busca por email + accordion (RN-PERM-010, 2026-12-26) para a
lista de contas de `ConfiguracoesPage` — pedido do usuário pensando em
quando o número de contas crescer.

**Features:**
- Client Component (`useState` para o texto de busca e o id expandido).
  `ConfiguracoesPage` continua Server Component: monta `conta.permissoes`
  em `PermissaoToggle` (Server Component com Server Action inline) por
  conta e passa o resultado já renderizado como `conteudo` (`ReactNode`)
  de cada item — o filtro/accordion no cliente só alterna visibilidade,
  nunca precisa reimportar nada de servidor.
- Campo de busca filtra a lista por email (case-insensitive, substring),
  com ícone `Search` (lucide-react) e mensagem própria ("Nenhuma conta
  encontrada para...") quando a busca não encontra nada — distinta da
  mensagem "Nenhuma conta cadastrada ainda." de `ConfiguracoesPage`
  (quando não há conta nenhuma no sistema).
- Cada conta é uma linha colapsada por padrão; clicar no cabeçalho (email +
  selo + metadados) expande/recolhe o grid de permissões daquela conta;
  expandir uma recolhe automaticamente a que estava aberta (um único
  `expandidoId`, não um `Set`). Ícone `ChevronRight`/`ChevronDown` indica o
  estado; `aria-expanded` no botão do cabeçalho.
- Puramente de UX/navegação — não muda nenhuma checagem de autorização
  (RN-PERM-002/008): os dados já chegam autorizados do servidor, o filtro
  roda só sobre o que já foi carregado.

**Props:**
```ts
{
  itens: Array<{
    id: number;
    email: string;
    criadoEm: string;
    pendente: boolean;
    conteudo: ReactNode; // grid de PermissaoToggle já renderizado
  }>;
}
```

**Uso:** Só dentro de `app/configuracoes/page.tsx`, substituindo o `.map()`
direto que existia antes sobre `contas`.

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
  (15 avatares fixos temáticos de papéis familiares — Pai, Mãe, Esposo,
  Esposa, Filho, Filha, Avô, Avó, Tio, Tia, Sobrinho, Sobrinha, Neto, Neta,
  Outros — `lib/perfil/avatares.ts`, ícones `lucide-react`), alternável
  (clicar no já selecionado desmarca)
- Campo "Nome de exibição" vem pré-preenchido com o nome real da conta
  Google (`session.user.name`) quando a conta ainda não tem perfil salvo
  (RN-PERFIL-006) — calculado em `app/perfil/page.tsx`, não no componente
- Mensagem de sucesso (ícone `CheckCircle2`) e erro geral (`erroGeral`)
  distintos dos erros por campo
- Organização de campos (2026-12-26): "Nome de exibição" e "Apelido" lado a
  lado em `grid gap-6 sm:grid-cols-2` (antes empilhados em blocos de largura
  cheia); grid do seletor de avatar ajustado para `grid-cols-3 gap-3
  sm:grid-cols-5` (melhor quebra em mobile com o catálogo de 15 opções)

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

### 8. `ConviteForm` (components/pessoas/ConviteForm.tsx)

**Propósito:** Formulário de convite por email (Fase 4, RN-VINCULO-005) — único
ponto interativo da tela de Pessoas que precisa de feedback inline sem
recarregar a página (os demais botões da tela usam Server Actions inline,
como `PermissaoToggle`).

**Features:**
- Client Component, mesmo padrão de `useTransition` + resultado estruturado
  `{sucesso, mensagem}` já usado por `PerfilForm`
- Campo de email controlado, `type="email"`, limpa o campo após sucesso
- Mensagem de erro/sucesso exibida abaixo do campo (`text-destructive` /
  `text-accent`)

**Props:** nenhuma (usa `enviarConvite` de `lib/actions/vinculos.ts`
diretamente; ator sempre vem da sessão do servidor).

### 9. Pessoas Vinculadas (app/pessoas/page.tsx) — T-03

**Propósito:** Tela real de vínculos (Fase 4), substituindo o shell
demonstrativo anterior.

**Conteúdo:**
- Cartão "Convidar alguém" com `ConviteForm`
- Grid `lg:grid-cols-2` com quatro cartões: convites recebidos (aceitar/
  recusar), convites enviados (status + solicitar novamente), "Quem me vê"
  (com revogar) e "Quem eu vejo"
- Cartão "Contas bloqueadas" (desbloquear) abaixo do grid
- Todos os botões de ação (aceitar, recusar, solicitar novamente, revogar,
  bloquear, desbloquear) são `<form action={async () => { "use server"; ... }}>`
  inline, mesmo padrão já estabelecido por `PermissaoToggle` — decisão
  deliberada de manter consistência com o padrão existente em vez de criar
  um novo mecanismo de exibição de erro por botão

**Acesso:** sem sessão → `RequerLogin`; sem permissão `vinculos` → `AvisoAguardandoLiberacao`; com permissão → tela completa.

## Layouts e padrões

### `<main>` único, dono do `layout.tsx` (ADR-012)

Desde a migração para o app-shell, `app/layout.tsx` é quem possui a única tag
`<main>` da árvore (envolvendo `{children}` com `pt-16 md:pl-60`, para
reservar o espaço do Header fixo e do Sidebar em desktop) **quando há
sessão**. Páginas e componentes que só renderizam nesse contexto (todo
conteúdo pós-login: shells de Mapa/Pessoas, `PerfilForm`, painel de
Configurações, `AvisoAguardandoLiberacao`, Visão Geral) usam `<div>` como raiz,
nunca `<main>` — caso contrário o HTML teria `<main>` aninhado. `RequerLogin`
é a exceção: só é renderizado quando **não** há sessão, portanto nunca fica
dentro do `<main>` do layout, e mantém sua própria tag `<main>` com layout de
tela cheia centralizado.

### Página com seção centralizada (sem sessão)

Padrão usado em home (ramo não autenticado) e 404 — únicos lugares onde não
há o `<main>` do layout em volta:

```tsx
<main className="flex flex-col min-h-screen">
  <section className="flex-1 flex flex-col items-center justify-center px-4 py-16">
    <div className="max-w-2xl w-full">
      {/* conteúdo */}
    </div>
  </section>
</main>
```

### Página de conteúdo pós-login (reduzindo espaço lateral)

Padrão usado em Mapa, Pessoas, Perfil, Configurações e Visão Geral — sempre
dentro do `<main>` do layout, por isso a raiz é `<div>`, com padding lateral
reduzido (`px-4 sm:px-6 py-8`, sem o `py-16`/`max-w-2xl` centralizado do
padrão anterior, que deixava faixas laterais muito grandes em telas largas
quando combinado com o Sidebar):

```tsx
<div className="px-4 py-8 sm:px-6">
  <div className="mx-auto max-w-4xl">
    <h1>Título</h1>
    <CardEmConstrucao {...props} />
  </div>
</div>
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
**Só visitante sem sessão chega a ver esta tela** — conta autenticada que
acessa `/` é redirecionada (`redirect("/visao-geral")`, Server Component) na
mesma função da página, antes de qualquer render; a correção veio de um
problema real visto em produção: sem o redirect, o usuário logado via o
`Header`/`Sidebar` do shell em volta desta mesma tela de marca/login,
duplicando o logo e mostrando informação já disponível no `Header`.

### 7. Visão Geral (app/visao-geral/page.tsx) — T-06

**Propósito:** Dashboard pós-login com indicadores reais (nunca simulados) da
conta — para onde o logo do `Header` sempre aponta.

**Conteúdo:**
- Cartão "Conta": email, papel (rótulo amigável), data de criação
- Cartão "Funcionalidades": status de perfil/vínculos/mapa via
  `listarPermissoes(contaId)` ("Habilitada" ou "Aguardando liberação")
- Cartão "Perfil": se já há `nome_exibicao`/`apelido`/`avatar_slug` salvos
- Cartão "Sistema" (só para `papel === "admin"`): contagens agregadas via
  `obterEstatisticasSistema()` (`lib/actions/permissoes.ts`) — total de
  contas, total com permissão pendente, total de admins. Nunca lista dados
  individuais de outra conta.

**Acesso:** sem sessão → `RequerLogin`; com sessão, qualquer papel — não é
uma das três funcionalidades com permissão individual (RN-PERM-001), é o
dashboard padrão pós-login.

### 10. `CompartilharLocalizacao` (components/mapa/CompartilharLocalizacao.tsx) — Fase 5

**Propósito:** Toggle "ligar/desligar" o próprio compartilhamento de
localização (RN-MAPA-001/004), com captura pelo navegador.

**Features:**
- Client Component. Ao ligar, chama `navigator.geolocation.watchPosition`
  (`enableHighAccuracy: true`) e envia a posição para
  `atualizarMinhaLocalizacao` com throttle de 10s (mesmo que o navegador
  dispare eventos mais frequentes) — evita sobrecarregar o servidor sem
  prometer mais precisão de "tempo real" do que isso.
- Ao desligar, chama `navigator.geolocation.clearWatch` e
  `pararCompartilhamento()` (RN-MAPA-004: apaga a posição salva).
- Se a conta já estava compartilhando ao carregar a página (prop
  `compartilhandoInicial`, vinda de `minhaLocalizacaoAtual()` no servidor),
  retoma a captura automaticamente — o consentimento no app já tinha sido
  dado antes, só falta a permissão do navegador continuar válida.
- Trata erro de permissão do navegador negada (`PERMISSION_DENIED`) com
  mensagem própria — distinto do consentimento dentro do app (RN-MAPA-003).
- Mostra "Última atualização: há X min" (honestidade sobre não ser
  rastreamento garantido em segundo plano — RN-PRIV-001).

**Props:**
```ts
{
  compartilhandoInicial: boolean;
  atualizadoEmInicial: string | null;
}
```

**Uso:** `app/mapa/page.tsx`, com os valores iniciais vindos de
`minhaLocalizacaoAtual()` (Server Action).

### 11. `MapaVinculosClient` → `MapaVinculos` (components/mapa/) — Fase 5

**Propósito:** Mapa com a última posição conhecida de cada pessoa com
vínculo ativo em que a conta é `observer` (RN-MAPA-002/005).

**Features:**
- `MapaVinculosClient` (Client Component) usa
  `next/dynamic(() => import("./MapaVinculos"), { ssr: false })` — Leaflet
  acessa `window`/`document` na importação do módulo, o que quebra em SSR;
  `ssr: false` só é permitido a partir de um Client Component, nunca
  diretamente de um Server Component como `app/mapa/page.tsx` (por isso o
  wrapper existe como arquivo separado).
- `MapaVinculos` (Leaflet + `react-leaflet`, só carregado no cliente):
  um `Marker` por pessoa, popup com nome + "última atualização"; ícone
  padrão do Leaflet apontado para URLs do CDN unpkg (bug conhecido do
  Leaflet com bundlers — ver `docs/Memoria.md`).
- Polling a cada 20s (`listarLocalizacoesVisiveis()`) enquanto a página
  estiver aberta — "tempo real" aqui é busca periódica, não WebSocket/SSE
  (ADR-016).
- Estado vazio: "Quando alguém com vínculo ativo compartilhar a localização
  com você, ela aparecerá aqui." quando a lista estiver vazia.

**Props:**
```ts
{
  pessoasIniciais: LocalizacaoPessoa[]; // de lib/actions/localizacao.ts
}
```

**Uso:** `app/mapa/page.tsx`, com os dados iniciais vindos de
`listarLocalizacoesVisiveis()` no servidor (evita tela vazia até o primeiro
poll do cliente).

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
- 2026-12-26 — ADR-012: `Header` reescrito (identidade do usuário + logout,
  perdeu os links de navegação e a prop `temSessao`); novo `Sidebar` (menu
  lateral, responsivo); novo dashboard Visão Geral (T-06); catálogo de
  avatares ampliado para 15 opções familiares; `PerfilForm` ganhou default de
  nome via conta Google; `PermissaoToggle` padronizado para tokens de cor;
  padrão de layout das páginas trocado de `<main>` próprio + `max-w-2xl`/
  `py-16` para `<div>` + `max-w-4xl`/`py-8` (menos espaço lateral, sem `<main>`
  aninhado dentro do novo `<main>` único de `layout.tsx`).
- 2026-12-26 — Correção pós-deploy: `app/page.tsx` (T-01) passa a
  redirecionar (`redirect("/visao-geral")`) conta já autenticada que acessa
  `/`, em vez de renderizar de novo a tela de marca/login dentro do shell —
  bug visto pelo usuário em produção (logo duplicado, tela redundante com a
  Visão Geral). Branch autenticado antigo (cartão "Bem-vindo(a) de volta" +
  Sair) removido de `app/page.tsx`, já coberto pelo `Header` em qualquer
  tela.
- 2026-12-26 — Correções pós-deploy a partir de bugs reportados pelo usuário
  testando em produção com duas contas Google: `Sidebar` ganhou filtragem por
  permissão (RN-PERM-009 — item do menu só aparece se a conta tem a
  permissão habilitada, exceto "Visão Geral"; "Configurações" só para admin),
  recebendo novas props `permissoes` e `isAdmin` via `Header` ←
  `app/layout.tsx`; `PermissaoToggle`/`ConfiguracoesPage` corrigidos para
  listar **todas** as contas (`listarTodasContas`, RN-PERM-008) em vez de só
  as pendentes, com selo "Aguardando liberação" por conta.
- 2026-12-26 — RN-PERM-010: novo `ListaContasPermissoes` (busca por email +
  accordion, uma conta expandida por vez) em `app/configuracoes/page.tsx`,
  a pedido do usuário pensando em telas com muitas contas.
- 2026-12-26 — Fase 5 (Mapa): novos `CompartilharLocalizacao` (toggle de
  compartilhamento) e `MapaVinculosClient`/`MapaVinculos` (Leaflet +
  OpenStreetMap, polling a cada 20s) em `components/mapa/`; `/mapa` deixa
  de ser shell.
# App nativo Android

O projeto `mobile/` usa Expo Router: `app/index.tsx` é o login Google;
`app/perfil.tsx` edita perfil/avatar e navega; `app/pessoas.tsx` gerencia
convites e vínculos direcionais; `app/mapa.tsx` mostra mapa OSM e posições
visíveis. O compartilhamento pede localização em primeiro e segundo plano;
Android exibe notificação persistente do serviço enquanto o envio está ativo.
A interrupção apaga a posição publicada. A tela do mapa atualiza por polling.

