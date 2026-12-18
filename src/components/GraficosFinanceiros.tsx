import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { CalendarDays } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, ReferenceLine, Text, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import {
  calcularProporcao,
  formatarData,
  formatarEixoMonetario,
  formatarMes,
  formatarMesCurto,
  formatarMoeda,
  formatarPercentual,
  type AnaliseFinanceira,
} from "@/lib/inteligenciaFinanceira";

const eixo = { axisLine: false, tickLine: false, tickMargin: 10, fontSize: 11 };
const cursor = { fill: "hsl(var(--muted) / 0.6)" };
const grade = { vertical: false, stroke: "hsl(var(--muted-foreground))", strokeOpacity: 0.18, strokeDasharray: "3 4" };
const eixoMonetario = { ...eixo, tickFormatter: formatarEixoMonetario, width: 76 };
const origemTooltip = { x: 0, y: 0 };
const paletaCategorias = [
  "#d44b62", "#327ac6", "#178775", "#915dca", "#b76a20", "#358ba6",
  "#c34a98", "#698026", "#5a6fcc", "#a5503b", "#477760", "#866238",
];

const configMensal = {
  receitas: { label: "Receitas", theme: { light: "#15803d", dark: "#4ade80" } },
  despesas: { label: "Despesas", theme: { light: "#dc3645", dark: "#fb7185" } },
  acumulado: { label: "Saldo acumulado", color: "hsl(var(--primary))" },
} satisfies ChartConfig;

function QuadroTooltip({ titulo, areaRef, coordenada, children }: {
  titulo: string;
  areaRef: RefObject<HTMLDivElement>;
  coordenada?: { x?: number; y?: number };
  children: ReactNode;
}) {
  const quadroRef = useRef<HTMLDivElement>(null);
  const { x, y } = coordenada ?? {};

  useLayoutEffect(() => {
    const area = areaRef.current;
    const quadro = quadroRef.current;
    if (!area || !quadro || x === undefined || y === undefined) return;

    function posicionar() {
      const margem = 8;
      const distancia = 10;
      const esquerda = area.scrollLeft;
      const direita = esquerda + area.clientWidth;
      quadro.style.maxWidth = `min(16rem, ${area.clientWidth - margem * 2}px)`;
      const largura = quadro.offsetWidth;
      const preferencia = x + distancia + largura <= direita - margem
        ? x + distancia
        : x - largura - distancia;
      const horizontal = Math.max(esquerda + margem, Math.min(preferencia, direita - largura - margem));
      const vertical = Math.max(margem, Math.min(y + distancia, area.clientHeight - quadro.offsetHeight - margem));
      quadro.style.transform = `translate(${horizontal}px, ${vertical}px)`;
      quadro.style.visibility = x < esquerda || x > direita ? "hidden" : "";
    }

    posicionar();
    const observador = new ResizeObserver(posicionar);
    observador.observe(area);
    observador.observe(quadro);
    area.addEventListener("scroll", posicionar, { passive: true });
    return () => {
      observador.disconnect();
      area.removeEventListener("scroll", posicionar);
    };
  }, [areaRef, x, y]);

  return (
    <div ref={quadroRef} className="glass-card w-max space-y-2 rounded-xl border border-border/60 p-3 text-xs text-foreground shadow-lg">
      <p className="break-words font-semibold">{titulo}</p>
      {children}
    </div>
  );
}

function LinhaTooltip({ nome, valor, cor }: { nome: string; valor: number; cor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="flex min-w-0 items-baseline gap-2 text-muted-foreground">
        <span className="h-2 w-2 shrink-0 rounded-sm" style={{ backgroundColor: cor }} aria-hidden="true" />
        <span className="min-w-0 break-words">{nome}</span>
      </span>
      <span className="shrink-0 font-medium tabular-nums">{formatarMoeda(valor)}</span>
    </div>
  );
}

