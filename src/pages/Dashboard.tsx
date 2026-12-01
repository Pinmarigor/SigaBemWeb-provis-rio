import type { ReactNode } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, PieChart, Pie, Cell } from 'recharts';
import { Users, Bus, Activity, Route } from 'lucide-react';

const format = (value: number) => value.toLocaleString('pt-BR');
const dateLabel = (date: string) => { const [year, month, day] = date.split('-'); return year && month && day ? `${day}/${month}` : date; };
type Slice = { name: string; value: number; color: string };

function Donut({ title, items }: { title: string; items: Slice[] }) {
  const nonzero = items.filter(item => item.value > 0);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  return <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
    <h2 className="text-lg font-semibold mb-4 text-gray-700">{title}</h2>
    {total === 0 ? <p className="h-72 flex items-center justify-center text-gray-500">Nenhuma solicitação registrada.</p> : <>
      <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart>
        <Pie data={nonzero} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%">{nonzero.map(item => <Cell key={item.name} fill={item.color} />)}</Pie>
        <Tooltip formatter={(value) => { const n = Number(value); return `${format(n)} (${(n / total * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)`; }} />
        <Legend formatter={(value) => { const item = nonzero.find(entry => entry.name === value); return item ? `${value}: ${format(item.value)} (${(item.value / total * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%)` : value; }} />
      </PieChart></ResponsiveContainer></div>
    </>}
  </div>;
}

export default function Dashboard() {
  const { data, loading, error } = useDashboardData();
  if (loading) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-green" /></div>;
  if (error || !data) return <div className="flex items-center justify-center h-full text-red-500">{error || 'Dados não encontrados'}</div>;
  const o = data.requestOutcomes, s = data.requestSources;
  return <div className="p-4 md:p-8 bg-gray-50 min-h-screen"><div className="max-w-7xl mx-auto">
    <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6">Dashboard de Operações</h1>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <Card title="Usuários Cadastrados" value={data.totalUsers} icon={<Users className="text-blue-500" />} />
      <Card title="Total de Solicitações" value={data.totalRequests} icon={<Activity className="text-green-500" />} />
      <Card title="Linhas Ativas" value={data.totalActiveLines} icon={<Route className="text-purple-500" />} />
      <Card title="Ônibus Online" value={data.totalOnlineBuses} icon={<Bus className="text-orange-500" />} />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold mb-4 text-gray-700">Histórico de Solicitações (Últimos 7 dias)</h2>
        <div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={data.requestHistory}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="date" tickFormatter={dateLabel} tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} /><Tooltip labelFormatter={label => dateLabel(String(label))} /><Legend />
          <Line type="monotone" dataKey="requests" name="Solicitações" stroke="#3b82f6" strokeWidth={2} /><Line type="monotone" dataKey="embarked" name="Encerradas com embarque" stroke="#22c55e" strokeWidth={2} />
        </LineChart></ResponsiveContainer></div>
        <p className="text-xs text-gray-500 mt-2">Embarques agrupados pela data de criação da solicitação.</p>
      </div>
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100"><h2 className="text-lg font-semibold mb-4 text-gray-700">Linhas Mais Solicitadas</h2>
        {data.topLines.length === 0 ? <p className="h-72 flex items-center justify-center text-gray-500">Nenhuma linha encontrada.</p> : <div style={{ height: Math.max(288, data.topLines.length * 40) }}><ResponsiveContainer width="100%" height="100%"><BarChart data={data.topLines} layout="vertical" margin={{ left: 10 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" /><YAxis dataKey="name" type="category" width={140} tick={{ fontSize: 10 }} interval={0} /><Tooltip /><Bar dataKey="requestCount" name="Solicitações" fill="#22c55e" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer></div>}
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
      <Donut title="Desfecho das solicitações" items={[{name:'Canceladas',value:o.cancelled,color:'#ef4444'},{name:'Embarques registrados',value:o.embarked,color:'#22c55e'},{name:'Linha incorreta',value:o.wrongLine,color:'#f97316'},{name:'Em andamento',value:o.active,color:'#3b82f6'},{name:'Sem motivo registrado',value:o.unknown,color:'#6b7280'},{name:'Outros',value:o.other,color:'#a855f7'}]} />
      <Donut title="Origem das solicitações" items={[{name:'Aplicativo Mobile',value:s.mobile,color:'#22c55e'},{name:'Aplicativo Parada',value:s.stop,color:'#3b82f6'},{name:'Sem origem registrada',value:s.unknown,color:'#6b7280'},{name:'Outros',value:s.other,color:'#a855f7'}]} />
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Ranking title="Ranking de Linhas" headers={['Linha', 'Solicitações', 'Embarques registrados']} rows={data.topLines.map(line => ({ id: line.id, cells: [line.name, format(line.requestCount), format(line.embarkedCount)] }))} />
      <Ranking title="Ranking de Paradas" headers={['Parada / Estação', 'Solicitações']} rows={data.topStops.map(stop => ({ id: stop.id, cells: [stop.name, format(stop.requestCount)] }))} />
    </div>
  </div></div>;
}
function Card({ title, value, icon }: { title: string; value: number; icon: ReactNode }) {
  return <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4"><div className="p-3 bg-gray-50 rounded-lg">{icon}</div><div><p className="text-sm text-gray-500 font-medium">{title}</p><p className="text-2xl font-bold text-gray-800">{format(value)}</p></div></div>;
}
function Ranking({ title, headers, rows }: { title: string; headers: string[]; rows: { id: string; cells: string[] }[] }) {
  return <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"><div className="p-4 border-b border-gray-100"><h2 className="text-lg font-semibold text-gray-700">{title}</h2></div><div className="overflow-x-auto"><table className="w-full text-left border-collapse"><thead><tr className="bg-gray-50 text-gray-500 text-sm">{headers.map((h, i) => <th key={h} className={`p-4 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{rows.length === 0 ? <tr><td colSpan={headers.length} className="p-4 text-sm text-gray-500">Nenhum resultado encontrado.</td></tr> : rows.map(row => <tr key={row.id} className="hover:bg-gray-50 transition-colors">{row.cells.map((cell, i) => <td key={headers[i]} className={`p-4 text-sm ${i ? 'text-right text-gray-600' : 'font-medium text-gray-700'}`}>{cell}</td>)}</tr>)}</tbody></table></div></div>;
}
