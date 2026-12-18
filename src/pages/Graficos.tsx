import { useEffect, useMemo, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, ChartNoAxesCombined, CirclePercent, Wallet, type LucideIcon } from "lucide-react";
import { GraficoEvolucaoMensal, GraficosDeDespesas } from "@/components/GraficosFinanceiros";
import { Navigation } from "@/components/Navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  calcularProporcao,
  consolidarInteligencia,
  formatarMoeda,
  formatarPercentual,
  listarMeses,
  obterPeriodoInicial,
  type AnaliseFinanceira,
  type CenarioFinanceiro,
} from "@/lib/inteligenciaFinanceira";
import { obterTransacoes, type Transacao } from "@/lib/storage";
import { cn } from "@/lib/utils";

const card = "glass-card rounded-2xl border-border/60";
const textoReceita = "text-green-700 dark:text-green-400";
const textoDespesa = "text-red-700 dark:text-red-400";
const textoSaldo = (saldo: number) => saldo < 0 ? textoDespesa : textoReceita;
const celulaValor = "whitespace-nowrap px-2 text-right tabular-nums sm:px-4";
const campoMes = "h-9 min-w-0 px-2 text-xs [color-scheme:light] dark:[color-scheme:dark] sm:text-sm";

function Indicador({ titulo, valor, icone: Icone, cor, detalhe }: {
  titulo: string;
  valor: string;
  icone: LucideIcon;
  cor: string;
  detalhe?: string;
}) {
  return (
    <Card className={cn(card, "min-w-0")}>
      <CardContent className="space-y-2 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Icone className={cn("h-4 w-4 shrink-0", cor)} aria-hidden="true" />
          {titulo}
        </h2>
        <p className={cn("break-words text-xl font-semibold tracking-tight tabular-nums sm:text-2xl", cor)}>{valor}</p>
        {detalhe && <p className="text-xs text-muted-foreground">{detalhe}</p>}
      </CardContent>
    </Card>
  );
}