function EstadoVazioGrafico({ children }: { children: ReactNode }) {
  return (
    <p className="grid min-h-48 place-items-center rounded-xl border border-dashed border-border/60 px-5 py-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function RotuloCategoria({ x = 0, y = 0, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  if (!payload) return null;

  return (
    <g>
      <title>{payload.value}</title>
      <Text x={x} y={y} width={116} maxLines={2} verticalAnchor="start" textAnchor="middle" fontSize={11}>
        {payload.value}
      </Text>
    </g>
  );
}

export function GraficoEvolucaoMensal({ analise }: { analise: AnaliseFinanceira }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const temMovimento = analise.receitasPorCategoria.length > 0 || analise.despesasPorCategoria.length > 0;

  return (
    <Card className="glass-card min-w-0 rounded-2xl border-border/60">
      <CardHeader>
        <CardTitle className="text-xl">Evolução mensal</CardTitle>
        <CardDescription>Receitas, despesas e saldo acumulado desde o início do período.</CardDescription>
      </CardHeader>
      <CardContent>
        {temMovimento ? (
          <div ref={areaRef} className="overflow-x-auto pb-2" role="region" aria-label="Gráfico de evolução mensal" tabIndex={0}>
            <ChartContainer config={configMensal} className="h-72 w-full" style={{ minWidth: 92 + analise.evolucao.length * 58 }}>
              <ComposedChart accessibilityLayer data={analise.evolucao} barSize={24} barGap={6} margin={{ top: 12, right: 12, bottom: 4 }}>
                <CartesianGrid {...grade} />
                <XAxis {...eixo} dataKey="mes" tickFormatter={formatarMesCurto} interval={0} />
                <YAxis {...eixoMonetario} />
                <ReferenceLine y={0} stroke="hsl(var(--muted-foreground) / 0.4)" />
                <ChartTooltip
                  cursor={cursor}
                  isAnimationActive={false}
                  position={origemTooltip}
                  content={({ active, label, payload, coordinate }) => active && payload?.length ? (
                    <QuadroTooltip titulo={formatarMes(String(label))} areaRef={areaRef} coordenada={coordinate}>
                      {payload.map(({ name, value, color, dataKey }) => (
                        <LinhaTooltip key={String(dataKey)} nome={String(name)} valor={Number(value)} cor={color} />
                      ))}
                    </QuadroTooltip>
                  ) : null}
                />
                <ChartLegend content={<ChartLegendContent className="flex-wrap gap-x-4 gap-y-2 text-muted-foreground" />} />
                <Bar dataKey="receitas" name="Receitas" fill="var(--color-receitas)" isAnimationActive={false} />
                <Bar dataKey="despesas" name="Despesas" fill="var(--color-despesas)" isAnimationActive={false} />
                <Line dataKey="acumulado" name="Saldo acumulado" stroke="var(--color-acumulado)" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
              </ComposedChart>
            </ChartContainer>
          </div>
        ) : <EstadoVazioGrafico>Nenhuma receita ou despesa neste período para o cenário selecionado.</EstadoVazioGrafico>}
      </CardContent>
    </Card>
  );
}

export function GraficosDeDespesas({ analise, mesFinal }: { analise: AnaliseFinanceira; mesFinal: string }) {
  const areaCategoriasRef = useRef<HTMLDivElement>(null);
  const areaDiariaRef = useRef<HTMLDivElement>(null);
  const { categoriasDiarias, despesasPorCategoria, dias, nomesCategoriasDespesa, pico } = analise;
  const cores = new Map(nomesCategoriasDespesa.map((nome, indice) => [
    nome,
    paletaCategorias[indice] ?? `hsl(${(indice * 137.508) % 360} 58% 48%)`,
  ]));
  const series = categoriasDiarias.map((nome, indice) => ({ chave: `categoria-${indice}`, nome, cor: cores.get(nome) }));
  const configDiario: ChartConfig = Object.fromEntries(series.map(({ chave, nome, cor }) => [chave, { label: nome, color: cor }]));
  const dadosDiarios = dias.map(({ dia, categorias }) => {
    const valores = new Map(categorias.map(({ nome, valor }) => [nome, valor]));
    return { dia, ...Object.fromEntries(series.map(({ chave, nome }) => [chave, valores.get(nome) ?? 0])) };
  });

  const larguraCategoria = despesasPorCategoria.reduce((largura, { valor }) => (
    Math.max(largura, formatarMoeda(valor).length * 8 + 16)
  ), 136);

  return (
    <>
      <Card className="glass-card min-w-0 rounded-2xl border-border/60">
        <CardHeader>
          <CardTitle className="text-xl">Despesas por categoria</CardTitle>
          {despesasPorCategoria.length > 0 && (
            <CardDescription>Total no período {formatarMoeda(analise.despesas)}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {despesasPorCategoria.length > 0 ? (
            <div ref={areaCategoriasRef} className="overflow-x-auto pb-2" role="region" aria-label="Gráfico de despesas por categoria" tabIndex={0}>
              <ChartContainer config={{}} className="h-72 w-full" style={{ minWidth: 92 + despesasPorCategoria.length * larguraCategoria }}>
                <BarChart accessibilityLayer data={despesasPorCategoria} margin={{ top: 28, right: 12 }}>
                  <CartesianGrid {...grade} />
                  <XAxis {...eixo} dataKey="nome" interval={0} height={46} tick={<RotuloCategoria />} />
                  <YAxis {...eixoMonetario} />
                  <ChartTooltip
                    cursor={cursor}
                    isAnimationActive={false}
                    position={origemTooltip}
                    content={({ active, label, payload, coordinate }) => {
                      if (!active || !payload?.length) return null;
                      const valor = Number(payload[0].value);
                      const proporcao = calcularProporcao(valor, analise.despesas);
                      return (
                        <QuadroTooltip titulo={String(label)} areaRef={areaCategoriasRef} coordenada={coordinate}>
                          <p className="font-semibold tabular-nums">{formatarMoeda(valor)}</p>
                          {proporcao !== null && (
                            <p className="text-muted-foreground">{formatarPercentual(proporcao)} das despesas do período</p>
                          )}
                        </QuadroTooltip>
                      );
                    }}
                  />
                  <Bar dataKey="valor" maxBarSize={62} isAnimationActive={false}>
                    {despesasPorCategoria.map(({ nome }) => <Cell key={nome} fill={cores.get(nome)} />)}
                    <LabelList position="top" formatter={formatarMoeda} className="fill-foreground text-[11px] font-semibold tabular-nums" />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </div>
          ) : <EstadoVazioGrafico>Nenhuma despesa neste período para o cenário selecionado.</EstadoVazioGrafico>}
        </CardContent>
      </Card>

      <Card className="glass-card min-w-0 rounded-2xl border-border/60">
        <CardHeader className="gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="text-xl">Linha do tempo de gastos</CardTitle>
            <CardDescription className="first-letter:uppercase">{formatarMes(mesFinal)}</CardDescription>
          </div>
          {pico && (
            <Badge variant="outline" className="w-fit max-w-full gap-2 rounded-lg border-primary/25 bg-primary/10 px-3 py-1.5 text-foreground">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span>Pico em {pico.dia}/{mesFinal.slice(5)} · {formatarMoeda(pico.total)}</span>
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {series.length > 0 ? (
            <>
              <div ref={areaDiariaRef} className="overflow-x-auto pb-2" role="region" aria-label="Gráfico diário de gastos" tabIndex={0}>
                <ChartContainer config={configDiario} className="h-72 w-full" style={{ minWidth: 92 + dias.length * 24 }}>
                  <BarChart accessibilityLayer data={dadosDiarios} stackOffset="sign" margin={{ top: 12, right: 12 }}>
                    <CartesianGrid {...grade} />
                    <XAxis {...eixo} dataKey="dia" interval={0} />
                    <YAxis {...eixoMonetario} />
                    <ChartTooltip
                      cursor={cursor}
                      isAnimationActive={false}
                      position={origemTooltip}
                      wrapperStyle={{ pointerEvents: "auto", zIndex: 10 }}
                      content={({ active, label, coordinate }) => {
                        const dia = dias[Number(label) - 1];
                        if (!active || !dia) return null;

                        return (
                          <QuadroTooltip titulo={formatarData(dia.data)} areaRef={areaDiariaRef} coordenada={coordinate}>
                            <p className="flex justify-between gap-3 border-t border-border/60 pt-2">
                              <span>Total gasto</span>
                              <strong className="tabular-nums">{formatarMoeda(dia.total)}</strong>
                            </p>
                            <div className="max-h-40 space-y-1.5 overflow-y-auto">
                              {dia.categorias.map(({ nome, valor }) => <LinhaTooltip key={nome} nome={nome} valor={valor} cor={cores.get(nome)} />)}
                            </div>
                          </QuadroTooltip>
                        );
                      }}
                    />
                    {series.map(({ chave, nome }) => (
                      <Bar key={chave} dataKey={chave} name={nome} stackId="dia" fill={`var(--color-${chave})`} maxBarSize={26} isAnimationActive={false} />
                    ))}
                  </BarChart>
                </ChartContainer>
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground" aria-label="Categorias de despesas">
                {series.map(({ nome, cor }) => (
                  <li key={nome} className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: cor }} aria-hidden="true" />
                    <span className="min-w-0 break-words">{nome}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <EstadoVazioGrafico>Nenhuma despesa em {formatarMes(mesFinal)} para o cenário selecionado.</EstadoVazioGrafico>}
        </CardContent>
      </Card>
    </>
  );
}
