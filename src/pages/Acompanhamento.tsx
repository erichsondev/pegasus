import { useState, useEffect, useMemo, useRef } from "react";
import { Navigation } from "@/components/Navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  obterTransacoes,
  obterResumo,
  adicionarTransacao,
  editarTransacao,
  removerTransacao,
  efetivarTransacao,
  preverTransacao,
  obterCategorias,
  obterCartoes,
  type Transacao,
  type Categoria,
  type Cartao,
  type Resumo
} from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import {
  Pencil,
  Trash2,
  Check,
  X,
  Calendar,
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Undo2,
  Layers,
  CalendarClock,
  Filter,
  LayoutDashboard,
  ArrowUpCircle,
  ArrowDownCircle
} from "lucide-react";

interface TransacaoComSaldo extends Transacao {
  saldoAcumuladoLinha: number;
}

const QuickDateButton = ({ currentData, onUpdate }: { currentData: string; onUpdate: (novaData: string) => void }) => {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const dataFormatada = currentData.split('T')[0];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const novaData = e.target.value;
    if (!novaData) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      onUpdate(novaData);
    }, 800);
  };

  return (
    <div className="relative inline-block">
      <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-primary" title="Alterar Data">
        <CalendarClock className="w-4 h-4" />
      </Button>
      <input
        type="date"
        className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
        defaultValue={dataFormatada}
        key={dataFormatada}
        onChange={handleChange}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};

