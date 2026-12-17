/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  RefreshCw, 
  Clock, 
  Calendar, 
  Phone, 
  CheckCircle2, 
  XCircle, 
  Clock4, 
  ChevronRight,
  Menu,
  X,
  Bell,
  Check,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp
} from 'lucide-react';

import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';

const SYNC_SECONDS = 30;

type AppointmentStatus = 'Agendado' | 'Realizado' | 'Cancelado' | 'todos';

interface Appointment {
  id: number;
  cliente_nome: string;
  telefone: string;
  servico: string;
  dia_semana: string;
  data: string;
  hora: string;
  status: string;
  lembrete_enviado: boolean;
}

const BarberScissors = ({ className }: { className?: string }) => (
  <motion.div
    animate={{ rotate: 360 }}
    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
    className={className}
  >
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <filter id="glow-silver" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
        <linearGradient id="blade-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00d4ff" />
          <stop offset="100%" stopColor="#e2e8f0" />
        </linearGradient>
      </defs>
      
      {/* Blade Bottom */}
      <g filter="url(#glow-silver)">
        <path 
          d="M48 50 L 85 75 Q 90 72 85 68 L 50 50 Z" 
          fill="url(#blade-grad)" 
          stroke="#00d4ff" 
          strokeWidth="0.5"
        />
        {/* Blade Top */}
        <path 
          d="M48 50 L 85 25 Q 90 28 85 32 L 50 50 Z" 
          fill="url(#blade-grad)" 
          stroke="#00d4ff" 
          strokeWidth="0.5"
        />
        {/* Pivot */}
        <circle cx="48" cy="50" r="3" fill="#00d4ff" stroke="#fff" strokeWidth="0.5" />
      </g>

      {/* Handles */}
      <g filter="url(#glow-red)">
        {/* Upper Handle */}
        <path 
          d="M48 50 L 30 35 Q 20 22 15 32 Q 10 45 28 48 Z" 
          fill="rgba(0,0,0,0.9)" 
          stroke="#ff3b3b" 
          strokeWidth="3.5" 
        />
        {/* Lower Handle */}
        <path 
          d="M48 50 L 30 65 Q 15 85 8 65 Q 5 45 28 55 Z" 
          fill="rgba(0,0,0,0.9)" 
          stroke="#ff3b3b" 
          strokeWidth="3.5" 
        />
      </g>
    </svg>
  </motion.div>
);