function Fechamento({ analise }: { analise: AnaliseFinanceira }) {
  const { despesasEfetivadas, despesasProjetadas, maioresGastos } = analise;
  const progresso = calcularProporcao(despesasEfetivadas, despesasProjetadas);
  const maiorMagnitude = Math.max(1, ...maioresGastos.map(({ valor }) => Math.abs(valor)));

  return (
    <Card className={cn(card, "min-w-0")}>
      <CardHeader>
        <CardTitle className="text-xl">Fechamento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm">
            <p className="font-medium">Despesas efetivadas</p>
            <span className="font-semibold tabular-nums">{formatarPercentual(progresso)}</span>
          </div>
          {progresso !== null && (
            <Progress value={Math.min(100, Math.max(0, progresso * 100))} className="h-1.5" aria-label="Despesas efetivadas sobre o total projetado" />
          )}
          <p className="text-xs text-muted-foreground">
            {formatarMoeda(despesasEfetivadas)} de {formatarMoeda(despesasProjetadas)} projetados
          </p>
        </div>

        <div className="space-y-3 border-t border-border/60 pt-4">
          <h4 className="text-sm font-medium">Maiores gastos por descrição</h4>
          {maioresGastos.length > 0 ? (
            <ol className="space-y-3">
              {maioresGastos.map(({ nome, valor }) => (
                <li key={nome} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words text-muted-foreground">{nome}</span>
                    <span className="shrink-0 font-medium tabular-nums">{formatarMoeda(valor)}</span>
                  </div>
                  <div className="h-1 rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-red-600/65 dark:bg-red-400/65" style={{ width: `${Math.abs(valor) / maiorMagnitude * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-muted-foreground">Nenhuma despesa para classificar neste cenário.</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function DreGerencial({ analise }: { analise: AnaliseFinanceira }) {
  const { receitas, despesas, saldo, margem, receitasPorCategoria, despesasPorCategoria } = analise;
  const temMovimento = receitasPorCategoria.length > 0 || despesasPorCategoria.length > 0;
  const grupos = [
    { titulo: "(+) Receitas brutas", total: receitas, categorias: receitasPorCategoria, cor: textoReceita, vazio: "Nenhuma receita no cenário selecionado." },
    { titulo: "(−) Despesas por categoria", total: despesas, categorias: despesasPorCategoria, cor: textoDespesa, vazio: "Nenhuma despesa no cenário selecionado." },
  ];

  return (
    <Card className={card}>
      <CardHeader>
        <CardTitle className="text-xl">DRE gerencial</CardTitle>
        <CardDescription>Análise vertical sobre a receita bruta do cenário selecionado.</CardDescription>
      </CardHeader>
      <CardContent>
        {temMovimento ? (
          <>
            <div className="rounded-xl border border-border/60">
              <Table aria-label="Demonstração do resultado do período">
                <TableHeader>
                  <TableRow className="border-border/60">
                    <TableHead scope="col" className="px-2 sm:px-4">Conta</TableHead>
                    <TableHead scope="col" className={celulaValor}>Valor</TableHead>
                    <TableHead scope="col" className={celulaValor}>% da receita</TableHead>
                  </TableRow>
                </TableHeader>
                {grupos.map(({ titulo, total, categorias, cor, vazio }) => (
                  <TableBody key={titulo} className="border-b border-border/60">
                    <TableRow className={cn("border-border/60 bg-muted/50 font-semibold", cor)}>
                      <th scope="rowgroup" className="px-2 py-3 text-left sm:px-4">{titulo}</th>
                      <TableCell className={cn(celulaValor, "py-3")}>{formatarMoeda(total)}</TableCell>
                      <TableCell className={cn(celulaValor, "py-3")}>{formatarPercentual(calcularProporcao(total, receitas))}</TableCell>
                    </TableRow>
                    {categorias.map(({ nome, valor }) => (
                      <TableRow key={nome} className="border-border/60">
                        <th scope="row" className="break-words py-2.5 pl-4 pr-2 text-left font-normal text-muted-foreground sm:pl-8">{nome}</th>
                        <TableCell className={cn(celulaValor, "py-2.5")}>{formatarMoeda(valor)}</TableCell>
                        <TableCell className={cn(celulaValor, "py-2.5 text-muted-foreground")}>{formatarPercentual(calcularProporcao(valor, receitas))}</TableCell>
                      </TableRow>
                    ))}
                    {categorias.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="px-4 py-2.5 text-muted-foreground sm:px-8">{vazio}</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                ))}
                <TableFooter className="border-border/60">
                  <TableRow className={saldo < 0 ? "bg-red-500/10" : "bg-green-500/10"}>
                    <th scope="row" className="px-2 py-3 text-left font-semibold sm:px-4">(=) Resultado líquido</th>
                    <TableCell className={cn(celulaValor, "py-3 font-semibold", textoSaldo(saldo))}>{formatarMoeda(saldo)}</TableCell>
                    <TableCell className={cn(celulaValor, "py-3")}>
                      {margem === null ? "—" : (
                        <Badge variant="outline" className={cn("border-current", textoSaldo(saldo))}>
                          <span className="sr-only">Margem líquida </span>{formatarPercentual(margem)}
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
            {margem === null && (
              <p className="mt-3 text-xs text-muted-foreground">Os percentuais são calculados quando a receita bruta é positiva.</p>
            )}
          </>
        ) : <p className="rounded-xl border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">Nenhuma receita ou despesa para compor o DRE neste cenário.</p>}
      </CardContent>
    </Card>
  );
}

const Graficos = () => {
  const [periodo, setPeriodo] = useState(obterPeriodoInicial);
  const [cenario, setCenario] = useState<CenarioFinanceiro>("projetado");
  const [tentativa, setTentativa] = useState(0);
  const { inicio, fim } = periodo;
  const consulta = useMemo(() => ({ meses: listarMeses(inicio, fim), tentativa }), [inicio, fim, tentativa]);
  const [resultado, setResultado] = useState<{ consulta: typeof consulta; transacoes: Transacao[] | null }>();
  const transacoes = resultado?.consulta === consulta ? resultado.transacoes : undefined;
  const analise = useMemo(() => (
    transacoes ? consolidarInteligencia(transacoes, consulta.meses, cenario) : null
  ), [transacoes, consulta.meses, cenario]);

  useEffect(() => {
    document.title = "Inteligência Financeira | Pegasus Finance";
  }, []);

  useEffect(() => {
    if (consulta.meses.length === 0) return;
    let vigente = true;

    async function carregarDados() {
      const todasTransacoes: Transacao[] = [];
      try {
        for (const mesAno of consulta.meses) {
          const [ano, mes] = mesAno.split("-").map(Number);
          const dados = await obterTransacoes(ano, mes, { propagarErro: true });
          if (!vigente) return;
          for (const transacao of dados) todasTransacoes.push(transacao);
        }
        setResultado({ consulta, transacoes: todasTransacoes });
      } catch {
        if (vigente) setResultado({ consulta, transacoes: null });
      }
    }

    void carregarDados();
    return () => { vigente = false; };
  }, [consulta]);

  return (
    <div className="min-h-screen pb-20">
      <Navigation title="Inteligência" />
      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-24 sm:px-6">
        <header className="flex flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-black/50 p-5 text-white shadow-lg backdrop-blur-md sm:p-8 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <div className="shrink-0 rounded-xl bg-primary/20 p-2.5 sm:p-3.5">
              <ChartNoAxesCombined className="h-6 w-6 text-sky-200 sm:h-8 sm:w-8" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight sm:text-4xl">Inteligência Financeira</h1>
              <p className="text-sm text-slate-200 sm:text-base">Evolução do saldo, distribuição dos gastos e DRE gerencial.</p>
            </div>
          </div>

          <fieldset className="glass-card grid min-w-0 grid-cols-2 gap-2 rounded-xl border border-border/60 p-2 text-foreground sm:gap-3 sm:p-3">
            <legend className="sr-only">Período da análise</legend>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="mes-inicio" className="text-xs text-muted-foreground">Mês inicial</Label>
              <Input id="mes-inicio" type="month" value={inicio} onChange={(event) => setPeriodo({ inicio: event.target.value, fim })} className={campoMes} />
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label htmlFor="mes-fim" className="text-xs text-muted-foreground">Mês final</Label>
              <Input id="mes-fim" type="month" value={fim} onChange={(event) => setPeriodo({ inicio, fim: event.target.value })} className={campoMes} />
            </div>
          </fieldset>
        </header>

        <Card className={cn(card, "flex flex-wrap items-center justify-between gap-3 p-3 sm:px-5")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p id="cenario-financeiro" className="text-sm font-medium">Cenário</p>
            <ToggleGroup
              type="single"
              aria-labelledby="cenario-financeiro"
              value={cenario}
              onValueChange={(valor) => {
                if (valor === "realizado" || valor === "projetado") setCenario(valor);
              }}
              size="sm"
              className="rounded-lg border border-border/60 bg-muted/50 p-0.5"
            >
              <ToggleGroupItem value="realizado" className="data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm">Realizado</ToggleGroupItem>
              <ToggleGroupItem value="projetado" className="data-[state=on]:bg-card data-[state=on]:text-foreground data-[state=on]:shadow-sm">Projetado</ToggleGroupItem>
            </ToggleGroup>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {cenario === "realizado" ? "Lançamentos efetivados" : "Lançamentos efetivados e previstos"}
          </p>
        </Card>

        {analise ? (
          <>
            <section aria-label="Indicadores do período" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <Indicador titulo="Receitas brutas" valor={formatarMoeda(analise.receitas)} icone={ArrowUpCircle} cor={textoReceita} />
              <Indicador titulo="Despesas" valor={formatarMoeda(analise.despesas)} icone={ArrowDownCircle} cor={textoDespesa} />
              <Indicador titulo="Saldo líquido" valor={formatarMoeda(analise.saldo)} icone={Wallet} cor={textoSaldo(analise.saldo)} />
              <Indicador
                titulo="Renda comprometida"
                valor={formatarPercentual(analise.comprometimento)}
                icone={CirclePercent}
                cor={analise.comprometimento > 1 ? textoDespesa : "text-primary"}
                detalhe={analise.margem === null ? "Sem receita positiva" : `Margem líquida de ${formatarPercentual(analise.margem)}`}
              />
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <GraficoEvolucaoMensal analise={analise} />
              <Fechamento analise={analise} />
            </div>

            <GraficosDeDespesas analise={analise} mesFinal={fim} />
            <DreGerencial analise={analise} />
          </>
        ) : (
          <Card className={cn(card, "space-y-3 p-6 text-sm text-muted-foreground")}>
            {consulta.meses.length === 0 ? (
              <p role="status">Selecione um mês inicial e um mês final igual ou posterior.</p>
            ) : transacoes === null ? (
              <>
                <p role="alert">Não foi possível carregar os dados do período.</p>
                <Button variant="outline" size="sm" onClick={() => setTentativa((anterior) => anterior + 1)}>Tentar novamente</Button>
              </>
            ) : <p role="status">Carregando dados do período…</p>}
          </Card>
        )}
      </main>
    </div>
  );
};

export default Graficos;
