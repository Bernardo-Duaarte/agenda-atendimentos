import { prisma } from "@/lib/prisma";
import { exigirSessao } from "@/lib/sessao";
import { criarAtendimento } from "../acoes";
import { FormularioAtendimento } from "../formulario";
import { Cartao, Titulo } from "@/components/ui";
import { janelaComDescricao } from "@/lib/janela";
import { hojeEmSaoPaulo } from "@/lib/agenda-consulta";
import { paraInputDate, paraInputTime } from "@/lib/tempo";
import { paraCampoReal } from "@/lib/dinheiro";

export default async function NovoAtendimento(props: PageProps<"/agenda/novo">) {
  await exigirSessao();

  const { d, cliente, copiar } = await props.searchParams;
  const dia = typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : hojeEmSaoPaulo();

  /**
   * "Duplicar" na ficha de um atendimento manda para cá com o id dele.
   *
   * Busca o original agora e copia os campos; nada do que é só daquele
   * atendimento vem junto — nem os pagamentos, nem o status, nem o lembrete
   * já enviado. O que nasce aqui é um atendimento novo que por acaso começa
   * com os mesmos valores.
   */
  const original =
    typeof copiar === "string" && copiar
      ? await prisma.agendamento.findUnique({
          where: { id: copiar },
          include: { cliente: { select: { nome: true } } },
        })
      : null;

  const [clientes, servicos, { janela, descricao }, profissionais] = await Promise.all([
    prisma.cliente.findMany({
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, telefone: true, enderecoPadrao: true },
    }),
    prisma.servico.findMany({
      where: { ativo: true },
      orderBy: { nome: "asc" },
      select: {
        id: true, nome: true, precoCentavos: true, duracaoMin: true,
        percentualSinal: true, sinalFixoCentavos: true,
        acrescimoDomicilioCentavos: true, acrescimoForaHorarioCentavos: true,
        exigeProfissional: true,
      },
    }),
    janelaComDescricao(),
    prisma.profissional.findMany({
      where: { ativo: true },
      orderBy: { precoCentavos: "asc" },
      select: { id: true, nome: true, precoCentavos: true, repasseCentavos: true },
    }),
  ]);

  return (
    <>
      <Titulo>{original ? "Duplicar atendimento" : "Marcar atendimento"}</Titulo>

      {original && (
        <Cartao className="mb-5 p-4">
          <p className="text-sm text-texto-suave">
            Copiado do atendimento de{" "}
            <strong className="font-medium text-texto">{original.cliente.nome}</strong>. Mude o que
            for diferente — o horário, quase sempre — e salve. O original continua como está.
          </p>
        </Cartao>
      )}

      <FormularioAtendimento
        acao={criarAtendimento}
        clientes={clientes}
        servicos={servicos.map((s) => ({
          id: s.id,
          nome: s.nome,
          duracaoMin: s.duracaoMin,
          percentualSinal: s.percentualSinal,
          sinalFixoCentavos: s.sinalFixoCentavos,
          precoCentavos: s.precoCentavos,
          acrescimoDomicilioCentavos: s.acrescimoDomicilioCentavos,
          acrescimoForaHorarioCentavos: s.acrescimoForaHorarioCentavos,
          exigeProfissional: s.exigeProfissional,
        }))}
        copia={
          original
            ? {
                clienteId: original.clienteId,
                servicoId: original.servicoId,
                data: paraInputDate(original.inicio),
                hora: paraInputTime(original.inicio),
                local: original.local,
                endereco: original.endereco,
                deslocamentoIdaMin: original.deslocamentoIdaMin,
                deslocamentoVoltaMin: original.deslocamentoVoltaMin,
                taxaReais: paraCampoReal(original.taxaDeslocamentoCentavos),
                precoReais: paraCampoReal(original.precoCentavos),
                sinalReais: paraCampoReal(original.sinalCentavos),
                distanciaMetros: original.distanciaMetros,
                profissionalId: original.profissionalId,
                observacoes: original.observacoes,
              }
            : undefined
        }
        // Só para o campo de data já vir preenchido com o dia que estava sendo
        // olhado na agenda; o resto do formulário nasce em branco.
        dataInicial={dia}
        // Confere contra a lista: um id inventado na URL não deve virar uma
        // escolha fantasma que o seletor não consegue mostrar.
        clienteInicial={
          typeof cliente === "string" && clientes.some((c) => c.id === cliente)
            ? cliente
            : undefined
        }
        profissionais={profissionais}
        janela={janela}
        descricaoJanela={descricao}
      />
    </>
  );
}
