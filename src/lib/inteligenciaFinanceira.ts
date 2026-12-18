import { eachMonthOfInterval, format, getDaysInMonth, parseISO, subMonths } from "date-fns";
import type { Transacao } from "@/lib/storage";

export type CenarioFinanceiro = "realizado" | "projetado";

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const moedaCompacta = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const mesCompleto = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" });
const mesCurto = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit" });
const dataCompleta = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long" });
const ordemAlfabetica = new Intl.Collator("pt-BR");

export const formatarMoeda = (centavos: number) => moeda.format(centavos / 100);
export const formatarEixoMonetario = (centavos: number) => moedaCompacta.format(centavos / 100);
export const formatarPercentual = (proporcao: number | null) => proporcao === null ? "—" : percentual.format(proporcao);
export const formatarMes = (mes: string) => mesCompleto.format(parseISO(mes));
export const formatarMesCurto = (mes: string) => mesCurto.format(parseISO(mes));
export const formatarData = (data: string) => dataCompleta.format(parseISO(data));

export function obterPeriodoInicial(hoje = new Date()) {
  return { inicio: format(subMonths(hoje, 3), "yyyy-MM"), fim: format(hoje, "yyyy-MM") };
}

export function listarMeses(inicio: string, fim: string) {
  const formatoMes = /^(?!0000)\d{4}-(0[1-9]|1[0-2])$/;
  if (!formatoMes.test(inicio) || !formatoMes.test(fim) || inicio > fim) return [];

  return eachMonthOfInterval({ start: parseISO(inicio), end: parseISO(fim) })
    .map((mes) => format(mes, "yyyy-MM"));
}

function somar(mapa: Map<string, number>, chave: string, valor: number) {
  mapa.set(chave, (mapa.get(chave) ?? 0) + valor);
}

function ordenarTotais(mapa: Map<string, number>) {
  return [...mapa.entries()]
    .map(([nome, valor]) => ({ nome, valor }))
    .sort((a, b) => b.valor - a.valor || ordemAlfabetica.compare(a.nome, b.nome));
}

export function calcularProporcao(valor: number, base: number) {
  return base > 0 ? valor / base : null;
}

export function consolidarInteligencia(transacoes: Transacao[], meses: string[], cenario: CenarioFinanceiro) {
  const ultimoMes = meses[meses.length - 1];
  const totalDias = ultimoMes ? getDaysInMonth(parseISO(ultimoMes)) : 0;
  const totaisMensais = new Map(meses.map((mes) => [mes, { mes, receitas: 0, despesas: 0 }]));
  const receitasPorCategoria = new Map<string, number>();
  const despesasPorCategoria = new Map<string, number>();
  const gastosPorDescricao = new Map<string, number>();
  const categoriasNoMesFinal = new Map<string, number>();
  const nomesCategoriasDespesa = new Set<string>();
  const totaisDiarios = Array.from({ length: totalDias }, (_, indice) => ({
    dia: String(indice + 1).padStart(2, "0"),
    total: 0,
    categorias: new Map<string, number>(),
  }));
  let receitas = 0;
  let despesas = 0;
  let despesasEfetivadas = 0;
  let despesasProjetadas = 0;

  for (const transacao of transacoes) {
    const mes = transacao.data.slice(0, 7);
    const totalMensal = totaisMensais.get(mes);
    if (!totalMensal || transacao.tipo === "investimento") continue;

    const valor = Math.round(Number(transacao.valor) * 100);
    if (!Number.isFinite(valor)) continue;

    const categoria = transacao.nome_categoria?.trim() || "Sem Categoria";
    const efetivada = transacao.status === "efetivado";
    if (transacao.tipo === "despesa") {
      nomesCategoriasDespesa.add(categoria);
      despesasProjetadas += valor;
      if (efetivada) despesasEfetivadas += valor;
    }

    if (cenario === "realizado" && !efetivada) continue;

    if (transacao.tipo === "receita") {
      receitas += valor;
      totalMensal.receitas += valor;
      somar(receitasPorCategoria, categoria, valor);
    } else if (transacao.tipo === "despesa") {
      despesas += valor;
      totalMensal.despesas += valor;
      somar(despesasPorCategoria, categoria, valor);
      somar(gastosPorDescricao, transacao.descricao, valor);

      if (mes === ultimoMes) {
        const dia = totaisDiarios[Number(transacao.data.slice(8, 10)) - 1];
        if (!dia) continue;
        dia.total += valor;
        somar(dia.categorias, categoria, valor);
        somar(categoriasNoMesFinal, categoria, valor);
      }
    }
  }

  let acumulado = 0;
  const evolucao = [...totaisMensais.values()].map((mes) => {
    acumulado += mes.receitas - mes.despesas;
    return { ...mes, acumulado };
  });
  const dias = totaisDiarios.map(({ dia, total, categorias }) => ({
    dia,
    data: `${ultimoMes}-${dia}`,
    total,
    categorias: ordenarTotais(categorias),
  }));
  const pico = dias.reduce<(typeof dias)[number] | null>((maior, dia) => (
    dia.total > (maior?.total ?? 0) ? dia : maior
  ), null);
  const saldo = receitas - despesas;

  return {
    receitas,
    despesas,
    saldo,
    margem: calcularProporcao(saldo, receitas),
    comprometimento: calcularProporcao(despesas, receitas),
    despesasEfetivadas,
    despesasProjetadas,
    receitasPorCategoria: ordenarTotais(receitasPorCategoria),
    despesasPorCategoria: ordenarTotais(despesasPorCategoria),
    maioresGastos: ordenarTotais(gastosPorDescricao).slice(0, 5),
    nomesCategoriasDespesa: [...nomesCategoriasDespesa].sort(ordemAlfabetica.compare),
    evolucao,
    dias,
    categoriasDiarias: ordenarTotais(categoriasNoMesFinal).map(({ nome }) => nome),
    pico,
  };
}

export type AnaliseFinanceira = ReturnType<typeof consolidarInteligencia>;
