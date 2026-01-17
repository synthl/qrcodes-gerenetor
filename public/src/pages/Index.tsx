import { useState, useMemo, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PieChart,
  Pie,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import {
  Upload,
  FileJson,
  Download,
  BarChart3,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "sonner";
import html2canvas from "html2canvas";

const COLORS = [
  "hsl(214, 85%, 45%)",
  "hsl(142, 76%, 36%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(280, 65%, 60%)",
  "hsl(190, 85%, 45%)",
];

interface Ticket {
  id: string;
  prefix: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  creator: string;
  customer: string;
  status: string;
  priority: string;
  type: string;
  service: string;
  servicetopic: string;
  department: string;
  contact: string;
  responsible: string | null;
  team: string;
  searchid: string;
  source?: string;
  [key: string]: any;
}

interface FiltersType {
  customer: string;
  service: string;
  dateFrom: string;
  dateTo: string;
  analyst: string;
  type: string;
  priority: string;
  department: string;
}

const Index = () => {
  const [data, setData] = useState<{ data: Ticket[] } | null>(null);
  const [filters, setFilters] = useState<FiltersType>({
    customer: "all",
    service: "all",
    dateFrom: "",
    dateTo: "",
    analyst: "all",
    type: "all",
    priority: "all",
    department: "all",
  });
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (json.data && Array.isArray(json.data)) {
          setData(json);
          toast.success("Arquivo carregado com sucesso!", {
            description: `${json.data.length} chamados encontrados`,
          });
        } else {
          toast.error("Formato JSON inválido", {
            description: "O arquivo deve conter um objeto com propriedade 'data'",
          });
        }
      } catch (error) {
        toast.error("Erro ao ler arquivo", {
          description: "Verifique se o arquivo é um JSON válido",
        });
      }
    };
    reader.readAsText(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/json": [".json"],
    },
    maxFiles: 1,
  });

  const filteredTickets = useMemo(() => {
    if (!data) return [];

    return data.data.filter((ticket) => {
      if (filters.customer !== "all" && ticket.customer !== filters.customer) return false;
      if (filters.service !== "all" && ticket.service !== filters.service) return false;
      if (filters.type !== "all" && ticket.type !== filters.type) return false;
      if (filters.priority !== "all" && ticket.priority !== filters.priority) return false;
      if (filters.department !== "all" && ticket.department !== filters.department) return false;
      if (
        filters.analyst !== "all" &&
        ticket.responsible !== filters.analyst &&
        ticket.team !== filters.analyst
      )
        return false;

      if (filters.dateFrom) {
        const ticketDate = new Date(ticket.created_at);
        const fromDate = new Date(filters.dateFrom);
        if (ticketDate < fromDate) return false;
      }

      if (filters.dateTo) {
        const ticketDate = new Date(ticket.updated_at);
        const toDate = new Date(filters.dateTo);
        toDate.setHours(23, 59, 59);
        if (ticketDate > toDate) return false;
      }

      return true;
    });
  }, [data, filters]);

  const uniqueValues = useMemo(() => {
    if (!data)
      return {
        customers: [],
        services: [],
        analysts: [],
        types: [],
        priorities: [],
        departments: [],
      };

    const tickets = data.data;
    return {
      customers: [...new Set(tickets.map((t) => t.customer))].filter(Boolean).sort(),
      services: [...new Set(tickets.map((t) => t.service))].filter(Boolean).sort(),
      analysts: [...new Set(tickets.flatMap((t) => [t.responsible, t.team].filter(Boolean)))].sort(),
      types: [...new Set(tickets.map((t) => t.type))].filter(Boolean).sort(),
      priorities: [...new Set(tickets.map((t) => t.priority))].filter(Boolean).sort(),
      departments: [...new Set(tickets.map((t) => t.department))].filter(Boolean).sort(),
    };
  }, [data]);

  const kpis = useMemo(() => {
    if (!filteredTickets.length) return { total: 0, urgent: 0, closed: 0, avgTime: "0 dias, 0 horas e 0 minutos" };

    const urgent = filteredTickets.filter((t) =>
      t.priority && ["urgente", "alta"].includes(t.priority.toLowerCase())
    ).length;
    const closed = filteredTickets.filter((t) =>
      t.status && ["fechada", "cancelada", "resolvida"].includes(t.status.toLowerCase())
    ).length;

    const times = filteredTickets
      .filter((t) => t.created_at && t.updated_at)
      .map((t) => {
        const created = new Date(t.created_at).getTime();
        const updated = new Date(t.updated_at).getTime();
        return (updated - created) / (1000 * 60); // minutos
      });

    const avgMinutes = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
    
    const days = Math.floor(avgMinutes / (60 * 24));
    const hours = Math.floor((avgMinutes % (60 * 24)) / 60);
    const minutes = Math.floor(avgMinutes % 60);
    
    const avgTime = `${days} dias, ${hours} horas e ${minutes} minutos`;

    return { total: filteredTickets.length, urgent, closed, avgTime };
  }, [filteredTickets]);

  const chartData = useMemo(() => {
    if (!filteredTickets.length)
      return {
        priorityData: [],
        requesterData: [],
        departmentData: [],
        attendanceData: [],
        topicServiceData: [],
        timelineData: [],
      };

    const priorityCount: Record<string, number> = {};
    filteredTickets.forEach((t) => {
      priorityCount[t.priority] = (priorityCount[t.priority] || 0) + 1;
    });
    const priorityData = Object.entries(priorityCount).map(([name, value]) => ({
      name,
      value,
      percentage: `${((value / filteredTickets.length) * 100).toFixed(1)}%`,
    }));

    const requesterCount: Record<string, number> = {};
    filteredTickets.forEach((t) => {
      if (t.contact) requesterCount[t.contact] = (requesterCount[t.contact] || 0) + 1;
    });
    const requesterData = Object.entries(requesterCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const departmentCount: Record<string, number> = {};
    filteredTickets.forEach((t) => {
      if (t.department) departmentCount[t.department] = (departmentCount[t.department] || 0) + 1;
    });
    const departmentData = Object.entries(departmentCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const attendanceCount = { Remoto: 0, Presencial: 0 };
    filteredTickets.forEach((t) => {
      const source = t.source?.toLowerCase() || "";
      if (source.includes("api") || source.includes("email")) {
        attendanceCount.Remoto++;
      } else {
        attendanceCount.Presencial++;
      }
    });
    const attendanceData = Object.entries(attendanceCount).map(([name, value]) => ({
      name,
      value,
      percentage: `${((value / filteredTickets.length) * 100).toFixed(1)}%`,
    }));

    const topicCount: Record<string, number> = {};
    filteredTickets.forEach((t) => {
      if (t.servicetopic) topicCount[t.servicetopic] = (topicCount[t.servicetopic] || 0) + 1;
    });
    const topicServiceData = Object.entries(topicCount)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const createdByDate: Record<string, number> = {};
    const updatedByDate: Record<string, number> = {};
    filteredTickets.forEach((t) => {
      const createdDate = t.created_at?.split(" ")[0];
      const updatedDate = t.updated_at?.split(" ")[0];
      if (createdDate) createdByDate[createdDate] = (createdByDate[createdDate] || 0) + 1;
      if (updatedDate) updatedByDate[updatedDate] = (updatedByDate[updatedDate] || 0) + 1;
    });
    const allDates = [...new Set([...Object.keys(createdByDate), ...Object.keys(updatedByDate)])].sort();
    const timelineData = allDates.map((date) => ({
      date: new Date(date).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
      criados: createdByDate[date] || 0,
      atualizados: updatedByDate[date] || 0,
    }));

    return {
      priorityData,
      requesterData,
      departmentData,
      attendanceData,
      topicServiceData,
      timelineData,
    };
  }, [filteredTickets]);

  const handleFilterChange = (key: keyof FiltersType, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleExportImage = async () => {
    toast.promise(
      (async () => {
        const indicatorsSection = document.querySelector(".indicators-section") as HTMLElement;
        const tableSection = document.querySelector(".table-section") as HTMLElement;
        
        if (!indicatorsSection || !tableSection) {
          throw new Error("Seções não encontradas");
        }

        // Exportar indicadores
        const indicatorsCanvas = await html2canvas(indicatorsSection, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
        });

        await new Promise<void>((resolve) => {
          indicatorsCanvas.toBlob((blob) => {
            if (!blob) throw new Error("Erro ao gerar imagem dos indicadores");
            
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `indicadores-${new Date().toISOString().split("T")[0]}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            resolve();
          }, "image/png", 1.0);
        });

        // Aguardar um pouco antes da segunda exportação
        await new Promise(resolve => setTimeout(resolve, 500));

        // Exportar tabela
        const tableCanvas = await html2canvas(tableSection, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
        });

        await new Promise<void>((resolve) => {
          tableCanvas.toBlob((blob) => {
            if (!blob) throw new Error("Erro ao gerar imagem da tabela");
            
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `lista-chamados-${new Date().toISOString().split("T")[0]}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            resolve();
          }, "image/png", 1.0);
        });
      })(),
      {
        loading: "Gerando imagens...",
        success: "Imagens exportadas com sucesso!",
        error: "Erro ao gerar imagens",
      }
    );
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR") + " " + date.toLocaleTimeString("pt-BR");
  };

  const getPriorityVariant = (priority: string | null) => {
    if (!priority) return "secondary";
    switch (priority.toLowerCase()) {
      case "urgente":
        return "destructive";
      case "alta":
        return "default";
      default:
        return "secondary";
    }
  };

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortOrder("asc");
    }
  };

  const sortedTickets = useMemo(() => {
    if (!sortKey) return filteredTickets;

    return [...filteredTickets].sort((a, b) => {
      let aValue = a[sortKey];
      let bValue = b[sortKey];

      // Handle null/undefined values
      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      // Convert to string for comparison
      aValue = String(aValue).toLowerCase();
      bValue = String(bValue).toLowerCase();

      if (sortOrder === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }, [filteredTickets, sortKey, sortOrder]);

  const SortIcon = ({ columnKey }: { columnKey: string }) => {
    if (sortKey !== columnKey) {
      return <ArrowUpDown className="h-4 w-4 ml-1 inline" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-4 w-4 ml-1 inline" />
    ) : (
      <ArrowDown className="h-4 w-4 ml-1 inline" />
    );
  };

  if (!data) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <BarChart3 className="h-12 w-12 text-primary" />
              <h1 className="text-4xl font-bold">Dashboard de KPIs</h1>
            </div>
            <p className="text-muted-foreground text-lg">Sistema de análise de chamados para gestão de TI</p>
          </div>
          <div className="max-w-2xl mx-auto">
            <Card
              {...getRootProps()}
              className={`border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-muted-foreground/25 hover:border-primary/50"
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-2">
                {isDragActive ? (
                  <Upload className="h-12 w-12 text-primary animate-bounce" />
                ) : (
                  <FileJson className="h-12 w-12 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium">
                    {isDragActive ? "Solte o arquivo aqui" : "Arraste o arquivo JSON aqui"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">ou clique para selecionar</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex items-center justify-between pdf-section">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <BarChart3 className="h-8 w-8 text-primary" />
              Dashboard de KPIs
            </h1>
            <p className="text-muted-foreground mt-1">Análise de {filteredTickets.length} chamados</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setData(null)}>
              Novo Arquivo
            </Button>
            <Button onClick={handleExportImage} className="gap-2">
              <Download className="h-4 w-4" />
              Exportar PNG
            </Button>
          </div>
        </div>

        <div className="pdf-section">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Filtros</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customer">Cliente</Label>
                <Select value={filters.customer} onValueChange={(value) => handleFilterChange("customer", value)}>
                  <SelectTrigger id="customer">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueValues.customers.map((customer) => (
                      <SelectItem key={customer} value={customer}>
                        {customer}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="service">Serviço</Label>
                <Select value={filters.service} onValueChange={(value) => handleFilterChange("service", value)}>
                  <SelectTrigger id="service">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueValues.services.map((service) => (
                      <SelectItem key={service} value={service}>
                        {service}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Tipo</Label>
                <Select value={filters.type} onValueChange={(value) => handleFilterChange("type", value)}>
                  <SelectTrigger id="type">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueValues.types.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Prioridade</Label>
                <Select value={filters.priority} onValueChange={(value) => handleFilterChange("priority", value)}>
                  <SelectTrigger id="priority">
                    <SelectValue placeholder="Todas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    {uniqueValues.priorities.map((priority) => (
                      <SelectItem key={priority} value={priority}>
                        {priority}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Departamento</Label>
                <Select value={filters.department} onValueChange={(value) => handleFilterChange("department", value)}>
                  <SelectTrigger id="department">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueValues.departments.map((department) => (
                      <SelectItem key={department} value={department}>
                        {department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="analyst">Analista</Label>
                <Select value={filters.analyst} onValueChange={(value) => handleFilterChange("analyst", value)}>
                  <SelectTrigger id="analyst">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {uniqueValues.analysts.map((analyst) => (
                      <SelectItem key={analyst} value={analyst}>
                        {analyst}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateFrom">Data Início</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateTo">Data Fim</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                />
              </div>
            </div>
          </Card>
        </div>

        <div className="indicators-section space-y-6">
          <div className="pdf-section">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-6 bg-gradient-to-br from-primary/10 to-primary/5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total de Chamados</p>
                    <p className="text-3xl font-bold mt-2">{kpis.total}</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-primary" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-destructive/10 to-destructive/5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Urgentes</p>
                    <p className="text-3xl font-bold mt-2">{kpis.urgent}</p>
                  </div>
                  <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-success/10 to-success/5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Finalizados</p>
                    <p className="text-3xl font-bold mt-2">{kpis.closed}</p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-success" />
                </div>
              </Card>

              <Card className="p-6 bg-gradient-to-br from-accent/10 to-accent/5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-muted-foreground mb-2">Tempo Médio</p>
                    <p className="text-sm md:text-base font-bold leading-tight break-words">{kpis.avgTime}</p>
                  </div>
                  <Clock className="h-8 w-8 text-accent flex-shrink-0" />
                </div>
              </Card>
            </div>
          </div>

          <div className="pdf-section">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Chamados por Prioridade</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData.priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) => `${name}: ${percentage}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Top Solicitantes</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.requesterData.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(214, 85%, 45%)">
                      <LabelList dataKey="value" position="right" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Chamados por Departamento</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.departmentData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(142, 76%, 36%)">
                      <LabelList dataKey="value" position="right" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Presencial vs Remoto</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData.attendanceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percentage }) => `${name}: ${percentage}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {chartData.attendanceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Chamados por Tópico</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.topicServiceData.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(38, 92%, 50%)">
                      <LabelList dataKey="value" position="right" fontSize={12} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Timeline: Criação vs Atualização</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData.timelineData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" angle={-45} textAnchor="end" height={80} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="criados"
                      stroke="hsl(214, 85%, 45%)"
                      strokeWidth={2}
                      name="Criados"
                    />
                    <Line
                      type="monotone"
                      dataKey="atualizados"
                      stroke="hsl(142, 76%, 36%)"
                      strokeWidth={2}
                      name="Atualizados"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </div>
          </div>
        </div>

        <div className="table-section">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">Listagem de Chamados</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("searchid")}>
                      Protocolo <SortIcon columnKey="searchid" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("title")}>
                      Descrição <SortIcon columnKey="title" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("servicetopic")}>
                      Tópico <SortIcon columnKey="servicetopic" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("service")}>
                      Serviço <SortIcon columnKey="service" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("priority")}>
                      Prioridade <SortIcon columnKey="priority" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("status")}>
                      Situação <SortIcon columnKey="status" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("type")}>
                      Tipo <SortIcon columnKey="type" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("created_at")}>
                      Criado em <SortIcon columnKey="created_at" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("updated_at")}>
                      Atualizado em <SortIcon columnKey="updated_at" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("contact")}>
                      Solicitante <SortIcon columnKey="contact" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("department")}>
                      Departamento <SortIcon columnKey="department" />
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => handleSort("responsible")}>
                      Analista <SortIcon columnKey="responsible" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTickets.map((ticket) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-medium">{ticket.searchid}</TableCell>
                      <TableCell className="max-w-md truncate">{ticket.title}</TableCell>
                      <TableCell>{ticket.servicetopic || "-"}</TableCell>
                      <TableCell>{ticket.service || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={getPriorityVariant(ticket.priority)}>{ticket.priority}</Badge>
                      </TableCell>
                      <TableCell>{ticket.status || "-"}</TableCell>
                      <TableCell>{ticket.type || "-"}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(ticket.created_at)}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDate(ticket.updated_at)}</TableCell>
                      <TableCell>{ticket.contact || "-"}</TableCell>
                      <TableCell>{ticket.department || "-"}</TableCell>
                      <TableCell>{ticket.responsible || ticket.team || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
