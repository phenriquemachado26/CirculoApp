import {
  User,
  UserRound,
  Contact,
  Contact2,
  Baby,
  PersonStanding,
  Glasses,
  Crown,
  UserCircle,
  UserCircle2,
  CircleUser,
  CircleUserRound,
  UserRoundPlus,
  UserRoundCheck,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

export interface Avatar {
  slug: string;
  rotulo: string;
  icone: LucideIcon;
}

/**
 * Catálogo de 15 avatares voltados a papéis familiares (AV01-AV15), um ícone
 * cada, com rótulo para alt text/aria-label. Os ícones do lucide-react não
 * têm variantes por gênero/papel familiar — o rótulo é o identificador real
 * de cada avatar, o ícone é só um indicativo visual.
 */
export const AVATARES: Avatar[] = [
  { slug: "AV01", rotulo: "Pai", icone: User },
  { slug: "AV02", rotulo: "Mãe", icone: UserRound },
  { slug: "AV03", rotulo: "Esposo", icone: Contact },
  { slug: "AV04", rotulo: "Esposa", icone: Contact2 },
  { slug: "AV05", rotulo: "Filho", icone: Baby },
  { slug: "AV06", rotulo: "Filha", icone: PersonStanding },
  { slug: "AV07", rotulo: "Avô", icone: Glasses },
  { slug: "AV08", rotulo: "Avó", icone: Crown },
  { slug: "AV09", rotulo: "Tio", icone: UserCircle },
  { slug: "AV10", rotulo: "Tia", icone: UserCircle2 },
  { slug: "AV11", rotulo: "Sobrinho", icone: CircleUser },
  { slug: "AV12", rotulo: "Sobrinha", icone: CircleUserRound },
  { slug: "AV13", rotulo: "Neto", icone: UserRoundPlus },
  { slug: "AV14", rotulo: "Neta", icone: UserRoundCheck },
  { slug: "AV15", rotulo: "Outros", icone: UsersRound },
];

export const AVATAR_SLUGS = AVATARES.map((a) => a.slug);

export function obterAvatar(slug: string | null | undefined): Avatar | undefined {
  return AVATARES.find((a) => a.slug === slug);
}
