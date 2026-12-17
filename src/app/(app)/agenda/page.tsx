import Link from "next/link";
import { exigirSessao } from "@/lib/sessao";
import {
  deslocarDia,
  hojeEmSaoPaulo,
  profissionaisDaAgenda,
  resumoDoDia,
} from "@/lib/agenda-consulta";
import { dataLonga, hora, janelaOcupada } from "@/lib/tempo";
import { formatarReal } from "@/lib/dinheiro";
import {
  COR_VOCE,
  coresDaEquipe,
  corDe,
  filtroIgual,
  filtroParaUrl,
  lerFiltroPessoa,
  passaNoFiltro,
  primeiroNome,
  type FiltroPessoa,
} from "@/lib/pessoas";
import { BotaoLink, Cartao, Etiqueta, EtiquetaPessoa, EtiquetaStatus, Vazio } from "@/components/ui";
import { SeletorDeDia } from "./seletor-de-dia";
import { excluirBloqueio } from "./acoes-bloqueio";

/** Um botão do filtro de quem atende. Link, e não botão: o estado é a URL. */
function Chip({
  href,
  ativo,
  cor,
  children,
}: {
  href: string;
  ativo: boolean;
  /** Classe da cor da pessoa. Ausente nos filtros que não são de uma pessoa. */
  cor?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={ativo ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition ${
        ativo
          ? "border-acao bg-acao text-acao-texto"
          : "border-borda text-texto-suave hover:bg-superficie-suave"
      }`}
    >
      {cor && (
        // Escolhido, o próprio botão já está pintado da cor de ação: o ponto
        // na cor da pessoa sumiria dentro dele.
        <span className={`h-1.5 w-1.5 rounded-full ${ativo ? "bg-acao-texto" : cor}`} aria-hidden />
      )}
      {children}
    </Link>
  );
}

export default async function PaginaAgenda(props: PageProps<"/agenda">) {
  await exigirSessao();

  const { d, p } = await props.searchParams;
  const hoje = hojeEmSaoPaulo();
  const dia = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : hoje;

  const [
    {
      atendimentos,
      seuNome,
      bloqueios,
      choquesBloqueio,
      conflitos,
      compromissosPessoais,
      erroCalendarioPessoal,
      choquesPessoais,
    },
    profissionais,
  ] = await Promise.all([resumoDoDia(dia), profissionaisDaAgenda()]);

  const cores = coresDaEquipe(profissionais);
  const nomes = new Map(profissionais.map((x) => [x.id, primeiroNome(x.nome)]));
  const filtro = lerFiltroPessoa(
    p,
    profissionais.map((x) => x.id),
  );

  const visiveis = atendimentos.filter((a) => passaNoFiltro(a.profissionalId, filtro));
  const contados = visiveis.filter((a) => a.status !== "CANCELADO");
  const total = contados.length;
  const previsto = contados.reduce((t, a) => t + a.precoCentavos + a.taxaDeslocamentoCentavos, 0);

  /**
   * O nome só aparece quando há mais de uma pessoa no dia.
   *
   * Num dia inteiro seu, repetir "Gabrielle" em doze linhas não informa nada —
   * é a cor sozinha que basta. Assim que entra uma parceira, TODAS as linhas
   * ganham o nome, inclusive as suas: aí a distinção passa a importar.
   *
   * Olha o dia inteiro, e não o que está filtrado: filtrar para "equipe" não
   * pode apagar justamente o nome de quem ficou na tela.
   */
  const temEquipe = atendimentos.some((a) => a.profissionalId !== null);

  /** Um endereço preservando o dia e trocando só o filtro. */
  const linkFiltro = (f: FiltroPessoa) => {
    const valor = filtroParaUrl(f);
    const partes = [`d=${dia}`, valor ? `p=${valor}` : null].filter(Boolean);
    return `/agenda?${partes.join("&")}`;
  };

  const ativas = profissionais.filter((x) => x.ativo);
  const detalhando = filtro !== "todos" && filtro !== "eu";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-texto first-letter:uppercase">
            {dataLonga(new Date(`${dia}T12:00:00Z`))}
          </h1>
          <p className="mt-0.5 text-sm text-texto-fraco">
            {total === 0
              ? "Nenhum atendimento"
              : `${total} atendimento${total > 1 ? "s" : ""} · ${formatarReal(previsto)}`}
            {dia === hoje && " · hoje"}
          </p>
        </div>
        <BotaoLink href="/agenda/novo">Marcar atendimento</BotaoLink>
      </div>

      <nav className="mb-5 flex flex-wrap items-center gap-2">
        <Link
          href={`/agenda?d=${deslocarDia(dia, -1)}`}
          className="rounded-lg border border-borda px-3 py-1.5 text-sm font-medium text-texto-suave transition hover:bg-superficie-suave"
        >
          ← Dia anterior
        </Link>
        {dia !== hoje && (
          <Link
            href="/agenda"
            className="rounded-lg border border-borda px-3 py-1.5 text-sm font-medium text-marca transition hover:bg-superficie-suave"
          >
            Hoje
          </Link>
        )}
        <Link
          href={`/agenda?d=${deslocarDia(dia, 1)}`}
          className="rounded-lg border border-borda px-3 py-1.5 text-sm font-medium text-texto-suave transition hover:bg-superficie-suave"
        >
          Próximo dia →
        </Link>

        <Link
          href={`/agenda/mes?m=${dia.slice(0, 7)}`}
          className="rounded-lg border border-borda px-3 py-1.5 text-sm font-medium text-marca transition hover:bg-superficie-suave"
        >
          Ver o mês
        </Link>

        <Link
          href={`/agenda/bloquear?d=${dia}`}
          className="rounded-lg border border-borda px-3 py-1.5 text-sm font-medium text-texto-suave transition hover:bg-superficie-suave"
        >
          Bloquear horário
        </Link>

        <div className="ml-auto">
          <SeletorDeDia dia={dia} />
        </div>
      </nav>

      {/*
        O filtro só existe quando há com quem dividir o dia. Numa agenda de uma
        pessoa só ele seria uma fileira de botões que não muda nada.
      */}
      {ativas.length > 0 && (
        <nav
          aria-label="Filtrar por quem atende"
          className="mb-5 flex flex-wrap items-center gap-2"
        >
          <span className="mr-1 text-xs font-medium uppercase tracking-wide text-texto-fraco">
            Mostrar
          </span>
          <Chip href={linkFiltro("todos")} ativo={filtroIgual(filtro, "todos")}>
            Todos
          </Chip>
          <Chip href={linkFiltro("eu")} ativo={filtroIgual(filtro, "eu")} cor={COR_VOCE}>
            {primeiroNome(seuNome)}
          </Chip>
          <Chip href={linkFiltro("equipe")} ativo={filtroIgual(filtro, "equipe")}>
            Equipe
          </Chip>

          {/* As parceiras uma a uma só depois de pedir "Equipe": antes disso
              seriam seis botões para uma escolha que quase sempre é "todos". */}
          {detalhando &&
            ativas.map((x) => (
              <Chip
                key={x.id}
                href={linkFiltro({ profissionalId: x.id })}
                ativo={filtroIgual(filtro, { profissionalId: x.id })}
                cor={corDe(x.id, cores)}
              >
                {primeiroNome(x.nome)}
              </Chip>
            ))}
        </nav>
      )}

      {bloqueios.length > 0 && (
        <Cartao className="mb-5 p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-texto-fraco">
            Bloqueado
          </h2>
          <ul className="space-y-1.5 text-sm">
            {bloqueios.map((b) => (
              <li key={b.id} className="flex items-center gap-3">
                <span className="w-24 shrink-0 font-mono text-xs text-texto-fraco">
                  {b.diaInteiro ? "dia inteiro" : `${hora(b.inicio)}–${hora(b.fim)}`}
                </span>
                <span className="min-w-0 flex-1 truncate text-texto-suave">
                  {b.motivo?.trim() || "Sem motivo anotado"}
                </span>
                <form action={excluirBloqueio}>
                  <input type="hidden" name="id" value={b.id} />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-texto-fraco transition hover:bg-superficie-suave hover:text-perigo"
                  >
                    Liberar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {compromissosPessoais.length > 0 && (
        <Cartao className="mb-5 p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-texto-fraco">
            Da sua agenda pessoal
          </h2>
          <ul className="space-y-1 text-sm">
            {compromissosPessoais.map((c) => (
              <li key={c.id} className="flex gap-3">
                <span className="w-24 shrink-0 font-mono text-xs text-texto-fraco">
                  {c.diaInteiro ? "dia inteiro" : `${hora(c.inicio)}–${hora(c.fim)}`}
                </span>
                <span className="min-w-0 flex-1 truncate text-texto-suave">{c.titulo}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}

      {erroCalendarioPessoal && (
        <Cartao className="mb-5 border-atencao-fundo p-4">
          <p className="text-sm text-atencao-texto">
            Sua agenda pessoal não pôde ser lida: {erroCalendarioPessoal}
          </p>
        </Cartao>
      )}

      {visiveis.length === 0 ? (
        atendimentos.length > 0 ? (
          <Vazio
            titulo="Nada com esse filtro"
            descricao={`O dia tem ${atendimentos.length} atendimento${atendimentos.length > 1 ? "s" : ""}, mas nenhum de quem você escolheu ver.`}
            acao={
              <BotaoLink href={linkFiltro("todos")} variante="secundario">
                Ver o dia inteiro
              </BotaoLink>
            }
          />
        ) : (
          <Vazio
            titulo="Dia livre"
            descricao="Nenhum atendimento marcado para este dia."
            acao={<BotaoLink href={`/agenda/novo?d=${dia}`}>Marcar atendimento</BotaoLink>}
          />
        )
      ) : (
        <Cartao className="divide-y divide-borda-suave">
          {visiveis.map((a) => {
            const janela = janelaOcupada(a);
            const temTransito = a.deslocamentoIdaMin > 0 || a.deslocamentoVoltaMin > 0;
            const riscado = a.status === "CANCELADO";
            const cor = corDe(a.profissionalId, cores);
            const quem = a.profissionalId ? (nomes.get(a.profissionalId) ?? "parceira") : primeiroNome(seuNome);

            return (
              <Link
                key={a.id}
                href={`/agenda/${a.id}`}
                className="flex gap-4 px-5 py-4 transition hover:bg-superficie-suave"
              >
                {/* A faixa é o que se lê descendo a coluna; o nome, ao lado,
                    é o que diz de quem é. Uma sem a outra não serve. */}
                <span className={`w-1 shrink-0 rounded-full ${cor} ${riscado ? "opacity-40" : ""}`} aria-hidden />

                <div className="w-16 shrink-0 text-right">
                  <p className={`font-mono text-base font-semibold ${riscado ? "text-texto-fraco line-through" : "text-texto"}`}>
                    {hora(a.inicio)}
                  </p>
                  <p className="font-mono text-xs text-texto-fraco">{hora(a.fim)}</p>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`font-medium ${riscado ? "text-texto-fraco line-through" : "text-texto"}`}>
                      {a.cliente.nome}
                    </span>
                    <EtiquetaStatus status={a.status} />
                    {temEquipe && <EtiquetaPessoa nome={quem} cor={cor} />}
                    {a.local === "DOMICILIO" && <Etiqueta>domicílio</Etiqueta>}
                    {conflitos.has(a.id) && <Etiqueta tom="alerta">choca com outro</Etiqueta>}
                    {choquesPessoais.has(a.id) && <Etiqueta tom="alerta">agenda pessoal</Etiqueta>}
                    {choquesBloqueio.has(a.id) && <Etiqueta tom="alerta">horário bloqueado</Etiqueta>}
                  </div>
                  <p className="mt-0.5 truncate text-sm text-texto-fraco">
                    {a.servico.nome}
                    {temTransito && ` · ocupa ${hora(janela.de)}–${hora(janela.ate)} com trânsito`}
                  </p>
                  {conflitos.has(a.id) && (
                    <p className="mt-0.5 text-sm text-atencao-texto">
                      Mesmo horário de {conflitos.get(a.id)!.join(", ")} — quem pagar o sinal fica
                    </p>
                  )}
                  {choquesPessoais.has(a.id) && (
                    <p className="mt-0.5 text-sm text-atencao-texto">
                      Em cima de {choquesPessoais.get(a.id)!.join(", ")}, da sua agenda pessoal
                    </p>
                  )}
                  {choquesBloqueio.has(a.id) && (
                    <p className="mt-0.5 text-sm text-atencao-texto">
                      Em cima de um bloqueio seu: {choquesBloqueio.get(a.id)!.join(", ")}
                    </p>
                  )}
                </div>

                <p className="shrink-0 text-sm font-medium text-texto-suave">
                  {formatarReal(a.precoCentavos + a.taxaDeslocamentoCentavos)}
                </p>
              </Link>
            );
          })}
        </Cartao>
      )}
    </>
  );
}
