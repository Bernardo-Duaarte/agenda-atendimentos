/**
 * Quem atende cada atendimento: você ou uma parceira.
 *
 * No banco isso é um campo só — `Agendamento.profissionalId`, nulo quando é
 * você. Aqui ele vira as duas coisas que a tela precisa: uma cor estável e um
 * nome curto. Fica fora das telas porque a mesma resposta serve ao dia, ao mês
 * e ao que vier depois, e porque assim dá para testar sem subir servidor.
 */

/**
 * As cores, na ordem em que são entregues.
 *
 * Os valores moram no `globals.css` (`--pessoa-1`…`--pessoa-6`); aqui só os
 * nomes das classes, porque o Tailwind precisa da classe escrita por inteiro
 * no código para incluí-la no CSS final — montar `bg-pessoa-${n}` produziria
 * uma classe que não existe.
 */
const CORES_EQUIPE = [
  "bg-pessoa-1",
  "bg-pessoa-2",
  "bg-pessoa-3",
  "bg-pessoa-4",
  "bg-pessoa-5",
  "bg-pessoa-6",
] as const;

/** A sua é a cor de marca do app: é a sua agenda. */
export const COR_VOCE = "bg-pessoa-voce";

/**
 * A cor de cada parceira, pela ordem em que foram cadastradas.
 *
 * Pela ordem de cadastro, e não alfabética, para cadastrar alguém nova não
 * trocar a cor de quem já estava: a Giselle entrar na lista não pode fazer a
 * Mayara mudar de cor no meio do ano. Quem passar da sexta repete a primeira
 * cor — com o nome escrito ao lado, repetir é melhor que ficar sem cor.
 */
export function coresDaEquipe(profissionais: { id: string }[]): Map<string, string> {
  return new Map(profissionais.map((p, i) => [p.id, CORES_EQUIPE[i % CORES_EQUIPE.length]!]));
}

/** A cor de um atendimento. `null` é você. */
export function corDe(profissionalId: string | null, cores: Map<string, string>): string {
  if (!profissionalId) return COR_VOCE;
  return cores.get(profissionalId) ?? COR_VOCE;
}

/** "Gabrielle Lara" → "Gabrielle". O sobrenome não cabe numa etiqueta. */
export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? "";
}

/* ────────────────────────── o filtro ────────────────────────── */

/**
 * O que a pessoa escolheu ver.
 *
 *   "todos"  — tudo
 *   "eu"     — só o que é seu (profissionalId nulo)
 *   "equipe" — só o que é de parceira, qualquer uma
 *   um id    — só daquela parceira
 */
export type FiltroPessoa = "todos" | "eu" | "equipe" | { profissionalId: string };

/**
 * Lê o filtro da URL.
 *
 * Confere o id contra a lista em vez de aceitar o que vier: um id inventado no
 * endereço viraria um filtro que esconde tudo sem explicar por quê.
 */
export function lerFiltroPessoa(valor: unknown, idsValidos: string[]): FiltroPessoa {
  if (valor === "eu" || valor === "equipe") return valor;
  if (typeof valor === "string" && idsValidos.includes(valor)) return { profissionalId: valor };
  return "todos";
}

/** O valor que vai para a URL. "todos" não vai: é o padrão. */
export function filtroParaUrl(filtro: FiltroPessoa): string | null {
  if (filtro === "todos") return null;
  if (filtro === "eu" || filtro === "equipe") return filtro;
  return filtro.profissionalId;
}

export function filtroIgual(a: FiltroPessoa, b: FiltroPessoa): boolean {
  return filtroParaUrl(a) === filtroParaUrl(b);
}

/** Este atendimento aparece com este filtro? */
export function passaNoFiltro(profissionalId: string | null, filtro: FiltroPessoa): boolean {
  if (filtro === "todos") return true;
  if (filtro === "eu") return profissionalId === null;
  if (filtro === "equipe") return profissionalId !== null;
  return profissionalId === filtro.profissionalId;
}