export default function App() {
  const [registries, setRegistries] = useState<Appointment[]>([]);
  const [justCompleted, setJustCompleted] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filter, setFilter] = useState<AppointmentStatus>('todos');
  const [search, setSearch] = useState('');
  const [countdown, setCountdown] = useState(SYNC_SECONDS);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // --- Clock & Sync Timer ---
  useEffect(() => {
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    const syncInterval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchData();
          return SYNC_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);

    fetchData();

    return () => {
      clearInterval(clockInterval);
      clearInterval(syncInterval);
    };
  }, []);

  const fetchData = async () => {
    setLoading(false);
    setSyncing(true);
    let data: Appointment[] | null = null;

    try {
      const response = await fetch('/api/appointments');
      const contentType = response.headers.get("content-type");
      
      if (response.ok) {
        if (contentType && contentType.includes("application/json")) {
          data = await response.json();
        } else {
          const text = await response.text();
          console.error("Expected JSON but received:", text.substring(0, 100));
          throw new Error("Received non-JSON response from server");
        }
      } else {
        let errorMsg = "API error";
        if (contentType && contentType.includes("application/json")) {
          const err = await response.json();
          errorMsg = JSON.stringify(err);
        } else {
          errorMsg = await response.text();
        }
        console.error("API Error:", response.status, errorMsg);
      }
    } catch (e) {
      console.error("Fetch failed:", e);
    } 

    if (data) {
      setRegistries(prevRegistries => {
        // Detectar transições de "Agendado" para "Realizado"
        const newlyCompleted: number[] = [];
        data!.forEach(newItem => {
          const fallbackId = `${newItem.cliente_nome}-${newItem.data}-${newItem.hora}`;
          const existing = prevRegistries.find(old => 
            (old.id === newItem.id || `${old.cliente_nome}-${old.data}-${old.hora}` === fallbackId)
          );
          
          if (existing && existing.status === 'Agendado' && newItem.status === 'Realizado') {
            newlyCompleted.push(newItem.id || 0);
          }
        });

        if (newlyCompleted.length > 0) {
          setJustCompleted(newlyCompleted);
          showToast(`🎉 ${newlyCompleted.length} serviço(s) concluído(s)!`);
          setTimeout(() => setJustCompleted([]), 4000);
        }
        return data!;
      });

      if (!loading) showToast("Sincronizado com sucesso!");
    }

    setLoading(false);
    setSyncing(false);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const filteredData = useMemo(() => {
    const query = search.toLowerCase();
    return registries.filter(item => {
      const matchFilter = filter === 'todos' || item.status === filter;
      const matchSearch = 
        (item.cliente_nome?.toLowerCase() || '').includes(query) ||
        (item.servico?.toLowerCase() || '').includes(query) ||
        (item.telefone || '').includes(query);
      return matchFilter && matchSearch;
    });
  }, [registries, filter, search]);

  const stats = useMemo(() => {
    const statusCounts = {
      Agendado: registries.filter(r => r.status === 'Agendado').length,
      Realizado: registries.filter(r => r.status === 'Realizado').length,
      Cancelado: registries.filter(r => r.status === 'Cancelado').length,
    };

    const serviceCounts: Record<string, number> = {};
    registries.forEach(r => {
      const name = r.servico || 'Padrão';
      serviceCounts[name] = (serviceCounts[name] || 0) + 1;
    });

    const serviceData = Object.entries(serviceCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    const statusData = [
      { name: 'Agendados', value: statusCounts.Agendado, color: '#00ff88' },
      { name: 'Realizados', value: statusCounts.Realizado, color: '#bf5fff' },
      { name: 'Cancelados', value: statusCounts.Cancelado, color: '#ff3b3b' },
    ].filter(d => d.value > 0);

    return {
      total: registries.length,
      agendados: statusCounts.Agendado,
      realizados: statusCounts.Realizado,
      cancelados: statusCounts.Cancelado,
      serviceData,
      statusData
    };
  }, [registries]);

  const getServiceStyle = (service: string) => {
    const s = service?.toLowerCase() || '';
    if (s.includes('combo')) return 'bg-neon-red/10 border-neon-red/40 text-neon-red shadow-[0_0_8px_rgba(255,59,59,0.2)]';
    if (s.includes('corte e barba') || (s.includes('corte') && s.includes('barba'))) return 'bg-neon-azure/10 border-neon-azure/40 text-neon-azure shadow-[0_0_8px_rgba(61,90,254,0.2)]';
    if (s.includes('corte infantil')) return 'bg-neon-purple/10 border-neon-purple/40 text-neon-purple shadow-[0_0_8px_rgba(191,95,255,0.2)]';
    if (s.includes('corte simples') || s.includes('corte')) return 'bg-neon-green/10 border-neon-green/40 text-neon-green shadow-[0_0_8px_rgba(0,255,136,0.2)]';
    if (s.includes('sobrancelha')) return 'bg-neon-cyan/10 border-neon-cyan/40 text-neon-cyan shadow-[0_0_8px_rgba(0,243,255,0.2)]';
    if (s.includes('barba')) return 'bg-neon-pink/10 border-neon-pink/40 text-neon-pink shadow-[0_0_8px_rgba(255,106,193,0.2)]';
    return 'bg-slate-800/10 border-slate-700 text-slate-400';
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Agendado':
        return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-neon-green/10 border border-neon-green/40 text-neon-green shadow-[0_0_10px_rgba(0,255,136,0.15)]"><div className="w-1.5 h-1.5 rounded-full bg-neon-green shadow-[0_0_5px_#00ff88]" /> Agendado</span>;
      case 'Realizado':
        return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-neon-purple/10 border border-neon-purple/40 text-neon-purple shadow-[0_0_10px_rgba(191,95,255,0.15)]"><div className="w-1.5 h-1.5 rounded-full bg-neon-purple shadow-[0_0_5px_#bf5fff]" /> Realizado</span>;
      case 'Cancelado':
        return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-neon-red/10 border border-neon-red/40 text-neon-red shadow-[0_0_10px_rgba(255,59,59,0.15)]"><div className="w-1.5 h-1.5 rounded-full bg-neon-red shadow-[0_0_5px_#ff3b3b]" /> Cancelado</span>;
      default:
        return <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs">{status}</span>;
    }
  };

  return (
    <div className="flex min-h-screen bg-[#020617] text-slate-100">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/80 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-black border-r border-neon-blue/20 p-8 flex flex-col items-center gap-8 transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <motion.div 
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="w-20 h-20 rounded-full border-2 border-neon-blue flex items-center justify-center shadow-[0_0_20px_rgba(0,212,255,0.3)]"
        >
          <BarberScissors className="w-12 h-12 drop-shadow-[0_0_8px_rgba(0,212,255,0.4)]" />
        </motion.div>
        
        <div className="text-center">
          <h2 className="text-2xl font-[900] tracking-tighter leading-tight">
            GARAGEM <span className="text-neon-blue neon-text-blue block">BARBER</span>
          </h2>
        </div>

        <div className="w-full h-px bg-neon-blue/10" />

        <div className="w-full bg-[#050a12] border border-neon-blue/20 rounded-xl p-4 text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Próximo Sync</p>
          <p className={`text-2xl font-black transition-colors ${countdown <= 3 ? 'text-neon-red neon-text-red animate-pulse' : 'text-neon-blue neon-text-blue'}`}>
            {countdown}s
          </p>
          <div className="mt-3 h-1 bg-slate-900 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: '100%' }}
              animate={{ width: `${(countdown / SYNC_SECONDS) * 100}%` }}
              className="h-full bg-gradient-to-r from-blue-600 to-neon-blue"
            />
          </div>
        </div>

        <div className="mt-auto w-full border border-dashed border-neon-blue/30 rounded-xl p-5 text-center">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] mb-1">HORÁRIO LOCAL</p>
          <p className="text-xl font-black text-neon-blue neon-text-blue font-mono tracking-wider">
            {currentTime.toLocaleTimeString('pt-BR')}
          </p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <div className={`w-2 h-2 rounded-full ${syncing ? 'bg-neon-blue' : 'bg-neon-green'} animate-pulse shadow-[0_0_8px_currentColor]`} />
            <span className="text-[9px] font-bold text-slate-500 tracking-widest uppercase">
              {syncing ? 'Sincronizando' : `Ativo ${currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 p-6 md:p-10 transition-all">
        {/* Mobile Header Link */}
        <div className="flex lg:hidden mb-6">
          <button 
            onClick={() => setSidebarOpen(true)}
            className="flex items-center gap-2 bg-slate-900 border border-neon-blue/20 px-4 py-2 rounded-lg text-neon-blue font-bold text-sm"
          >
            <Menu size={18} /> MENU
          </button>
        </div>

        {/* Top Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
          <div className="space-y-1">
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-neon-blue neon-text-blue uppercase italic">
              {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' })}
            </h1>
            <p className="text-xs md:text-sm text-slate-500 font-bold tracking-[0.3em] uppercase">
              Painel de Gestão · Garagem Barber
            </p>
          </div>
          
          <button 
            onClick={fetchData}
            disabled={syncing}
            className="group flex items-center gap-3 bg-transparent border-2 border-neon-blue px-6 py-3 rounded-xl font-black text-sm tracking-widest text-neon-blue hover:bg-neon-blue hover:text-black transition-all shadow-[0_0_20px_rgba(0,212,255,0.2)] hover:shadow-neon-blue/40 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 size-1.2 transition-transform group-hover:rotate-180 duration-500 ${syncing ? 'animate-spin' : ''}`} />
            ATUALIZAR AGORA
          </button>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-10">
          {[
            { label: 'Total', value: stats.total, color: 'blue', sub: 'Registros totais' },
            { label: 'Agendados', value: stats.agendados, color: 'green', sub: 'Em espera' },
            { label: 'Realizados', value: stats.realizados, color: 'purple', sub: 'Finalizados' },
            { label: 'Cancelados', value: stats.cancelados, color: 'red', sub: 'Faltas/Cancelados' },
          ].map((card, idx) => (
            <motion.div 
              key={card.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
              className={`relative overflow-hidden bg-bg-card border border-neon-${card.color}/30 rounded-2xl p-5 md:p-6 group active:scale-95 transition-all shadow-lg active:border-neon-${card.color}`}
            >
              <div className={`absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-neon-${card.color} to-transparent opacity-50`} />
              <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2 group-hover:text-slate-300 transition-colors">
                {card.label}
              </p>
              <div className="flex items-baseline gap-2">
                <span className={`text-3xl md:text-5xl font-black text-neon-${card.color} drop-shadow-[0_0_10px_rgba(var(--color-neon-${card.color}),0.5)]`}>
                  {card.value}
                </span>
              </div>
              <p className="hidden md:block text-[10px] font-medium text-slate-600 mt-2 italic">{card.sub}</p>
            </motion.div>
          ))}
        </div>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-10">
          {/* Service Distribution Bar Chart */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-bg-card border border-slate-800 p-5 md:p-6 rounded-3xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-neon-blue/10 border border-neon-blue/20 rounded-lg">
                <BarChart3 size={18} className="text-neon-blue" />
              </div>
              <h3 className="text-xs font-black tracking-widest text-slate-400 uppercase">Serviços Populares</h3>
            </div>
            
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.serviceData}>
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(0, 212, 255, 0.05)' }}
                    contentStyle={{ backgroundColor: '#000', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#00d4ff' }}
                  />
                  <Bar dataKey="value" fill="#00d4ff" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Status Pie Chart */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-bg-card border border-slate-800 p-5 md:p-6 rounded-3xl"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-neon-purple/10 border border-neon-purple/20 rounded-lg">
                <PieChartIcon size={18} className="text-neon-purple" />
              </div>
              <h3 className="text-xs font-black tracking-widest text-slate-400 uppercase">Status dos Agendamentos</h3>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.statusData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', border: '1px solid #1e293b', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}
                  />
                  <Legend 
                    verticalAlign="bottom" 
                    align="center"
                    formatter={(value) => <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

        {/* Filters and Search */}
        <div className="space-y-6 mb-8">
          <div className="flex overflow-x-auto scrollbar-hide -mx-2 px-2 gap-3 md:flex-wrap">
            {[
              { id: 'todos', label: 'Todos', color: 'blue', indicator: '#00d4ff' },
              { id: 'Agendado', label: 'Agendado', color: 'green', indicator: '#00ff88' },
              { id: 'Realizado', label: 'Realizado', color: 'purple', indicator: '#bf5fff' },
              { id: 'Cancelado', label: 'Cancelado', color: 'red', indicator: '#ff3b3b' },
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => setFilter(btn.id as AppointmentStatus)}
                className={`flex-shrink-0 flex items-center gap-2 px-5 py-2.5 rounded-full text-[10px] font-black tracking-widest transition-all border ${
                  filter === btn.id 
                    ? `bg-neon-${btn.color}/10 border-neon-${btn.color} text-neon-${btn.color} shadow-[0_0_15px_rgba(var(--color-neon-${btn.color}),0.2)]` 
                    : 'bg-transparent border-slate-800 text-slate-500 hover:border-slate-600'
                }`}
              >
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: btn.indicator, boxShadow: `0 0 5px ${btn.indicator}` }} />
                {btn.label.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="relative group">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search size={18} className="text-slate-500 group-focus-within:text-neon-blue transition-colors" />
            </div>
            <input 
              type="text" 
              placeholder="Pesquisar por cliente, telefone ou serviço..."
              className="w-full bg-black border border-slate-800 group-focus-within:border-neon-blue/50 rounded-xl py-4 pl-12 pr-4 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-neon-blue/30 transition-all shadow-inner"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-bg-card border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          <div className="bg-slate-900/40 px-6 md:px-8 py-5 flex items-center justify-between border-b border-slate-800/50">
            <h3 className="text-[10px] font-black tracking-[0.3em] text-neon-blue uppercase">LISTA DE AGENDAMENTOS</h3>
            <span className="text-[10px] font-black tracking-widest text-slate-500 bg-black/40 px-3 py-1.5 rounded-lg border border-slate-800">
              {filteredData.length} {filteredData.length === 1 ? 'REGISTRO' : 'REGISTROS'}
            </span>
          </div>

          {/* Desktop Table View */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-black/20">
                  <th className="px-8 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase">Cliente / Contato</th>
                  <th className="px-6 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase">Serviço</th>
                  <th className="px-6 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase text-center">Horário</th>
                  <th className="px-6 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase text-center">Data</th>
                  <th className="px-6 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase text-center">Status</th>
                  <th className="px-8 py-5 text-[10px] font-black tracking-widest text-slate-500 uppercase text-right">Lembrete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                <AnimatePresence mode="popLayout">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <RefreshCw className="w-10 h-10 text-neon-blue animate-spin" />
                          <p className="text-xs font-black tracking-widest text-slate-500 animate-pulse">Sincronizando Banco de Dados...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <Search className="w-10 h-10 text-slate-800" />
                          <p className="text-xs font-black tracking-widest text-slate-500 italic">Nenhum registro encontrado para esta pesquisa</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((row, idx) => (
                      <motion.tr 
                        key={row.id || idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ 
                          opacity: 1, 
                          x: 0,
                          backgroundColor: justCompleted.includes(row.id) ? 'rgba(0, 255, 136, 0.15)' : 'transparent',
                          boxShadow: justCompleted.includes(row.id) ? 'inset 0 0 20px rgba(0, 255, 136, 0.1)' : 'none'
                        }}
                        transition={{ 
                          opacity: { delay: idx * 0.03 },
                          x: { delay: idx * 0.03 },
                          backgroundColor: { duration: 0.8, repeat: justCompleted.includes(row.id) ? 3 : 0, repeatType: 'reverse' }
                        }}
                        className={`group hover:bg-neon-blue/5 transition-all outline-none ${justCompleted.includes(row.id) ? 'relative after:absolute after:inset-0 after:border-2 after:border-neon-green/40 after:rounded-lg animate-pulse' : ''}`}
                      >
                        <td className="px-8 py-5">
                          <div>
                            <p className="text-sm font-black tracking-tight text-slate-100 group-hover:text-neon-blue transition-colors">{row.cliente_nome || '—'}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Phone size={10} className="text-slate-600" />
                              <span className="text-[11px] font-mono font-medium text-slate-500 tracking-tight">{row.telefone || '—'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`inline-block px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border ${getServiceStyle(row.servico)}`}>
                            {row.servico || 'PADRÃO'}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="text-lg font-black text-neon-blue neon-text-blue font-mono tracking-tighter">{row.hora || '--:--'}</span>
                            <span className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{row.dia_semana || '---'}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-center">
                          <p className="text-xs font-bold text-slate-400">{row.data || '--/--/----'}</p>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex justify-center">
                            {getStatusBadge(row.status)}
                          </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all ${
                            String(row.lembrete_enviado).toLowerCase() === 'confirmado'
                              ? 'bg-neon-green/5 border-neon-green/30 text-neon-green shadow-[0_0_8px_rgba(0,255,136,0.1)]' 
                              : String(row.lembrete_enviado).toLowerCase() === 'enviando'
                                ? 'bg-[#FFD600] border-[#FFD600] text-black shadow-[0_0_8px_rgba(255,214,0,0.3)]'
                                : 'bg-red-500/10 border-red-500/40 text-red-500'
                            }`}>
                            {String(row.lembrete_enviado).toLowerCase() === 'confirmado' ? (
                              <Check size={12} strokeWidth={4} />
                            ) : String(row.lembrete_enviado).toLowerCase() === 'enviando' ? (
                              <RefreshCw size={10} className="animate-spin" />
                            ) : (
                              <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_5px_#ff3b3b]" />
                            )}
                            {String(row.lembrete_enviado).toLowerCase() === 'confirmado' 
                              ? 'Confirmado' 
                              : String(row.lembrete_enviado).toLowerCase() === 'enviando' 
                                ? 'Enviando' 
                                : 'Pendente'}
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="lg:hidden p-4 space-y-4 max-h-[1000px] overflow-y-auto scrollbar-hide">
            <AnimatePresence mode="popLayout">
              {loading ? (
                <div className="py-20 text-center flex flex-col items-center gap-4">
                  <RefreshCw className="w-10 h-10 text-neon-blue animate-spin" />
                  <p className="text-[10px] font-black tracking-widest text-slate-500 uppercase">Sincronizando...</p>
                </div>
              ) : filteredData.length === 0 ? (
                <div className="py-20 text-center flex flex-col items-center gap-4">
                  <Search className="w-10 h-10 text-slate-800" />
                  <p className="text-[10px] font-black tracking-widest text-slate-500 uppercase italic">Nenhum registro</p>
                </div>
              ) : (
                filteredData.map((row, idx) => (
                  <motion.div
                    key={row.id || idx}
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ 
                      opacity: 1, 
                      scale: 1,
                      y: 0,
                      backgroundColor: justCompleted.includes(row.id) ? 'rgba(0, 255, 136, 0.05)' : '#000',
                      borderColor: justCompleted.includes(row.id) ? '#00ff88' : '#1e293b'
                    }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ 
                      delay: Math.min(idx * 0.05, 0.5),
                      duration: 0.3
                    }}
                    className={`relative p-5 rounded-3xl border active:bg-slate-900/50 transition-colors shadow-xl overflow-hidden group`}
                  >
                    {/* Status vertical line indicator */}
                    <div className={`absolute top-0 left-0 w-1.5 h-full ${
                      row.status === 'Agendado' ? 'bg-neon-green' : 
                      row.status === 'Realizado' ? 'bg-neon-purple' : 'bg-neon-red'
                    } opacity-60`} />
                    
                    <div className="flex justify-between items-start pl-2">
                      <div className="space-y-1">
                        <p className="text-lg font-black tracking-tighter text-white leading-tight group-active:text-neon-blue transition-colors">
                          {row.cliente_nome || '—'}
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="p-1 px-2 rounded-md bg-slate-900 border border-slate-800 flex items-center gap-1.5">
                            <Phone size={10} className="text-slate-500" />
                            <span className="text-[10px] font-mono font-bold text-slate-400 tracking-tight">{row.telefone || '—'}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="inline-block px-3 py-1 bg-black border border-neon-blue/30 rounded-lg shadow-[0_0_10px_rgba(0,212,255,0.1)]">
                          <p className="text-xl font-black text-neon-blue neon-text-blue font-mono leading-none tracking-tighter">{row.hora || '--:--'}</p>
                        </div>
                        <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mt-1.5">{row.dia_semana || '---'}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-4 mt-2 border-t border-slate-900/50 pl-2">
                      <span className={`px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${getServiceStyle(row.servico)}`}>
                        {row.servico || 'PADRÃO'}
                      </span>
                      {getStatusBadge(row.status)}
                      
                      <div className={`ml-auto flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[9px] font-black uppercase tracking-widest transition-all ${
                        String(row.lembrete_enviado).toLowerCase() === 'confirmado'
                          ? 'bg-neon-green/10 border-neon-green/30 text-neon-green shadow-[0_0_10px_rgba(0,255,136,0.1)]' 
                          : String(row.lembrete_enviado).toLowerCase() === 'enviando'
                            ? 'bg-[#FFD600] border-[#FFD600] text-black shadow-[0_0_10px_rgba(255,214,0,0.3)]'
                            : 'bg-red-500/20 border-red-500/40 text-red-500'
                        }`}>
                        {String(row.lembrete_enviado).toLowerCase() === 'confirmado' ? (
                          <Check size={12} strokeWidth={4} className="animate-pulse" />
                        ) : String(row.lembrete_enviado).toLowerCase() === 'enviando' ? (
                          <RefreshCw size={12} className="animate-spin" />
                        ) : (
                          <Clock4 size={12} />
                        )}
                        {String(row.lembrete_enviado).toLowerCase() === 'confirmado' 
                          ? 'Confirmado' 
                          : String(row.lembrete_enviado).toLowerCase() === 'enviando' 
                            ? 'Enviando' 
                            : 'Pendente'}
                      </div>
                    </div>

                    {/* Decorative element for justCompleted */}
                    <AnimatePresence>
                      {justCompleted.includes(row.id) && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 2 }}
                          className="absolute -top-4 -right-4 w-12 h-12 bg-neon-green/10 rounded-full blur-xl animate-pulse"
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-10 right-10 z-[100] bg-black border border-neon-green p-4 rounded-xl shadow-[0_0_30px_rgba(0,255,136,0.3)] flex items-center gap-4"
          >
            <div className="w-8 h-8 rounded-full bg-neon-green/20 flex items-center justify-center">
              <Check className="text-neon-green" size={18} />
            </div>
            <div>
              <p className="text-xs font-black text-neon-green tracking-widest uppercase">Sistema Atualizado</p>
              <p className="text-[10px] text-slate-500 font-medium">Dados sincronizados com sucesso</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