const Acompanhamento = () => {
  const [transacoes, setTransacoes] = useState<Transacao[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [mesSelecionado, setMesSelecionado] = useState("");
  const [editandoId, setEditandoId] = useState<string | null>(null);

  // Padrão false para a linha do tempo cronológica vir ordenada e o saldo fazer sentido visualmente de cima para baixo
  const [priorizarPendentes, setPriorizarPendentes] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState<'todos' | 'receita' | 'despesa'>('todos');

  const { toast } = useToast();

  const getHojeLocal = () => {
    const hoje = new Date();
    const offset = hoje.getTimezoneOffset() * 60000;
    return new Date(hoje.getTime() - offset).toISOString().split('T')[0];
  };

  const [formData, setFormData] = useState({
    descricao: "",
    valor: "",
    data: getHojeLocal(),
    tipo: "receita" as "receita" | "despesa" | "investimento",
    categoria_id: "",
    cartao_id: "",
    efetivado: false
  });

  useEffect(() => {
    document.title = "Acompanhamento | Pegasus Finance";
    const hoje = new Date();
    const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    setMesSelecionado(mesAtual);
  }, []);

  useEffect(() => {
    if (mesSelecionado) carregarDados();
  }, [mesSelecionado]);

  const aplicarOrdenacaoPadrao = (lista: Transacao[]) => {
    return [...lista].sort((a, b) => {
      const dataA = a.data.split('T')[0];
      const dataB = b.data.split('T')[0];
      if (dataA !== dataB) return dataA.localeCompare(dataB);
      if (a.tipo === 'receita' && b.tipo !== 'receita') return -1;
      if (b.tipo === 'receita' && a.tipo !== 'receita') return 1;
      return 0;
    });
  };

  const carregarDados = async () => {
    const [ano, mes] = mesSelecionado.split('-').map(Number);
    setResumo(null);
    try {
      const [categoriasData, cartoesData] = await Promise.all([
        obterCategorias(),
        obterCartoes()
      ]);
      setCategorias(categoriasData);
      setCartoes(cartoesData);

      const resTransacoes = await obterTransacoes(ano, mes);
      setTransacoes(aplicarOrdenacaoPadrao(resTransacoes));

      const resResumo = await obterResumo(ano, mes);
      setResumo(resResumo);
    } catch (error) {
      console.error(error);
      toast({ title: "Erro ao carregar dados", variant: "destructive" });
    }
  };

  const moverItem = (index: number, direcao: 'cima' | 'baixo') => {
    if (filtroTipo !== 'todos' || priorizarPendentes) {
      toast({ title: "Atenção", description: "Desative filtros ('Todos' e 'Pendentes') para reordenar manualmente.", variant: "secondary" });
      return;
    }
    const novaLista = [...transacoes];
    const indexAlvo = direcao === 'cima' ? index - 1 : index + 1;
    if (indexAlvo >= 0 && indexAlvo < novaLista.length) {
      [novaLista[index], novaLista[indexAlvo]] = [novaLista[indexAlvo], novaLista[index]];
      setTransacoes(novaLista);
    }
  };

  // Calcula a linha do tempo do saldo acumulado antes de aplicar filtros visuais
  const transacoesExibidas = useMemo<TransacaoComSaldo[]>(() => {
    let saldoCorrente = resumo?.saldoInicial ?? 0;

    const comLinhaDoTempo: TransacaoComSaldo[] = transacoes.map((t) => {
      const val = Number(t.valor) || 0;
      if (t.tipo === 'receita') {
        saldoCorrente += val;
      } else if (t.tipo === 'despesa') {
        saldoCorrente -= val;
      }
      return {
        ...t,
        saldoAcumuladoLinha: saldoCorrente,
      };
    });

    let lista = filtroTipo === 'todos'
      ? comLinhaDoTempo
      : comLinhaDoTempo.filter(t => t.tipo === filtroTipo);

    if (priorizarPendentes) {
      lista = [...lista].sort((a, b) => {
        if (a.status === 'previsto' && b.status === 'efetivado') return -1;
        if (a.status === 'efetivado' && b.status === 'previsto') return 1;
        return 0;
      });
    }

    return lista;
  }, [transacoes, resumo, filtroTipo, priorizarPendentes]);

  const opcoesMeses = useMemo(() => {
    if (!mesSelecionado) return [];
    const [ano, mes] = mesSelecionado.split('-').map(Number);
    const dataBase = new Date(ano, mes - 1, 1);
    const opcoes = [];
    for (let i = -6; i <= 6; i++) {
      const d = new Date(dataBase);
      d.setMonth(d.getMonth() + i);
      const valor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
      opcoes.push({ value: valor, label: label.charAt(0).toUpperCase() + label.slice(1) });
    }
    return opcoes;
  }, [mesSelecionado]);

  const navegarMes = (direcao: number) => {
    if (!mesSelecionado) return;
    const [ano, mes] = mesSelecionado.split('-').map(Number);
    const novaData = new Date(ano, mes - 1 + direcao, 1);
    const novoValor = `${novaData.getFullYear()}-${String(novaData.getMonth() + 1).padStart(2, '0')}`;
    setMesSelecionado(novoValor);
  };

  const handleAlterarData = async (id: string, novaData: string) => {
    const atual = transacoes.find(t => t.id === id);
    if (!atual) return;
    try {
      await editarTransacao(id, {
        descricao: atual.descricao,
        valor: atual.valor,
        data: novaData,
        tipo: atual.tipo,
        categoria_id: atual.categoria_id || undefined,
        cartao_id: atual.cartao_id || undefined,
        status: atual.status,
      });
      toast({ title: "Data alterada e linha do tempo recalculada!" });
      carregarDados();
    } catch (error) {
      toast({ title: "Erro ao mudar data", variant: "destructive" });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const transacao = {
      descricao: formData.descricao,
      valor: parseFloat(formData.valor),
      data: formData.data,
      status: formData.efetivado ? 'efetivado' as const : 'previsto' as const,
      tipo: formData.tipo,
      categoria_id: formData.categoria_id || undefined,
      cartao_id: formData.cartao_id || undefined,
    };

    try {
      if (editandoId) {
        await editarTransacao(editandoId, transacao);
        setEditandoId(null);
        toast({ title: "Transação editada!" });
      } else {
        await adicionarTransacao(transacao);
        toast({ title: "Transação adicionada!" });
      }
      setFormData({
        descricao: "",
        valor: "",
        data: getHojeLocal(),
        tipo: formData.tipo,
        categoria_id: "",
        cartao_id: "",
        efetivado: false
      });
      carregarDados();
    } catch (error) {
      toast({ title: "Erro ao salvar", variant: "destructive" });
    }
  };

  const handleEfetivar = async (id: string) => {
    try {
      await efetivarTransacao(id);
      toast({ title: "Pagamento Confirmado!" });
      carregarDados();
    } catch (error) {
      toast({ title: "Erro ao efetivar", variant: "destructive" });
    }
  };

  const handleReverter = async (id: string) => {
    try {
      await preverTransacao(id);
      toast({ title: "Transação Revertida!", description: "Voltou para status 'Previsto'." });
      carregarDados();
    } catch (error) {
      toast({ title: "Erro ao reverter", variant: "destructive" });
    }
  };

  const handleEditar = (transacao: Transacao) => {
    setEditandoId(transacao.id);
    const dataFormatada = transacao.data.split('T')[0];
    setFormData({
      descricao: transacao.descricao,
      valor: transacao.valor.toString(),
      data: dataFormatada,
      tipo: transacao.tipo,
      categoria_id: transacao.categoria_id || "",
      cartao_id: transacao.cartao_id || "",
      efetivado: transacao.status === 'efetivado'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemover = async (id: string) => {
    try {
      await removerTransacao(id);
      carregarDados();
      toast({ title: "Removido!" });
    } catch (error) {
      toast({ title: "Erro ao remover", variant: "destructive" });
    }
  };

  const handleLimparMes = async () => {
    try {
      await Promise.all(transacoes.map(t => removerTransacao(t.id)));
      carregarDados();
      toast({ title: "Mês limpo!" });
    } catch (error) {
      toast({ title: "Erro ao limpar", variant: "destructive" });
    }
  };

  const formatarMoeda = (valor: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
  };

  const totalReceitasMes = resumo ? resumo.totalReceitasEfetivadas + resumo.totalReceitasPrevistas : 0;
  const totalDespesasMes = resumo ? resumo.totalDespesasEfetivadas + resumo.totalDespesasPrevistas : 0;

  return (
    <div className="min-h-screen pb-20">
      <Navigation title="Acompanhamento" />
      <div className="max-w-7xl mx-auto pt-24 p-6 space-y-6 animate-fade-in">
        {/* Cabeçalho Hero Translúcido */}
        <div className="text-white bg-black/50 p-8 rounded-2xl backdrop-blur-md border border-white/10 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-6">
            <div className="p-4 bg-primary/20 rounded-full shrink-0">
              <LayoutDashboard className="h-12 w-12 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">Acompanhamento Mensal</h1>
              <p className="text-base md:text-lg text-gray-200">
                Controle detalhado de entradas, saídas e previsões do período.
              </p>
            </div>
          </div>

          <div className="flex items-center bg-background text-foreground p-1 rounded-xl shadow-md border">
            <Button variant="ghost" size="icon" onClick={() => navegarMes(-1)}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center px-2">
              <Calendar className="w-4 h-4 text-primary mr-2" />
              <Select value={mesSelecionado} onValueChange={setMesSelecionado}>
                <SelectTrigger className="w-[185px] border-none bg-transparent shadow-none focus:ring-0 font-bold text-center">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {opcoesMeses.map((opcao) => (
                    <SelectItem key={opcao.value} value={opcao.value}>{opcao.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="icon" onClick={() => navegarMes(1)}>
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Faixa de Resumo Rápido do Mês Selecionado */}
        <Card className="relative overflow-hidden rounded-2xl glass-card shadow-md border-t-2 border-t-primary/50">
          <div className="pointer-events-none absolute -top-20 -left-20 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-indigo-500/10 blur-3xl" />

          <CardContent className="relative z-10 p-5 md:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Saldo Atual */}
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-primary/15 border border-primary/20 text-primary shrink-0 mt-0.5">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Saldo Atual
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-foreground">
                    {resumo ? formatarMoeda(resumo.saldoAtualAcumulado) : "..."}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Efetivado acumulado
                  </p>
                </div>
              </div>

              {/* Saldo Previsto */}
              <div className="sm:border-l sm:border-border/60 sm:pl-6 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Saldo Previsto
                  </p>
                  <p className={`text-2xl font-bold tracking-tight ${resumo && resumo.saldoFinalProjetado < 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                    {resumo ? formatarMoeda(resumo.saldoFinalProjetado) : "..."}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Projeção ao fim do mês
                  </p>
                </div>
              </div>

              {/* Receitas do Mês */}
              <div className="lg:border-l lg:border-border/60 lg:pl-6 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-green-500/15 border border-green-500/20 text-green-600 dark:text-green-400 shrink-0 mt-0.5">
                  <ArrowUpCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Receitas do Mês
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-green-600 dark:text-green-400">
                    {resumo ? formatarMoeda(totalReceitasMes) : "..."}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {resumo ? `${formatarMoeda(resumo.totalReceitasEfetivadas)} recebido` : "..."}
                  </p>
                </div>
              </div>

              {/* Despesas do Mês */}
              <div className="sm:border-l sm:border-border/60 sm:pl-6 flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/20 text-red-600 dark:text-red-400 shrink-0 mt-0.5">
                  <ArrowDownCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Despesas do Mês
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-red-600 dark:text-red-400">
                    {resumo ? formatarMoeda(totalDespesasMes) : "..."}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {resumo ? `${formatarMoeda(resumo.totalDespesasEfetivadas)} pago` : "..."}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card shadow-md">
          <Tabs defaultValue="lancamentos" className="w-full">
            <TabsList className="grid w-full grid-cols-2 rounded-none border-b bg-transparent h-auto p-0">
              <TabsTrigger value="lancamentos" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:bg-primary/5 rounded-none py-4">
                Lançamentos e Extrato
              </TabsTrigger>
              <TabsTrigger value="geral" className="data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:bg-primary/5 rounded-none py-4">
                Resumo Consolidado
              </TabsTrigger>
            </TabsList>

            <TabsContent value="geral" className="p-6 md:p-8">
              {resumo && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 ml-1 flex items-center gap-2">
                      <Wallet className="w-4 h-4" /> Fluxo de Caixa (Realizado)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card className="border-l-4 border-l-green-500 shadow-sm glass-card">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Receitas Reais</p>
                          <p className="text-2xl font-bold text-green-600 dark:text-green-400">{formatarMoeda(resumo.totalReceitasEfetivadas)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-l-4 border-l-red-500 shadow-sm glass-card">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Despesas Pagas</p>
                          <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatarMoeda(resumo.totalDespesasEfetivadas)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-l-4 border-l-primary shadow-sm bg-primary/10">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Saldo em Conta</p>
                          <p className="text-2xl font-bold text-primary">{formatarMoeda(resumo.saldoAtualAcumulado)}</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-3 ml-1 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" /> Previsão (Agendado)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card className="border-dashed border-2 shadow-none glass-card">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Receitas Previstas</p>
                          <p className="text-xl font-bold">{formatarMoeda(resumo.totalReceitasPrevistas)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-dashed border-2 shadow-none glass-card">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Despesas Previstas</p>
                          <p className="text-xl font-bold">{formatarMoeda(resumo.totalDespesasPrevistas)}</p>
                        </CardContent>
                      </Card>
                      <Card className="border-dashed border-2 shadow-none glass-card">
                        <CardContent className="pt-6">
                          <p className="text-xs text-muted-foreground font-semibold uppercase mb-1">Projeção Final</p>
                          <p className="text-xl font-bold text-primary">{formatarMoeda(resumo.saldoFinalProjetado)}</p>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="lancamentos" className="p-6 md:p-8">
              <div className="grid lg:grid-cols-[350px_1fr] gap-8">
                <div className="order-2 lg:order-1">
                  <Card className={`sticky top-24 transition-all glass-card ${editandoId ? 'border-primary ring-2 ring-primary/20' : ''}`}>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        {editandoId ? <Pencil className="w-4 h-4 text-primary" /> : <Wallet className="w-4 h-4 text-muted-foreground" />}
                        {editandoId ? "Editando Transação" : "Novo Lançamento"}
                      </CardTitle>
                      <CardDescription>Adicione receitas ou despesas pontuais.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                          <Label className="text-xs">Descrição</Label>
                          <Input value={formData.descricao} onChange={(e) => setFormData({ ...formData, descricao: e.target.value })} required placeholder="Ex: Supermercado" className="mt-1" />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Valor (R$)</Label>
                            <Input type="number" step="0.01" value={formData.valor} onChange={(e) => setFormData({ ...formData, valor: e.target.value })} required className="mt-1" />
                          </div>
                          <div>
                            <Label className="text-xs">Data</Label>
                            <Input
                              type="date"
                              value={formData.data}
                              onChange={(e) => setFormData({ ...formData, data: e.target.value })}
                              required
                              className="mt-1"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="text-xs">Tipo</Label>
                            <Select value={formData.tipo} onValueChange={(v) => setFormData({ ...formData, tipo: v as Transacao["tipo"] })}>
                              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="receita">Receita</SelectItem>
                                <SelectItem value="despesa">Despesa</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Categoria</Label>
                            <Select value={formData.categoria_id} onValueChange={(v) => setFormData({ ...formData, categoria_id: v })}>
                              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
                              <SelectContent>
                                {categorias.map(cat => (<SelectItem key={cat.id} value={cat.id}>{cat.nome}</SelectItem>))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        {formData.tipo === "despesa" && (
                          <div>
                            <Label className="text-xs">Cartão (Opcional)</Label>
                            <Select value={formData.cartao_id} onValueChange={(v) => setFormData({ ...formData, cartao_id: v })}>
                              <SelectTrigger className="mt-1"><SelectValue placeholder="Nenhum" /></SelectTrigger>
                              <SelectContent>
                                {cartoes.map(cartao => (<SelectItem key={cartao.id} value={cartao.id}>{cartao.nome}</SelectItem>))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        <div className="flex items-center gap-2 py-2">
                          <input type="checkbox" id="efetivado" checked={formData.efetivado} onChange={(e) => setFormData({ ...formData, efetivado: e.target.checked })} className="w-4 h-4 rounded border-input text-primary focus:ring-primary" />
                          <Label htmlFor="efetivado" className="cursor-pointer font-normal">Já foi pago/recebido? (Efetivado)</Label>
                        </div>
                        <div className="flex gap-2 pt-2">
                          {editandoId && (
                            <Button type="button" variant="outline" onClick={() => {
                              setEditandoId(null);
                              setFormData({
                                descricao: "",
                                valor: "",
                                data: getHojeLocal(),
                                tipo: "receita",
                                categoria_id: "",
                                cartao_id: "",
                                efetivado: false
                              });
                            }} className="flex-1">
                              <X className="w-4 h-4 mr-2" /> Cancelar
                            </Button>
                          )}
                          <Button type="submit" className="flex-1">
                            <Check className="w-4 h-4 mr-2" />
                            {editandoId ? "Salvar" : "Adicionar"}
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                </div>

                <div className="order-1 lg:order-2 space-y-4">
                  <div className="bg-muted/30 p-4 rounded-lg border flex flex-col gap-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="font-bold">Extrato e Evolução do Saldo</h3>
                        {resumo && resumo.saldoInicial !== 0 && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Saldo vindo de meses anteriores:{" "}
                            <span className={`font-semibold ${resumo.saldoInicial >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                              {formatarMoeda(resumo.saldoInicial)}
                            </span>
                          </p>
                        )}
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 text-xs gap-1">
                            <Trash2 className="w-3.5 h-3.5" /> Limpar Mês
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="backdrop-blur-sm">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar exclusão em lote</AlertDialogTitle>
                            <AlertDialogDescription>Isso apagará <b>todas</b> as transações deste mês.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction onClick={handleLimparMes} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Confirmar Exclusão</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>

                    <div className="flex flex-wrap gap-2 justify-between">
                      <div className="flex bg-muted rounded-md p-1 gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setFiltroTipo('todos')}
                          className={`h-7 px-3 text-xs ${filtroTipo === 'todos' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
                        >
                          <Layers className="w-3 h-3 mr-1" /> Todos
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setFiltroTipo('receita')}
                          className={`h-7 px-3 text-xs ${filtroTipo === 'receita' ? 'bg-background text-green-600 dark:text-green-400 shadow-sm' : 'text-muted-foreground'}`}
                        >
                          <TrendingUp className="w-3 h-3 mr-1" /> Receitas
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setFiltroTipo('despesa')}
                          className={`h-7 px-3 text-xs ${filtroTipo === 'despesa' ? 'bg-background text-red-600 dark:text-red-400 shadow-sm' : 'text-muted-foreground'}`}
                        >
                          <TrendingDown className="w-3 h-3 mr-1" /> Despesas
                        </Button>
                      </div>

                      <Button
                        variant={priorizarPendentes ? "secondary" : "outline"}
                        size="sm"
                        onClick={() => setPriorizarPendentes(!priorizarPendentes)}
                        className="h-8 text-xs"
                      >
                        <Filter className="w-3 h-3 mr-1" />
                        Pendentes no topo
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {transacoesExibidas.length === 0 ? (
                      <div className="text-center py-16 rounded-lg border-2 border-dashed">
                        <p className="text-muted-foreground mb-1">Nenhuma transação encontrada neste mês.</p>
                        <p className="text-xs text-muted-foreground">Use o formulário ao lado ou cadastre uma recorrência em Configurações.</p>
                      </div>
                    ) : (
                      transacoesExibidas.map((transacao, index) => {
                        const saldoPositivo = transacao.saldoAcumuladoLinha >= 0;

                        return (
                          <div key={transacao.id} className={`group flex items-center justify-between p-4 border rounded-xl shadow-sm hover:shadow-md transition-all ${transacao.status === 'previsto' ? 'bg-background border-l-4 border-l-primary' : 'bg-muted/40 opacity-85'}`}>
                            <div className="flex items-center gap-4 overflow-hidden">
                              {filtroTipo === 'todos' && !priorizarPendentes && (
                                <div className="flex gap-0.5 mr-1">
                                  <Button variant="ghost" size="icon" className="h-6 w-6 p-0" onClick={() => moverItem(index, 'cima')} disabled={index === 0}>
                                    <ArrowUp className="w-3 h-3" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 p-0" onClick={() => moverItem(index, 'baixo')} disabled={index === transacoesExibidas.length - 1}>
                                    <ArrowDown className="w-3 h-3" />
                                  </Button>
                                </div>
                              )}

                              <div className={`p-2 rounded-full shrink-0 ${transacao.tipo === 'receita' ? 'bg-green-500/15' : 'bg-red-500/15'}`}>
                                {transacao.tipo === 'receita' ? <TrendingUp className="w-5 h-5 text-green-600 dark:text-green-400" /> : <TrendingDown className="w-5 h-5 text-red-600 dark:text-red-400" />}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold truncate">{transacao.descricao}</p>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                  <span className="font-mono font-bold bg-muted px-2 py-0.5 rounded">
                                    {transacao.data.split('T')[0].split('-').reverse().join('/')}
                                  </span>
                                  <Badge variant="secondary" className="font-normal">
                                    {transacao.nome_categoria}
                                  </Badge>
                                  {transacao.status === 'previsto' && (
                                    <span className="text-primary font-medium flex items-center gap-1">
                                      <AlertCircle className="w-3 h-3" /> Previsto
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="text-right pl-4 shrink-0">
                              <p className={`font-bold ${transacao.tipo === 'receita' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                {transacao.tipo === 'despesa' ? '-' : '+'}{formatarMoeda(transacao.valor)}
                              </p>

                              {/* Indicador de Evolução do Saldo (Linha do Tempo) */}
                              <div className="mt-1 flex justify-end">
                                <span
                                  title="Saldo acumulado após este lançamento"
                                  className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md border ${
                                    saldoPositivo
                                      ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                                      : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20'
                                  }`}
                                >
                                  Saldo: {formatarMoeda(transacao.saldoAcumuladoLinha)}
                                </span>
                              </div>

                              <div className="flex justify-end gap-1 mt-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                                <QuickDateButton
                                  currentData={transacao.data}
                                  onUpdate={(novaData) => handleAlterarData(transacao.id, novaData)}
                                />
                                {transacao.status === 'previsto' ? (
                                  <Button size="icon" variant="ghost" className="h-7 w-7 hover:text-green-600" onClick={() => handleEfetivar(transacao.id)} title="Confirmar Pagamento">
                                    <CheckCircle2 className="w-4 h-4" />
                                  </Button>
                                ) : (
                                  <Button size="icon" variant="ghost" className="h-7 w-7 hover:text-amber-500" onClick={() => handleReverter(transacao.id)} title="Reverter para Previsto">
                                    <Undo2 className="w-4 h-4" />
                                  </Button>
                                )}
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleEditar(transacao)}>
                                  <Pencil className="w-3.5 h-3.5" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 hover:text-destructive" onClick={() => handleRemover(transacao.id)}>
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default Acompanhamento;
