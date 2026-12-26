interface CardEmConstrucaoProps {
  titulo: string;
  descricao: string;
  fase?: string;
}

export default function CardEmConstrucao({
  titulo,
  descricao,
  fase = "Fase 2",
}: CardEmConstrucaoProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-8 text-center">
      <h2 className="text-2xl font-semibold mb-4">{titulo}</h2>
      <p className="text-muted-foreground mb-4">{descricao}</p>
      <div className="inline-block rounded-full bg-accent/10 px-4 py-2 text-sm font-medium text-accent">
        {fase}
      </div>
    </div>
  );
}
