import {
  Home,
  TreePine,
  Star,
  Sun,
  Moon,
  Flower2,
  Mountain,
  Heart,
  Bird,
  Compass,
  type LucideIcon,
} from "lucide-react";

export interface Avatar {
  slug: string;
  rotulo: string;
  icone: LucideIcon;
}

/**
 * Catálogo de 10 avatares neutros (AV01-AV10), um ícone cada, com rótulo
 * para alt text/aria-label. Sugestão do prompt mestre do projeto: casa,
 * árvore, estrela, sol, lua, flor, montanha, coração, pássaro, bússola.
 */
export const AVATARES: Avatar[] = [
  { slug: "AV01", rotulo: "Casa", icone: Home },
  { slug: "AV02", rotulo: "Árvore", icone: TreePine },
  { slug: "AV03", rotulo: "Estrela", icone: Star },
  { slug: "AV04", rotulo: "Sol", icone: Sun },
  { slug: "AV05", rotulo: "Lua", icone: Moon },
  { slug: "AV06", rotulo: "Flor", icone: Flower2 },
  { slug: "AV07", rotulo: "Montanha", icone: Mountain },
  { slug: "AV08", rotulo: "Coração", icone: Heart },
  { slug: "AV09", rotulo: "Pássaro", icone: Bird },
  { slug: "AV10", rotulo: "Bússola", icone: Compass },
];

export const AVATAR_SLUGS = AVATARES.map((a) => a.slug);

export function obterAvatar(slug: string | null | undefined): Avatar | undefined {
  return AVATARES.find((a) => a.slug === slug);
}
