import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 py-16">
      <div className="text-center space-y-6 max-w-md">
        <h1 className="text-6xl font-bold text-accent">404</h1>
        <h2 className="text-2xl sm:text-3xl font-semibold">
          Página não encontrada
        </h2>
        <p className="text-muted-foreground text-lg">
          Desculpe, não conseguimos encontrar a página que você estava
          procurando.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-lg bg-accent text-white px-8 py-3 font-semibold hover:bg-accent/90 transition-colors"
        >
          Voltar para Home
        </Link>
      </div>
    </div>
  );
}
