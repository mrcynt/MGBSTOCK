import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Utensils,
  Calendar as CalendarIcon,
  History,
  Settings,
  Plus,
  Minus,
  Search,
  Download,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
  Edit3,
  FileText,
  Moon,
  Sun,
  Menu as MenuIcon,
  ShoppingCart,
  CheckCircle2,
  AlertCircle,
  PackageCheck,
  Receipt,
  Scale,
  SortAsc,
  SortDesc,
  CalendarDays,
  BrainCircuit,
  LogIn,
  LogOut,
  Mail,
  Lock,
  Image as ImageIcon,
  Clock,
  Bell,
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

// ============================================================================
// 1. KONFIGURASI SISTEM & DATABASE CLOUD
// ============================================================================
const GEMINI_API_KEY = '';
const ALLOWED_EMAILS = ['123', 'admin@mbgstock.com'];
const SHARED_PASSWORD = '123';

// URL GOOGLE APPS SCRIPT ANDA
const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbw2usOLvkUlk0EPHn4t6aUQgPSR-AtaU005Yqm8lfVMmtG7AQ0o4GUzwxxMS6R0s8Fn5g/exec';

// ============================================================================
// 2. FUNGSI UTILITAS
// ============================================================================

function getSafeText(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function formatIDR(val) {
  const num = parseFloat(val) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

function normalizeDate(d) {
  if (!d) return '';
  const str = String(d);
  try {
    const dateObj = new Date(str);
    if (!isNaN(dateObj.getTime())) {
      return `${dateObj.getFullYear()}-${String(
        dateObj.getMonth() + 1
      ).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    }
  } catch (e) {}
  return str;
}

function syncToCloud(action, sheet, data) {
  fetch(SCRIPT_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, sheet, data }),
  }).catch((err) => console.error('Cloud Sync Error:', err));
}

async function callGemini(prompt, systemInstruction = '') {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${GEMINI_API_KEY}`;
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    systemInstruction: { parts: [{ text: systemInstruction }] },
  };
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error('API Error');
    const result = await response.json();
    return result.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (e) {
    return 'Gagal menghubungi AI.';
  }
}

function exportToCSV(data, filename) {
  if (!data || data.length === 0) return;
  const headers = Object.keys(data[0]).join(',');
  const rows = data
    .map((obj) =>
      Object.values(obj)
        .map((val) => {
          let cleanVal = val;
          if (typeof val === 'object' && val !== null)
            cleanVal = JSON.stringify(val).replace(/"/g, '""');
          return `"${cleanVal}"`;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([headers + '\n' + rows], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ============================================================================
// 3. KOMPONEN UI DASAR
// ============================================================================

function SidebarLink({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        active
          ? 'bg-blue-600 text-white shadow-lg'
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
      }`}
    >
      {icon} <span className="font-bold text-sm">{getSafeText(label)}</span>
    </button>
  );
}

function StatCard({ label, value, icon, highlight }) {
  return (
    <div
      className={`bg-white dark:bg-slate-800 p-6 rounded-[2rem] border ${
        highlight
          ? 'border-rose-200 dark:border-rose-900 ring-4 ring-rose-500/5'
          : 'dark:border-slate-700 shadow-sm'
      }`}
    >
      <div className="flex items-center gap-4 text-left">
        <div
          className={`p-4 rounded-2xl ${
            highlight
              ? 'bg-rose-50 dark:bg-rose-900/30'
              : 'bg-slate-50 dark:bg-slate-900'
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            {getSafeText(label)}
          </p>
          <h3
            className={`text-2xl font-black ${
              highlight ? 'text-rose-600' : 'dark:text-white'
            }`}
          >
            {getSafeText(value)}
          </h3>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. VIEWS (HALAMAN TAMPILAN)
// ============================================================================

function LoginPage({ onLogin, error }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 font-sans relative">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 p-10 rounded-[3rem] shadow-2xl border dark:border-slate-800 animate-in zoom-in-95 relative z-10">
        <div className="text-center mb-10">
          <img
            src="https://lh3.googleusercontent.com/d/1oSmECjhuok8zuzuXk-YGnYchUPnzOn9d"
            alt="MBGSTOCK Logo"
            className="h-20 w-auto mx-auto mb-4 object-contain drop-shadow-md"
          />
          <h1 className="text-2xl font-black uppercase text-blue-600 dark:text-blue-400 tracking-tighter">
            MBGSTOCK
          </h1>
        </div>
        {error && (
          <div className="mb-6 p-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-100 dark:border-rose-900/30 rounded-2xl flex items-center gap-3 text-rose-600">
            <AlertCircle size={18} />
            <span className="text-xs font-bold uppercase text-left">
              {getSafeText(error)}
            </span>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onLogin(email, password);
          }}
          className="space-y-4"
        >
          <div className="space-y-2 text-left">
            <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest block">
              Email (Tes: 123)
            </label>
            <div className="relative">
              <Mail
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                required
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl dark:text-white border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20 font-bold"
                placeholder="123"
              />
            </div>
          </div>
          <div className="space-y-2 text-left">
            <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest block">
              Password (Tes: 123)
            </label>
            <div className="relative">
              <Lock
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl dark:text-white border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20 font-bold"
                placeholder="••••••••"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-5 bg-blue-600 text-white rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-blue-600/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
          >
            <LogIn size={18} /> Masuk ke Sistem
          </button>
        </form>
      </div>

      <div className="absolute bottom-6 right-8 text-[10px] font-black tracking-[0.2em] text-black/20 dark:text-white/10 pointer-events-none uppercase">
        created by MRC
      </div>
    </div>
  );
}

function DashboardView({ inventory, agenda }) {
  const todayObj = new Date();
  const todayStr = `${todayObj.getFullYear()}-${String(
    todayObj.getMonth() + 1
  ).padStart(2, '0')}-${String(todayObj.getDate()).padStart(2, '0')}`;
  const todayAgenda = useMemo(() => {
    return (agenda || [])
      .filter((a) => normalizeDate(a.date) === todayStr)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [agenda, todayStr]);

  const sortedInventory = useMemo(() => {
    return [...(inventory || [])]
      .sort((a, b) => parseFloat(b.stok || 0) - parseFloat(a.stok || 0))
      .slice(0, 7);
  }, [inventory]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <h1 className="text-3xl font-black uppercase tracking-tight dark:text-white">
        Dashboard
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StatCard
          label="Total Bahan Terdaftar"
          value={(inventory || []).length}
          icon={<ClipboardList className="text-blue-600" />}
        />
        <div className="bg-blue-600 p-8 rounded-[2.5rem] text-white flex flex-col gap-4 relative overflow-hidden shadow-xl min-h-[180px] text-left w-full">
          <Bell className="opacity-10 absolute -right-6 -bottom-6 size-32" />
          <div className="z-10 w-full text-left">
            <p className="text-[10px] font-black uppercase text-blue-200 tracking-[0.2em] mb-4 text-left">
              Pengingat Agenda Hari Ini
            </p>
            <div className="space-y-3 text-left w-full">
              {todayAgenda.length > 0 ? (
                todayAgenda.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 animate-in slide-in-from-right w-full"
                  >
                    <div className="p-2 bg-white/20 rounded-xl">
                      <Clock size={14} />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs font-black uppercase tracking-tight truncate">
                        {getSafeText(a.title, 'Kegiatan')}
                      </p>
                      <p className="text-[9px] font-bold opacity-60 uppercase">
                        {getSafeText(a.time)} WIB
                      </p>
                    </div>
                    {a.type === 'menu' && (
                      <Utensils size={14} className="opacity-40" />
                    )}
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-4 opacity-60 text-center w-full">
                  <CheckCircle2 size={24} className="mb-2" />
                  <p className="text-[10px] font-black uppercase tracking-widest">
                    Hari ini bebas tugas
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[2.5rem] border dark:border-slate-700 h-[350px]">
        <h4 className="text-sm font-black uppercase mb-6 dark:text-white opacity-50 tracking-widest px-2 text-left font-sans">
          Visualisasi Stok Utama
        </h4>
        <Bar
          data={{
            labels: sortedInventory.map((i) => getSafeText(i.nama, 'Item')),
            datasets: [
              {
                label: 'Stok',
                data: sortedInventory.map((i) => parseFloat(i.stok) || 0),
                backgroundColor: '#3b82f6',
                borderRadius: 10,
              },
            ],
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
          }}
        />
      </div>
    </div>
  );
}

function InventoryView({
  inventory,
  searchTerm,
  setSearchTerm,
  onMutate,
  onDelete,
  onEdit,
  sortConfig,
  setSortConfig,
  onExport,
}) {
  const toggleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };
  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-left">
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-2xl font-black uppercase dark:text-white tracking-tight">
            Inventori Stok
          </h2>
          <p className="text-xs text-slate-400 font-medium tracking-widest uppercase text-left block mt-1">
            Gudang Logistik Cloud
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onExport}
            className="bg-slate-100 dark:bg-slate-800 dark:text-white px-6 py-3 rounded-2xl text-xs font-black uppercase shadow-sm flex items-center gap-2 hover:bg-slate-200 transition-all font-sans font-bold"
          >
            <Download size={18} /> Export CSV
          </button>
          <button
            onClick={() => onMutate('MASUK')}
            className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase shadow-lg hover:bg-blue-700 active:scale-95 transition-all shadow-blue-500/20 font-sans font-bold"
          >
            <Plus size={18} /> Tambah Bahan
          </button>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border dark:border-slate-700 overflow-hidden shadow-sm font-sans">
        <div className="p-6 border-b dark:border-slate-700 flex flex-wrap gap-4 items-center">
          <div className="flex-1 flex items-center gap-4 bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border dark:border-slate-700">
            <Search className="text-slate-400" size={20} />
            <input
              placeholder="Cari bahan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-transparent outline-none dark:text-white font-medium"
            />
          </div>
          <div className="flex gap-2">
            {['nama', 'kategori', 'stok'].map((key) => (
              <button
                key={key}
                onClick={() => toggleSort(key)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border transition-all flex items-center gap-2 ${
                  sortConfig.key === key
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-slate-800 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                }`}
              >
                {getSafeText(key)}{' '}
                {sortConfig.key === key &&
                  (sortConfig.direction === 'asc' ? (
                    <SortAsc size={14} />
                  ) : (
                    <SortDesc size={14} />
                  ))}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto text-left">
          {inventory.length === 0 ? (
            <div className="p-10 text-center text-slate-400 italic font-black uppercase tracking-widest text-xs">
              Data Inventori Kosong
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b dark:border-slate-700 text-left">
                <tr>
                  <th className="p-6 px-8 text-left">Bahan Baku</th>
                  <th className="p-6 text-left">Kategori</th>
                  <th className="p-6 text-center">Stok</th>
                  <th className="p-6 text-left">Satuan</th>
                  <th className="p-6 text-right px-8">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-700 text-left">
                {inventory.map((i) => (
                  <tr
                    key={i.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/30 transition-colors text-left font-sans"
                  >
                    <td className="p-6 px-8 font-bold dark:text-white text-left">
                      {getSafeText(i.nama)}
                    </td>
                    <td className="p-6 text-[10px] font-black uppercase text-slate-500 text-left">
                      {getSafeText(i.kategori)}
                    </td>
                    <td className="p-6 font-black text-blue-600 text-center text-lg font-mono">
                      {getSafeText(i.stok)}
                    </td>
                    <td className="p-6 text-[10px] font-black uppercase text-slate-400 tracking-wider text-left">
                      {getSafeText(i.satuan)}
                    </td>
                    <td className="p-6 text-right px-8">
                      <div className="flex justify-end gap-2 text-left">
                        <button
                          onClick={() => onMutate('MASUK', i)}
                          className="p-2 text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl hover:bg-emerald-600 hover:text-white transition-colors shadow-sm"
                        >
                          <Plus size={14} />
                        </button>
                        <button
                          onClick={() => onMutate('KELUAR', i)}
                          className="p-2 text-rose-600 bg-rose-50 dark:bg-rose-900/20 rounded-xl hover:bg-rose-600 hover:text-white transition-colors shadow-sm"
                        >
                          <Minus size={14} />
                        </button>
                        <button
                          onClick={() => onEdit(i)}
                          className="p-2 text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-xl hover:bg-blue-600 hover:text-white transition-colors shadow-sm"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => onDelete(i.id)}
                          className="p-2 text-slate-400 bg-slate-50 dark:bg-slate-700 rounded-xl hover:bg-rose-600 hover:text-white transition-colors shadow-sm"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function ProcurementView({
  procurements,
  onAdd,
  onArrived,
  onDelete,
  onEdit,
  onDetail,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-left">
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-2xl font-black uppercase dark:text-white tracking-tight">
            Pembelanjaan
          </h2>
          <p className="text-sm text-slate-400 italic font-medium tracking-tight text-left block mt-1">
            Kelola rencana pengadaan logistik harian.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase shadow-lg active:scale-95 transition-all shadow-blue-500/20 flex items-center gap-2"
        >
          <Plus size={18} /> Buat Daftar Belanja
        </button>
      </div>
      {procurements.length === 0 ? (
        <div className="p-10 text-center text-slate-400 italic font-black uppercase tracking-widest text-xs border-2 border-dashed dark:border-slate-700 rounded-[3rem]">
          Belum ada daftar pembelanjaan
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
          {procurements.map((p) => (
            <div
              key={p.id}
              className={`bg-white dark:bg-slate-800 p-8 rounded-[3rem] border transition-all ${
                p.status === 'completed'
                  ? 'border-emerald-100 dark:border-emerald-900/30 shadow-none'
                  : 'dark:border-slate-700 shadow-sm'
              } flex flex-col group text-left`}
            >
              <span
                className={`text-[9px] font-black uppercase mb-2 tracking-[0.2em] ${
                  p.status === 'completed'
                    ? 'text-emerald-500'
                    : 'text-blue-500'
                }`}
              >
                {p.status === 'completed' ? 'Barang Sampai' : 'Logistik Plan'}
              </span>
              <h3 className="text-xl font-black uppercase dark:text-white leading-tight mb-4 truncate text-left w-full">
                {getSafeText(p.title, 'Belanja')}
              </h3>
              {p.status === 'completed' ? (
                <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 rounded-2xl border border-emerald-100 animate-in zoom-in-95 text-left mb-4">
                  <div className="flex items-center gap-2 text-emerald-600 font-black text-[10px] uppercase text-left">
                    <PackageCheck size={14} /> Selesai:{' '}
                    {p.completedAt
                      ? new Date(
                          p.completedAt.seconds * 1000
                        ).toLocaleDateString()
                      : '-'}
                  </div>
                </div>
              ) : (
                <div className="mt-4 text-left w-full">
                  <button
                    onClick={() => onArrived(p)}
                    className="w-full bg-blue-600 text-white py-3 rounded-xl text-[10px] font-black uppercase hover:bg-emerald-600 transition-colors shadow-lg flex items-center justify-center gap-2 mb-3 font-sans"
                  >
                    Konfirmasi Pesanan
                  </button>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 mt-auto pt-3 border-t dark:border-slate-700 text-left w-full">
                <button
                  onClick={() => onDetail(p)}
                  className="p-3 bg-slate-50 dark:bg-slate-700 dark:text-slate-200 rounded-xl flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm"
                  title="Detail & Export CSV"
                >
                  <FileText size={16} />
                </button>
                {p.status !== 'completed' ? (
                  <button
                    onClick={() => onEdit(p)}
                    className="p-3 bg-slate-50 dark:bg-slate-700 dark:text-slate-200 rounded-xl flex items-center justify-center hover:bg-blue-50 hover:text-blue-600 transition-colors shadow-sm"
                    title="Edit"
                  >
                    <Edit3 size={16} />
                  </button>
                ) : (
                  <div className="p-3 bg-slate-100 dark:bg-slate-900 rounded-xl flex items-center justify-center opacity-30 cursor-not-allowed">
                    <Edit3 size={16} className="text-slate-400" />
                  </div>
                )}
                <button
                  onClick={() => onDelete(p.id)}
                  className="p-3 bg-slate-50 dark:bg-slate-700 dark:text-slate-200 rounded-xl flex items-center justify-center hover:bg-rose-50 hover:text-rose-600 transition-colors shadow-sm"
                  title="Hapus"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MenusView({ menus, onAdd, onEdit, onDelete, onDetail, onExportAI }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-left">
      <div className="flex justify-between items-center text-left">
        <div>
          <h2 className="text-3xl font-black uppercase dark:text-white tracking-tight">
            Menu Kita
          </h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
            Katalog Riset Logistik
          </p>
        </div>
        <button
          onClick={onAdd}
          className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-xs font-black uppercase shadow-lg hover:bg-blue-700 transition-all shadow-blue-500/20 font-sans"
        >
          <Plus size={18} /> Menu Baru
        </button>
      </div>
      {menus.length === 0 ? (
        <div className="p-10 text-center text-slate-400 italic font-black uppercase tracking-widest text-xs border-2 border-dashed dark:border-slate-700 rounded-[3rem]">
          Belum ada katalog menu
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          {menus.map((m) => (
            <div
              key={m.id}
              className="bg-white dark:bg-slate-800 rounded-[3rem] border dark:border-slate-700 overflow-hidden group hover:shadow-2xl transition-all duration-500 flex flex-col shadow-sm text-left"
            >
              <div className="h-44 bg-slate-100 dark:bg-slate-900 flex items-center justify-center relative overflow-hidden text-left">
                {m.imageUrl ? (
                  <img
                    src={m.imageUrl}
                    alt={m.namaMenu}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <Utensils
                    className="text-slate-300 dark:text-slate-700"
                    size={64}
                  />
                )}
                <div className="absolute top-4 right-4 flex gap-2">
                  <button
                    onClick={() => onEdit(m)}
                    className="p-3 bg-white dark:bg-slate-800 rounded-xl text-slate-400 hover:text-blue-500 shadow-xl border dark:border-slate-700 transition-colors shadow-sm"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(m.id)}
                    className="p-3 bg-white dark:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-500 shadow-xl border dark:border-slate-700 transition-colors shadow-sm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="p-8 space-y-3 text-left">
                <h3 className="text-xl font-black uppercase dark:text-white mb-2 leading-tight text-left">
                  {getSafeText(m.namaMenu, 'Paket Menu')}
                </h3>
                <button
                  onClick={() => onDetail(m)}
                  className="w-full py-4 text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-2xl hover:bg-blue-600 hover:text-white transition-colors uppercase tracking-widest border border-blue-100 dark:border-blue-900/30 shadow-sm font-sans"
                >
                  Lihat Logistik
                </button>
                <button
                  onClick={() => onExportAI(m)}
                  className="w-full py-4 text-[10px] font-black text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl hover:bg-emerald-600 hover:text-white transition-colors uppercase tracking-widest border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-center gap-2 font-sans shadow-sm"
                >
                  <BrainCircuit size={16} /> Laporan AI (.doc)
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HistoryView({
  history,
  sortDirection,
  setSortDirection,
  filterDate,
  setFilterDate,
  onExportAll,
  onExportFiltered,
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-500 text-left">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-left">
        <h2 className="text-2xl font-black uppercase dark:text-white tracking-tight text-left">
          Riwayat Mutasi
        </h2>
        <div className="flex flex-wrap gap-2 text-left">
          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 border dark:border-slate-700 px-3 py-1.5 rounded-xl shadow-sm font-sans">
            <CalendarDays size={16} className="text-slate-400" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="bg-transparent text-[10px] font-black uppercase dark:text-slate-400 outline-none"
            />
            {filterDate && (
              <button
                onClick={() => setFilterDate('')}
                className="text-rose-500"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={onExportAll}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-800 dark:text-white rounded-xl text-[10px] font-black uppercase border border-slate-200 dark:border-slate-700 shadow-sm font-sans"
          >
            Export Semua
          </button>
          {filterDate && (
            <button
              onClick={onExportFiltered}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-black uppercase shadow-lg font-sans"
            >
              Export Tgl Ini
            </button>
          )}
          <button
            onClick={() =>
              setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
            }
            className="p-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl text-slate-400 hover:text-blue-500 transition-colors shadow-sm"
          >
            {sortDirection === 'desc' ? (
              <SortDesc size={18} />
            ) : (
              <SortAsc size={18} />
            )}
          </button>
        </div>
      </div>
      <div className="bg-white dark:bg-slate-800 rounded-[2.5rem] border dark:border-slate-700 overflow-hidden shadow-sm">
        <div className="overflow-x-auto text-left">
          {history.length === 0 ? (
            <div className="p-10 text-center text-slate-400 italic font-black uppercase tracking-widest text-xs">
              Riwayat Mutasi Kosong
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b dark:border-slate-700 text-left">
                <tr>
                  <th className="p-6 px-8 text-left">Waktu</th>
                  <th className="p-6 text-left">Bahan</th>
                  <th className="p-6 text-left">Tipe</th>
                  <th className="p-6 text-center">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y dark:divide-slate-700 text-left">
                {history.map((h) => (
                  <tr
                    key={h.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-900/20 transition-colors text-left font-sans"
                  >
                    <td className="p-6 px-8 text-[10px] text-slate-500 font-bold font-mono text-left">
                      {new Date(
                        (h.timestamp?.seconds || 0) * 1000
                      ).toLocaleString()}
                    </td>
                    <td className="p-6 font-bold dark:text-white text-left">
                      {getSafeText(h.nama, 'Item')}
                    </td>
                    <td className="p-6 text-left">
                      <span
                        className={`px-3 py-1 rounded-full text-[9px] font-black uppercase ${
                          h.tipe === 'MASUK'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-900/20'
                        }`}
                      >
                        {getSafeText(h.tipe, 'MUTASI')}
                      </span>
                    </td>
                    <td className="p-6 font-black dark:text-white text-center font-mono">
                      {getSafeText(h.jumlah, '0')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingsView({ isDarkMode, setIsDarkMode, onLogout }) {
  return (
    <div className="max-w-md bg-white dark:bg-slate-800 p-10 rounded-[3rem] border dark:border-slate-700 animate-in slide-in-from-left shadow-sm mx-auto mt-10 text-left">
      <h2 className="text-2xl font-black uppercase dark:text-white mb-6 tracking-tight text-left">
        Pengaturan
      </h2>
      <div className="space-y-4 text-left">
        <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border dark:border-slate-800 flex justify-between items-center group text-left">
          <div className="flex items-center gap-4 text-left">
            <div
              className={`p-3 rounded-xl ${
                isDarkMode
                  ? 'bg-blue-900 text-blue-400'
                  : 'bg-blue-100 text-blue-600'
              }`}
            >
              {isDarkMode ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <span className="font-bold dark:text-white text-left font-sans">
              Tema {isDarkMode ? 'Gelap' : 'Terang'}
            </span>
          </div>
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            className={`w-14 h-7 rounded-full flex items-center px-1 transition-colors ${
              isDarkMode ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow-md transition-transform transform ${
                isDarkMode ? 'translate-x-7' : 'translate-x-0'
              }`}
            ></div>
          </button>
        </div>
        <button
          onClick={onLogout}
          className="w-full p-6 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-3xl border border-rose-100 dark:border-rose-900/30 font-black uppercase text-xs flex items-center justify-center gap-3 hover:bg-rose-600 hover:text-white transition-colors font-sans"
        >
          <LogOut size={20} /> Keluar dari Akun
        </button>
        <p className="text-[10px] text-slate-400 px-2 italic font-medium uppercase tracking-widest text-center mt-4 font-mono w-full">
          MBGSTOCK V12.0-Cloud
        </p>
      </div>
    </div>
  );
}

function CalendarGrid({ agenda, menus, onAddAgenda, onDeleteAgenda }) {
  const [viewDate, setViewDate] = useState(new Date());
  const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();
  const prevMonth = () =>
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  const nextMonth = () =>
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthName = viewDate.toLocaleString('id-ID', { month: 'long' });
  const days = [];
  const numDays = daysInMonth(year, month);
  const startDay = firstDayOfMonth(year, month);
  for (let i = 0; i < startDay; i++) days.push(null);
  for (let d = 1; d <= numDays; d++) days.push(d);
  const isToday = (d) => {
    const today = new Date();
    return (
      d === today.getDate() &&
      month === today.getMonth() &&
      year === today.getFullYear()
    );
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-[3rem] border dark:border-slate-700 shadow-sm overflow-hidden animate-in fade-in duration-500 text-left font-sans">
      <div className="p-8 border-b dark:border-slate-700 flex flex-col md:flex-row justify-between items-center gap-6 bg-slate-50/50 dark:bg-slate-900/20 text-left w-full">
        <div>
          <h2 className="text-3xl font-black uppercase dark:text-white tracking-tighter text-left">
            {getSafeText(monthName)} {getSafeText(year)}
          </h2>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1 text-left">
            Manajemen Jadwal Produksi
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={prevMonth}
            className="p-3 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl text-slate-500 hover:text-blue-600 transition-all shadow-sm"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => setViewDate(new Date())}
            className="px-6 py-3 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-blue-600 transition-all shadow-sm"
          >
            Hari Ini
          </button>
          <button
            onClick={nextMonth}
            className="p-3 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-2xl text-slate-500 hover:text-blue-600 transition-all shadow-sm"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 border-b dark:border-slate-700 text-center font-bold">
        {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => (
          <div
            key={day}
            className="p-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]"
          >
            {getSafeText(day)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 auto-rows-[120px] md:auto-rows-[160px] text-left">
        {days.map((d, i) => {
          const dateStr = d
            ? `${year}-${String(month + 1).padStart(2, '0')}-${String(
                d
              ).padStart(2, '0')}`
            : '';
          const dayAgendas = d
            ? (agenda || []).filter((a) => normalizeDate(a.date) === dateStr)
            : [];
          return (
            <div
              key={i}
              className={`border-r border-b dark:border-slate-700 p-2 relative group transition-colors text-left ${
                d
                  ? 'hover:bg-blue-50/30 dark:hover:bg-blue-900/10'
                  : 'bg-slate-50/30 dark:bg-slate-900/10 opacity-20'
              }`}
            >
              {d && (
                <>
                  <div className="flex justify-between items-start text-left font-sans">
                    <span
                      className={`text-sm font-black p-2 rounded-xl inline-block font-mono ${
                        isToday(d)
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {getSafeText(d)}
                    </span>
                    <button
                      onClick={() => onAddAgenda(dateStr)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="mt-2 space-y-1 overflow-y-auto max-h-[80px] md:max-h-[110px] custom-scrollbar pr-1 text-left w-full">
                    {dayAgendas.map((item) => (
                      <div
                        key={item.id}
                        className={`p-1.5 rounded-lg text-[9px] font-bold border flex flex-col gap-0.5 group/item transition-all text-left ${
                          item.type === 'menu'
                            ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800 text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        <div className="flex justify-between items-start text-left">
                          <span className="truncate flex-1 uppercase tracking-tight text-left block w-full">
                            {getSafeText(item.title, 'Agenda')}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteAgenda(item.id);
                            }}
                            className="opacity-0 group-hover/item:opacity-100 text-rose-400 hover:text-rose-600 transition-colors"
                          >
                            <X size={10} />
                          </button>
                        </div>
                        <span className="text-[8px] opacity-60 flex items-center gap-1 font-mono text-left">
                          <Clock size={8} /> {getSafeText(item.time)}
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AgendaView({ agenda, menus, onAdd, onDelete }) {
  return (
    <div className="space-y-6 text-left w-full font-sans">
      <CalendarGrid
        agenda={agenda}
        menus={menus}
        onAddAgenda={onAdd}
        onDeleteAgenda={onDelete}
      />
    </div>
  );
}

// ============================================================================
// 5. MODALS (FORMULIR POP-UP)
// ============================================================================

function MutationModal({ type, initialData, items, onClose, onSubmit }) {
  const [formData, setFormData] = useState({
    itemId: initialData?.itemId || '',
    amount: initialData?.isEdit ? initialData.stok : '',
    name: initialData?.nama || '',
    category: initialData?.kategori || '',
    unit: initialData?.satuan || 'Kg',
    id: initialData?.id || null,
    isEdit: initialData?.isEdit || false,
    isNew: initialData?.itemId ? false : true,
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(type, formData);
        }}
        className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] w-full max-w-md relative z-10 space-y-6 shadow-2xl border dark:border-slate-700 animate-in zoom-in-95 text-left"
      >
        <h3 className="text-2xl font-black uppercase dark:text-white tracking-tight">
          Mutasi {getSafeText(type)}
        </h3>
        <div className="space-y-4">
          {!formData.isEdit && (
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold dark:text-white mb-2">
              <input
                type="checkbox"
                checked={formData.isNew}
                onChange={() =>
                  setFormData({ ...formData, isNew: !formData.isNew })
                }
                className="rounded-md w-4 h-4 border-slate-300"
              />{' '}
              Input Bahan Baru
            </label>
          )}
          {formData.isNew || formData.isEdit ? (
            <div className="space-y-3 text-left">
              <input
                required
                placeholder="Nama Bahan..."
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700"
              />
              <div className="grid grid-cols-2 gap-3 text-left">
                <input
                  required
                  placeholder="Kategori"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white text-xs border dark:border-slate-700"
                />
                <input
                  required
                  placeholder="Satuan"
                  value={formData.unit}
                  onChange={(e) =>
                    setFormData({ ...formData, unit: e.target.value })
                  }
                  className="p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white text-xs font-black uppercase border dark:border-slate-700"
                />
              </div>
            </div>
          ) : (
            <select
              required
              value={formData.itemId}
              onChange={(e) =>
                setFormData({ ...formData, itemId: e.target.value })
              }
              className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700"
            >
              <option value="">Pilih Bahan dari Gudang...</option>
              {(items || []).map((i) => (
                <option key={i.id} value={i.id}>
                  {getSafeText(i.nama)} ({getSafeText(i.stok)}{' '}
                  {getSafeText(i.satuan)})
                </option>
              ))}
            </select>
          )}
          <div className="relative font-mono">
            <input
              required
              type="number"
              step="0.01"
              value={formData.amount}
              onChange={(e) =>
                setFormData({ ...formData, amount: e.target.value })
              }
              className="w-full p-6 text-center text-4xl font-black bg-blue-50 dark:bg-slate-900 rounded-[2rem] dark:text-white border dark:border-slate-700"
            />
            <span className="absolute top-2 left-4 text-[8px] font-black text-blue-400 uppercase">
              Jumlah {getSafeText(type)}
            </span>
          </div>
        </div>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-4 bg-slate-100 dark:bg-slate-700 dark:text-white font-black rounded-2xl uppercase text-[10px]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black uppercase shadow-xl hover:bg-blue-700 active:scale-95 transition-all"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}

function ProcurementFormModal({ proc, menus, onClose, onSave }) {
  const [formData, setFormData] = useState(
    proc || {
      title:
        'Belanja ' +
        new Date().toLocaleDateString('id-ID', { weekday: 'long' }),
      items: [],
    }
  );
  const [selectedMenu, setSelectedMenu] = useState('');
  const [porsiImport, setPorsiImport] = useState(3000);
  const lastValidPorsiProc = useRef(3000);

  const handlePorsiChange = (val) => {
    const num = parseFloat(val);
    if (isNaN(num) || num <= 0) {
      setPorsiImport(val);
      return;
    }
    const ratio = num / lastValidPorsiProc.current;
    const updatedItems = (formData.items || []).map((item) => ({
      ...item,
      qty: parseFloat((parseFloat(item.qty || 0) * ratio).toFixed(2)),
    }));
    setFormData((prev) => ({ ...prev, items: updatedItems }));
    setPorsiImport(val);
    lastValidPorsiProc.current = num;
  };

  const handleImportMenu = () => {
    const m = (menus || []).find((x) => String(x.id) === String(selectedMenu));
    if (!m) return;
    const ratio =
      (parseFloat(porsiImport) || 3000) / (parseFloat(m.porsi) || 3000);
    const newItems = (m.bahanBaku || []).map((b) => ({
      name: b.name,
      category: 'Bahan Baku',
      qty: parseFloat((parseFloat(b.qty || 0) * ratio).toFixed(2)),
      unit: b.unit,
      price: 0,
    }));
    setFormData((prev) => ({
      ...prev,
      items: [...(prev.items || []), ...newItems],
    }));
  };

  const addItem = () =>
    setFormData((prev) => ({
      ...prev,
      items: [
        ...(prev.items || []),
        { name: '', category: 'Lain-lain', qty: 1, unit: 'Kg', price: 0 },
      ],
    }));
  const removeItem = (idx) =>
    setFormData((prev) => ({
      ...prev,
      items: (prev.items || []).filter((_, i) => i !== idx),
    }));

  const categorizedItems = useMemo(
    () =>
      (formData.items || []).reduce((acc, item) => {
        const cat = item.category || 'Lain-lain';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(item);
        return acc;
      }, {}),
    [formData.items]
  );
  const totalBiaya = (formData.items || []).reduce(
    (acc, i) => acc + parseFloat(i.qty || 0) * parseFloat(i.price || 0),
    0
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 text-left">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <div className="bg-white dark:bg-slate-800 rounded-[3rem] w-full max-w-5xl relative z-10 p-10 border dark:border-slate-700 shadow-2xl animate-in zoom-in-95 max-h-[90vh] overflow-hidden flex flex-col text-left">
        <div className="flex justify-between items-center mb-8 shrink-0">
          <div>
            <h3 className="text-3xl font-black uppercase dark:text-white">
              Daftar Pembelanjaan
            </h3>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
              Pengadaan Stok Bahan
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full dark:text-white hover:bg-rose-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="space-y-6 overflow-y-auto pr-4 custom-scrollbar flex-1 pb-10 text-left">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest">
                Judul Belanja
              </label>
              <input
                value={formData.title || ''}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700"
              />
            </div>
            <div className="space-y-2 text-left">
              <label className="text-[10px] font-black uppercase text-blue-500 flex items-center gap-1 px-2 tracking-widest font-bold">
                Porsi Produksi (Scaling){' '}
                <RotateCw size={10} className="animate-spin-slow" />
              </label>
              <div className="flex gap-2 font-mono text-left">
                <input
                  type="number"
                  value={porsiImport}
                  onChange={(e) => handlePorsiChange(e.target.value)}
                  className="w-24 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl text-center font-black dark:text-white border dark:border-slate-700"
                />
                <select
                  value={selectedMenu}
                  onChange={(e) => setSelectedMenu(e.target.value)}
                  className="flex-1 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold text-sm border dark:border-slate-700 font-sans"
                >
                  <option value="">Impor Menu...</option>
                  {(menus || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {getSafeText(m.namaMenu)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleImportMenu}
                  className="px-6 bg-emerald-600 text-white rounded-2xl font-black shadow-lg active:scale-95 transition-all"
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
          <div className="space-y-8 text-left">
            {(formData.items || []).map((item, idx) => (
              <div
                key={idx}
                className="bg-slate-50 dark:bg-slate-900 p-4 rounded-[1.5rem] border dark:border-slate-700 flex flex-wrap gap-3 items-center animate-in fade-in"
              >
                <input
                  placeholder="Nama Barang..."
                  value={item.name || ''}
                  onChange={(e) => {
                    const next = [...formData.items];
                    next[idx].name = e.target.value;
                    setFormData({ ...formData, items: next });
                  }}
                  className="flex-1 min-w-[150px] bg-transparent font-bold dark:text-white outline-none"
                />
                <input
                  placeholder="Kategori..."
                  value={item.category || ''}
                  onChange={(e) => {
                    const next = [...formData.items];
                    next[idx].category = e.target.value;
                    setFormData({ ...formData, items: next });
                  }}
                  className="w-28 text-[9px] uppercase font-black text-slate-400 bg-transparent outline-none focus:text-blue-500"
                />
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-2 rounded-xl border dark:border-slate-700 font-mono">
                  <input
                    type="number"
                    step="0.01"
                    value={item.qty || 0}
                    onChange={(e) => {
                      const next = [...formData.items];
                      next[idx].qty = e.target.value;
                      setFormData({ ...formData, items: next });
                    }}
                    className="w-16 text-center font-black dark:text-white bg-transparent outline-none"
                  />
                  <input
                    placeholder="Satuan"
                    value={item.unit || ''}
                    onChange={(e) => {
                      const next = [...formData.items];
                      next[idx].unit = e.target.value;
                      setFormData({ ...formData, items: next });
                    }}
                    className="w-12 text-[9px] uppercase font-black text-blue-600 border-l dark:border-slate-700 pl-2 font-sans"
                  />
                </div>
                <div className="flex items-center gap-2 bg-white dark:bg-slate-800 p-2 rounded-xl border dark:border-slate-700 font-mono">
                  <span className="text-[10px] font-black text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={item.price || 0}
                    onChange={(e) => {
                      const next = [...formData.items];
                      next[idx].price = e.target.value;
                      setFormData({ ...formData, items: next });
                    }}
                    className="w-24 text-right font-black dark:text-white bg-transparent outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(idx)}
                  className="p-2 text-rose-400 hover:text-rose-600"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={addItem}
            className="w-full py-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl text-slate-400 text-xs font-black uppercase hover:border-blue-500 transition-colors"
          >
            + Tambah Baris Manual
          </button>
        </div>
        <div className="pt-8 border-t dark:border-slate-700 shrink-0 flex justify-between items-center bg-white dark:bg-slate-800 text-left">
          <div>
            <p className="text-[10px] font-black uppercase text-slate-400 px-2">
              Estimasi Biaya
            </p>
            <p className="text-3xl font-black text-blue-600 font-mono">
              {formatIDR(totalBiaya)}
            </p>
          </div>
          <div className="flex gap-4 font-bold uppercase text-[10px]">
            <button
              onClick={onClose}
              className="px-8 py-4 bg-slate-100 dark:bg-slate-700 dark:text-white rounded-2xl hover:bg-slate-200 transition-all"
            >
              Batal
            </button>
            <button
              onClick={() => onSave(formData)}
              className="px-12 py-4 bg-blue-600 text-white rounded-2xl shadow-xl hover:bg-blue-700 transition-all"
            >
              Simpan Belanja
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProcurementDetailModal({ proc, onClose, onExport }) {
  const totalBiaya = (proc.items || []).reduce(
    (acc, i) => acc + parseFloat(i.price || 0) * parseFloat(i.qty || 0),
    0
  );
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 text-left font-sans">
      <div
        className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <div className="bg-white dark:bg-slate-800 p-12 rounded-[3.5rem] w-full max-w-4xl relative z-10 max-h-[90vh] overflow-y-auto border dark:border-slate-700 shadow-2xl text-left">
        <div className="flex justify-between items-start mb-8 text-left">
          <div>
            <h3 className="text-3xl font-black uppercase dark:text-white tracking-tight leading-none text-left">
              {getSafeText(proc.title, 'Detail')}
            </h3>
            <p className="text-xs text-blue-600 font-black uppercase tracking-widest mt-2 text-left font-bold">
              Rincian Transaksi Logistik
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onExport}
              className="p-3 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 rounded-full shadow-sm"
            >
              <Download size={20} />
            </button>
            <button
              onClick={onClose}
              className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full dark:text-white hover:bg-rose-500 transition-all shadow-sm font-sans"
            >
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="space-y-4 text-left font-sans">
          <div className="grid grid-cols-12 px-6 py-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-[10px] font-black uppercase text-slate-400 tracking-widest border dark:border-slate-700 text-left font-bold">
            <div className="col-span-5 text-left">Nama Barang</div>
            <div className="col-span-3 text-center">Jumlah</div>
            <div className="col-span-4 text-right">Subtotal</div>
          </div>
          {(proc.items || []).map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-12 px-6 py-4 border-b dark:border-slate-700 items-center animate-in fade-in text-left"
            >
              <div className="col-span-5">
                <span className="font-bold dark:text-white block">
                  {getSafeText(item.name, 'Item')}
                </span>
                <span className="text-[9px] text-slate-400 block uppercase font-black">
                  {getSafeText(item.category, 'Umum')}
                </span>
              </div>
              <div className="col-span-3 text-center font-black dark:text-white font-mono">
                {getSafeText(item.qty, '0')} {getSafeText(item.unit, 'Pcs')}
              </div>
              <div className="col-span-4 text-right font-black text-blue-600 font-mono">
                {formatIDR(
                  parseFloat(item.price || 0) * parseFloat(item.qty || 0)
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 pt-6 border-t dark:border-slate-700 flex justify-between items-center text-left">
          <span className="text-sm font-black uppercase text-slate-400 tracking-widest font-bold">
            Total Biaya Tercatat
          </span>
          <span className="text-3xl font-black text-blue-600 font-mono">
            {formatIDR(totalBiaya)}
          </span>
        </div>
      </div>
    </div>
  );
}

function MenuModal({ menu, onClose, onSave }) {
  const [formData, setFormData] = useState(
    menu || {
      namaMenu: '',
      porsi: 3000,
      imageUrl: '',
      hidangan: [{ name: '', gram: 100 }],
      bahanBaku: [],
    }
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const lastValidPorsi = useRef(parseFloat(menu?.porsi) || 3000);

  const generateAIBahanBaku = async () => {
    if (
      !formData.hidangan ||
      formData.hidangan.length === 0 ||
      !formData.hidangan[0].name
    ) {
      alert('Silakan isi minimal 1 nama sajian hidangan terlebih dahulu.');
      return;
    }
    setIsGenerating(true);
    const prompt = `Sebagai Executive Chef, hitung total kebutuhan bahan baku mentah untuk memproduksi menu berikut:
Total Porsi: ${formData.porsi} porsi
Komposisi Hidangan (per 1 porsi):
${formData.hidangan.map((h) => `- ${h.name} (${h.gram} gram)`).join('\n')}

Berdasarkan rasio susut (yield) masakan dan resep standar profesional, hitung total bahan mentah yang harus dibeli/disiapkan. 
Keluarkan HANYA array JSON dengan format persis seperti ini:
[
  {"name": "Daging Sapi Mentah", "qty": 10.5, "unit": "Kg"},
  {"name": "Minyak Goreng", "qty": 5, "unit": "Liter"},
  {"name": "Bawang Merah", "qty": 2.5, "unit": "Kg"}
]
Pastikan menggunakan satuan standar (Kg, Liter, Pcs). HANYA output JSON murni, tanpa teks penjelasan, tanpa backtick markdown.`;

    try {
      const aiResponse = await callGemini(
        prompt,
        'Anda adalah Executive Chef profesional ahli kalkulasi food cost dan logistik dapur skala besar. Output HANYA array JSON murni.'
      );
      const cleanJson = aiResponse
        .replace(/```json/gi, '')
        .replace(/```/g, '')
        .trim();
      const parsedData = JSON.parse(cleanJson);

      if (Array.isArray(parsedData)) {
        setFormData((prev) => ({
          ...prev,
          bahanBaku: [...(prev.bahanBaku || []), ...parsedData],
        }));
      }
    } catch (error) {
      console.error('AI Parse Error:', error);
      alert(
        'Gagal mengkalkulasi dengan AI. Pastikan nama hidangan jelas dan coba lagi.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePorsiChange = (newVal) => {
    const newPorsiNum = parseFloat(newVal);
    if (isNaN(newPorsiNum) || newPorsiNum <= 0) {
      setFormData((prev) => ({ ...prev, porsi: newVal }));
      return;
    }
    const oldPorsi = lastValidPorsi.current;
    if (oldPorsi > 0 && (formData.bahanBaku || []).length > 0) {
      const ratio = newPorsiNum / oldPorsi;
      const updatedBahan = formData.bahanBaku.map((b) => ({
        ...b,
        qty: parseFloat((parseFloat(b.qty || 0) * ratio).toFixed(2)),
      }));
      setFormData((prev) => ({
        ...prev,
        porsi: newVal,
        bahanBaku: updatedBahan,
      }));
    } else {
      setFormData((prev) => ({ ...prev, porsi: newVal }));
    }
    lastValidPorsi.current = newPorsiNum;
  };

  const addHidangan = () =>
    setFormData((prev) => ({
      ...prev,
      hidangan: [...(prev.hidangan || []), { name: '', gram: 100 }],
    }));
  const removeHidangan = (idx) =>
    setFormData((prev) => ({
      ...prev,
      hidangan: prev.hidangan.filter((_, i) => i !== idx),
    }));
  const addBahanManual = () =>
    setFormData((prev) => ({
      ...prev,
      bahanBaku: [...(prev.bahanBaku || []), { name: '', qty: 0, unit: 'Kg' }],
    }));
  const removeBahan = (idx) =>
    setFormData((prev) => ({
      ...prev,
      bahanBaku: prev.bahanBaku.filter((_, i) => i !== idx),
    }));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-sans text-left text-slate-900 dark:text-slate-100">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
        onClick={onClose}
      ></div>
      <div className="bg-white dark:bg-slate-800 rounded-[3rem] w-full max-w-6xl relative z-10 p-10 border dark:border-slate-700 shadow-2xl animate-in zoom-in-95 max-h-[95vh] overflow-y-auto custom-scrollbar flex flex-col text-left font-sans">
        <div className="flex justify-between items-center mb-8 shrink-0 text-left font-sans">
          <div>
            <h3 className="text-3xl font-black uppercase dark:text-white tracking-tight leading-none text-left font-sans">
              Katalog Menu
            </h3>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-2 text-left font-sans">
              Riset Masakan & Logistik
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full dark:text-white hover:bg-rose-500 transition-all shadow-sm font-sans"
          >
            <X size={20} />
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 flex-1 min-h-0 text-left font-sans">
          <div className="lg:col-span-6 space-y-6 overflow-y-auto pr-2 custom-scrollbar text-left font-sans">
            <div className="space-y-4 bg-slate-50 dark:bg-slate-900/40 p-6 rounded-[2rem] border dark:border-slate-700 shadow-inner text-left font-sans">
              <div className="space-y-2 text-left font-sans">
                <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest text-left block font-sans">
                  Nama Paket Menu
                </label>
                <input
                  value={formData.namaMenu || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, namaMenu: e.target.value })
                  }
                  className="w-full p-4 bg-white dark:bg-slate-800 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left font-sans">
                <div className="space-y-2 text-left font-mono">
                  <label className="text-[10px] font-black uppercase text-blue-500 flex items-center gap-2 px-2 tracking-widest font-sans font-bold">
                    Porsi Produksi{' '}
                    <RotateCw size={12} className="animate-spin-slow" />
                  </label>
                  <div className="relative font-mono">
                    <Utensils
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-500 font-mono"
                      size={18}
                    />
                    <input
                      type="number"
                      value={formData.porsi}
                      onChange={(e) => handlePorsiChange(e.target.value)}
                      className="w-full pl-12 p-4 bg-white dark:bg-slate-800 rounded-2xl dark:text-white font-black text-xl border dark:border-slate-700 outline-none font-mono focus:ring-2 ring-blue-500/20"
                    />
                  </div>
                </div>
                <div className="space-y-2 text-left font-sans">
                  <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest text-left block font-sans">
                    URL Gambar (Opsional)
                  </label>
                  <div className="relative font-mono font-sans">
                    <ImageIcon
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={18}
                    />
                    <input
                      value={formData.imageUrl || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, imageUrl: e.target.value })
                      }
                      className="w-full pl-12 p-4 bg-white dark:bg-slate-800 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none transition-all font-sans"
                      placeholder="https://..."
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-4 text-left font-sans">
              <div className="flex justify-between items-center text-left font-sans">
                <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-[0.2em] px-2 font-bold font-sans">
                  Daftar Hidangan Jadi
                </h4>
                <button
                  type="button"
                  onClick={addHidangan}
                  className="bg-blue-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase shadow-lg active:scale-95 transition-all font-bold font-sans"
                >
                  + Hidangan
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 text-left font-sans">
                {(formData.hidangan || []).map((h, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 bg-white dark:bg-slate-800 p-4 rounded-2xl border dark:border-slate-700 shadow-sm animate-in slide-in-from-left text-left font-sans"
                  >
                    <input
                      placeholder="Sajian..."
                      className="flex-1 bg-transparent font-bold dark:text-white outline-none font-sans"
                      value={h.name || ''}
                      onChange={(e) => {
                        const next = [...formData.hidangan];
                        next[i].name = e.target.value;
                        setFormData({ ...formData, hidangan: next });
                      }}
                    />
                    <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-900 px-3 py-2 rounded-xl border dark:border-slate-700 font-mono">
                      <Scale size={14} className="text-slate-400" />
                      <input
                        type="number"
                        className="w-16 text-center font-black dark:text-white bg-transparent outline-none font-mono"
                        value={h.gram || 0}
                        onChange={(e) => {
                          const next = [...formData.hidangan];
                          next[i].gram = e.target.value;
                          setFormData({ ...formData, hidangan: next });
                        }}
                      />
                      <span className="text-[9px] font-black text-slate-400 uppercase font-sans">
                        Gram
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeHidangan(i)}
                      className="p-2 text-rose-300 hover:text-rose-500 transition-colors font-sans"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="lg:col-span-6 flex flex-col min-h-0 text-left font-sans">
            <div className="bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/20 rounded-[2.5rem] p-8 flex-1 flex flex-col min-h-0 shadow-inner text-left font-sans">
              <div className="flex justify-between items-center mb-6 shrink-0 font-sans text-left">
                <div className="flex items-center gap-2 px-2 text-emerald-600 font-black tracking-widest font-mono font-bold font-sans">
                  <Receipt size={18} />
                  <h4 className="text-[10px] uppercase font-sans">
                    Kebutuhan Bahan Mentah
                  </h4>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={generateAIBahanBaku}
                    disabled={isGenerating}
                    className={`bg-blue-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase shadow-lg active:scale-95 transition-all font-bold font-sans flex items-center gap-2 ${
                      isGenerating
                        ? 'opacity-50 cursor-not-allowed'
                        : 'hover:bg-blue-700 shadow-blue-500/20'
                    }`}
                  >
                    <BrainCircuit
                      size={14}
                      className={isGenerating ? 'animate-spin' : ''}
                    />{' '}
                    {isGenerating ? 'Mengkalkulasi...' : 'Auto AI'}
                  </button>
                  <button
                    type="button"
                    onClick={addBahanManual}
                    className="bg-emerald-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase shadow-lg active:scale-95 transition-all font-bold font-sans shadow-emerald-500/20"
                  >
                    + Bahan
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar font-mono text-left">
                {(formData.bahanBaku || []).map((b, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-emerald-100/50 dark:border-slate-700 animate-in zoom-in-95 font-mono text-left"
                  >
                    <input
                      className="flex-1 bg-transparent text-xs font-bold dark:text-slate-300 uppercase outline-none focus:text-emerald-600 transition-colors font-sans text-left"
                      value={String(b.name || '')}
                      placeholder="Nama Bahan..."
                      onChange={(e) => {
                        const next = [...formData.bahanBaku];
                        next[i].name = e.target.value;
                        setFormData({ ...formData, bahanBaku: next });
                      }}
                    />
                    <div className="flex items-center gap-1 font-mono">
                      <input
                        type="number"
                        step="0.001"
                        className="w-20 text-center font-black text-sm text-emerald-700 dark:text-emerald-400 bg-slate-50 dark:bg-slate-900 rounded-lg p-1.5 outline-none border dark:border-slate-700 font-mono"
                        value={String(parseFloat(b.qty || 0))}
                        onChange={(e) => {
                          const next = [...formData.bahanBaku];
                          next[i].qty = e.target.value;
                          setFormData({ ...formData, bahanBaku: next });
                        }}
                      />
                      <input
                        className="w-12 text-[10px] font-black text-slate-400 uppercase bg-transparent outline-none text-center font-sans"
                        value={String(b.unit || '')}
                        placeholder="Sat"
                        onChange={(e) => {
                          const next = [...formData.bahanBaku];
                          next[i].unit = e.target.value;
                          setFormData({ ...formData, bahanBaku: next });
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeBahan(i)}
                      className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors font-sans"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
                {(formData.bahanBaku || []).length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center opacity-30 italic py-10 px-4 font-sans text-left">
                    <PackageCheck size={48} className="mb-4 text-emerald-600" />
                    <p className="text-sm px-4 uppercase font-black tracking-widest text-left font-sans">
                      Input manual atau gunakan AI
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="pt-8 border-t dark:border-slate-700 flex gap-4 shrink-0 px-2 font-sans text-left font-sans">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-5 bg-slate-100 dark:bg-slate-700 dark:text-white font-black rounded-2xl uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-all shadow-sm font-bold font-sans"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(formData)}
            className="flex-[3] py-5 bg-blue-600 text-white font-black rounded-2xl uppercase text-xs shadow-xl tracking-[0.1em] hover:bg-blue-700 active:scale-95 transition-all shadow-blue-500/20 font-bold font-sans"
          >
            Simpan Katalog Menu
          </button>
        </div>
      </div>
    </div>
  );
}

function MenuDetailModal({ menu, onClose }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 font-sans text-left">
      <div
        className="absolute inset-0 bg-slate-900/70 backdrop-blur-md"
        onClick={onClose}
      ></div>
      <div className="bg-white dark:bg-slate-800 p-12 rounded-[3.5rem] w-full max-w-4xl relative z-10 max-h-[90vh] overflow-y-auto custom-scrollbar border dark:border-slate-700 shadow-2xl animate-in zoom-in-95 text-left font-sans">
        <div className="flex justify-between items-start mb-10 text-left">
          <div>
            <h3 className="text-4xl font-black uppercase dark:text-white tracking-tight leading-tight text-left">
              {getSafeText(menu.namaMenu, 'Detail Menu')}
            </h3>
            <p className="text-xs text-blue-600 font-black uppercase tracking-widest mt-1 tracking-[0.2em] font-bold text-left">
              Riset Logistik Produksi
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-3 bg-slate-100 dark:bg-slate-700 rounded-full dark:text-white hover:bg-rose-500 transition-all shadow-sm font-sans"
          >
            <X size={24} />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 text-left font-sans">
          <div className="space-y-6 text-left font-sans">
            {menu.imageUrl && (
              <div className="w-full aspect-video rounded-3xl overflow-hidden shadow-lg border dark:border-slate-700 mb-4 text-left">
                <img
                  src={menu.imageUrl}
                  alt={menu.namaMenu}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] border-b dark:border-slate-700 pb-2 px-2 font-bold font-sans text-left">
              Komposisi Hidangan
            </h4>
            <div className="space-y-3 text-left">
              {(menu.hidangan || []).map((h, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center dark:text-white py-3 border-b border-dashed dark:border-slate-800 font-bold px-2 font-mono text-left"
                >
                  <span className="text-sm uppercase font-sans text-left">
                    {getSafeText(h.name, 'Sajian')}
                  </span>
                  <span className="text-sm px-3 py-1 bg-slate-50 dark:bg-slate-900 rounded-lg font-mono">
                    {getSafeText(h.gram, '0')}g
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-900/10 p-8 rounded-[2.5rem] shadow-inner border border-emerald-100/50 dark:border-emerald-900/30 text-left font-sans">
            <h4 className="text-[10px] font-black uppercase text-emerald-600 mb-6 tracking-widest flex items-center gap-2 font-bold font-sans text-left">
              <PackageCheck size={16} /> Total Bahan Mentah (
              {getSafeText(menu.porsi, '0')} Porsi)
            </h4>
            <div className="space-y-3 text-left font-mono">
              {(menu.bahanBaku || []).map((b, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center text-sm py-3 font-black dark:text-emerald-400 border-b border-emerald-100 dark:border-emerald-900/30 last:border-0 px-2 text-left"
                >
                  <span className="uppercase text-[10px] font-sans text-left">
                    {getSafeText(b.name, 'Bahan Baku')}
                  </span>
                  <span>
                    {getSafeText(b.qty, '0')} {getSafeText(b.unit, 'Unit')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AgendaModal({ menus, initialDate, onClose, onSave }) {
  const todayObj = new Date();
  const todayStr = `${todayObj.getFullYear()}-${String(
    todayObj.getMonth() + 1
  ).padStart(2, '0')}-${String(todayObj.getDate()).padStart(2, '0')}`;
  const [formData, setFormData] = useState({
    title: '',
    date: initialDate || todayStr,
    time: '08:00',
    type: 'menu',
    menuId: '',
    note: '',
  });
  const handleMenuChange = (mId) => {
    const selected = menus.find((m) => String(m.id) === String(mId));
    setFormData({
      ...formData,
      menuId: mId,
      title: selected ? selected.namaMenu : '',
    });
  };
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 font-sans text-left">
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
        onClick={onClose}
      ></div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(formData);
        }}
        className="bg-white dark:bg-slate-800 p-10 rounded-[3rem] w-full max-w-md relative z-10 space-y-6 shadow-2xl border dark:border-slate-700 animate-in zoom-in-95 text-left font-sans"
      >
        <h3 className="text-2xl font-black uppercase dark:text-white tracking-tight leading-none text-left">
          Agenda Baru
        </h3>
        <div className="space-y-4 text-left">
          <div className="space-y-1 text-left">
            <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest text-left block">
              Tipe Agenda
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-50 dark:bg-slate-900 rounded-2xl border dark:border-slate-700 text-left">
              <button
                type="button"
                onClick={() =>
                  setFormData({ ...formData, type: 'menu', title: '' })
                }
                className={`py-3 rounded-xl text-[10px] font-black uppercase transition-all ${
                  formData.type === 'menu'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-slate-400 font-bold'
                }`}
              >
                Produksi Menu
              </button>
              <button
                type="button"
                onClick={() =>
                  setFormData({
                    ...formData,
                    type: 'other',
                    menuId: '',
                    title: '',
                  })
                }
                className={`py-3 rounded-xl text-[10px] font-black uppercase transition-all ${
                  formData.type === 'other'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-slate-400 font-bold'
                }`}
              >
                Kegiatan Lain
              </button>
            </div>
          </div>
          {formData.type === 'other' && (
            <div className="space-y-1 animate-in slide-in-from-top duration-300 text-left font-sans shadow-sm">
              <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest text-left block">
                Nama Kegiatan
              </label>
              <input
                required
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20 font-sans"
                placeholder="Misal: Rapat Operasional"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 text-left">
            <div className="space-y-1 text-left font-mono">
              <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest font-sans text-left block">
                Tanggal
              </label>
              <input
                required
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20"
              />
            </div>
            <div className="space-y-1 text-left font-mono">
              <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest font-sans text-left block">
                Jam
              </label>
              <input
                required
                type="time"
                value={formData.time}
                onChange={(e) =>
                  setFormData({ ...formData, time: e.target.value })
                }
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20"
              />
            </div>
          </div>
          {formData.type === 'menu' && (
            <div className="space-y-1 animate-in slide-in-from-top duration-300 text-left font-sans shadow-sm">
              <label className="text-[10px] font-black uppercase text-slate-400 px-2 tracking-widest text-left block">
                Pilih Menu Riset
              </label>
              <select
                required
                value={formData.menuId}
                onChange={(e) => handleMenuChange(e.target.value)}
                className="w-full p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl dark:text-white font-bold border dark:border-slate-700 outline-none focus:ring-2 ring-blue-500/20 font-sans"
              >
                <option value="">-- Pilih Paket Menu --</option>
                {(menus || []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {String(m.namaMenu)}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div className="flex gap-4 text-left font-sans">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-4 bg-slate-100 dark:bg-slate-700 dark:text-white font-black rounded-2xl uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-all shadow-sm font-bold"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black uppercase shadow-xl hover:bg-blue-700 active:scale-95 transition-all flex items-center justify-center gap-2 font-bold shadow-blue-500/30"
          >
            <CheckCircle2 size={16} /> Simpan
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================================
// 6. KOMPONEN APLIKASI UTAMA (ENTRY POINT)
// ============================================================================

export default function App() {
  const [user, setUser] = useState(null);
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toast, setToast] = useState({
    show: false,
    message: '',
    type: 'success',
  });

  const [inventory, setInventory] = useState([]);
  const [history, setHistory] = useState([]);
  const [menus, setMenus] = useState([]);
  const [procurements, setProcurements] = useState([]);
  const [agenda, setAgenda] = useState([]);

  const [modalType, setModalType] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [invSortConfig, setInvSortConfig] = useState({
    key: 'nama',
    direction: 'asc',
  });

  // Tarik Data Pertama Kali Login
  useEffect(() => {
    if (user) {
      const fetchCloud = async () => {
        setIsLoadingCloud(true);
        try {
          const res = await fetch(SCRIPT_URL);
          const json = await res.json();
          if (json.success) {
            setInventory(json.data.inventory || []);
            setHistory(json.data.history || []);
            setMenus(json.data.menus || []);
            setProcurements(json.data.procurements || []);
            setAgenda(json.data.agenda || []);
          }
        } catch (e) {
          showToast('Gagal memuat Cloud.', 'error');
        } finally {
          setIsLoadingCloud(false);
        }
      };
      fetchCloud();
    }
  }, [user]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(SCRIPT_URL);
      const json = await res.json();
      if (json.success) {
        setInventory(json.data.inventory || []);
        setHistory(json.data.history || []);
        setMenus(json.data.menus || []);
        setProcurements(json.data.procurements || []);
        setAgenda(json.data.agenda || []);
        showToast('Data tersinkronisasi!', 'success');
      }
    } catch (e) {
      showToast('Gagal sinkronisasi Cloud.', 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  const showToast = (msg, type = 'success') => {
    setToast({ show: true, message: msg, type });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 4000);
  };

  const handleMutationSubmit = (type, data) => {
    let finalItem = null;
    let finalName = data.name;
    const amount = parseFloat(parseFloat(data.amount).toFixed(2));

    if (data.id && data.isEdit) {
      finalItem = { ...data, stok: amount };
      setInventory((prev) =>
        prev.map((i) => (i.id === data.id ? finalItem : i))
      );
    } else if (data.isNew || !data.itemId) {
      finalItem = {
        id: Date.now().toString(),
        nama: data.name,
        kategori: data.category,
        satuan: data.unit,
        stok: amount,
        min_stok: 5,
      };
      setInventory((prev) => [...prev, finalItem]);
    } else {
      setInventory((prev) =>
        prev.map((item) => {
          if (item.id === data.itemId) {
            const newStok =
              type === 'MASUK'
                ? parseFloat(item.stok) + amount
                : parseFloat(item.stok) - amount;
            finalItem = {
              ...item,
              stok: Math.max(0, parseFloat(newStok.toFixed(2))),
            };
            finalName = item.nama;
            return finalItem;
          }
          return item;
        })
      );
    }

    if (finalItem) syncToCloud('save', 'Inventory', finalItem);
    if (!data.isEdit) {
      const newHist = {
        id: Date.now().toString(),
        nama: finalName,
        tipe: type,
        jumlah: amount,
        note: 'Mutasi Manual',
        timestamp: { seconds: Math.floor(Date.now() / 1000) },
      };
      setHistory((prev) => [newHist, ...prev]);
      syncToCloud('save', 'History', newHist);
    }

    setModalType(null);
    setSelectedItem(null);
    showToast('Disinkronkan ke Cloud!');
  };

  const filteredInventory = useMemo(() => {
    let result = (inventory || []).filter(
      (i) =>
        (i.nama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (i.kategori || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    result.sort((a, b) => {
      const valA =
        invSortConfig.key === 'stok'
          ? parseFloat(a.stok)
          : (a[invSortConfig.key] || '').toString().toLowerCase();
      const valB =
        invSortConfig.key === 'stok'
          ? parseFloat(b.stok)
          : (b[invSortConfig.key] || '').toString().toLowerCase();
      if (valA < valB) return invSortConfig.direction === 'asc' ? -1 : 1;
      if (valA > valB) return invSortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [inventory, searchTerm, invSortConfig]);

  const [histFilterDate, setHistFilterDate] = useState('');
  const [histSortDirection, setHistSortDirection] = useState('desc');

  const filteredHistory = useMemo(() => {
    let result = [...history];
    if (histFilterDate) {
      result = result.filter((h) => {
        const dateObj = new Date((h.timestamp?.seconds || 0) * 1000);
        const hDate = `${dateObj.getFullYear()}-${String(
          dateObj.getMonth() + 1
        ).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
        return hDate === histFilterDate;
      });
    }
    result.sort((a, b) => {
      const timeA = a.timestamp?.seconds || 0;
      const timeB = b.timestamp?.seconds || 0;
      return histSortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    });
    return result;
  }, [history, histSortDirection, histFilterDate]);

  if (!user)
    return (
      <LoginPage
        onLogin={(e, p) => {
          if (ALLOWED_EMAILS.includes(e) && p === SHARED_PASSWORD)
            setUser({ email: e });
          else setLoginError('Gagal: Gunakan Email 123 dan Pass 123');
        }}
        error={loginError}
      />
    );

  if (isLoadingCloud)
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 font-sans ${
          isDarkMode ? 'dark' : ''
        }`}
      >
        <RotateCw className="animate-spin text-blue-600 mb-6" size={56} />
        <h2 className="text-xl font-black uppercase dark:text-white tracking-widest animate-pulse">
          Menghubungkan Database...
        </h2>
      </div>
    );

  return (
    <div
      className={`min-h-screen flex font-sans transition-colors duration-500 ${
        isDarkMode ? 'dark bg-slate-950' : 'bg-slate-50'
      }`}
    >
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-800 border-r dark:border-slate-700 transform ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 transition-transform duration-300 flex flex-col shadow-2xl lg:shadow-none`}
      >
        <div className="p-6 flex items-center gap-3">
          <img
            src="https://lh3.googleusercontent.com/d/1oSmECjhuok8zuzuXk-YGnYchUPnzOn9d"
            alt="Logo"
            className="h-10 w-10 object-contain drop-shadow-sm"
          />
          <span className="text-xl font-bold text-blue-600 dark:text-blue-400 tracking-tighter uppercase">
            MBGSTOCK
          </span>
        </div>
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <SidebarLink
            icon={<LayoutDashboard size={20} />}
            label="Dashboard"
            active={activeTab === 'dashboard'}
            onClick={() => {
              setActiveTab('dashboard');
              setIsSidebarOpen(false);
            }}
          />
          <SidebarLink
            icon={<ClipboardList size={20} />}
            label="Inventori"
            active={activeTab === 'inventory'}
            onClick={() => {
              setActiveTab('inventory');
              setIsSidebarOpen(false);
            }}
          />
          <SidebarLink
            icon={<ShoppingCart size={20} />}
            label="Pembelanjaan"
            active={activeTab === 'procurement'}
            onClick={() => {
              setActiveTab('procurement');
              setIsSidebarOpen(false);
            }}
          />
          <SidebarLink
            icon={<Utensils size={20} />}
            label="Menu Kita"
            active={activeTab === 'menus'}
            onClick={() => {
              setActiveTab('menus');
              setIsSidebarOpen(false);
            }}
          />
          <SidebarLink
            icon={<CalendarIcon size={20} />}
            label="Agenda Kita"
            active={activeTab === 'agenda'}
            onClick={() => {
              setActiveTab('agenda');
              setIsSidebarOpen(false);
            }}
          />
        </nav>
        <div className="p-4 border-t dark:border-slate-700 space-y-1">
          <SidebarLink
            icon={<History size={20} />}
            label="Riwayat"
            active={activeTab === 'history'}
            onClick={() => {
              setActiveTab('history');
              setIsSidebarOpen(false);
            }}
          />
          <SidebarLink
            icon={<Settings size={20} />}
            label="Pengaturan"
            active={activeTab === 'settings'}
            onClick={() => {
              setActiveTab('settings');
              setIsSidebarOpen(false);
            }}
          />
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 min-h-screen flex flex-col text-slate-900 dark:text-slate-100 text-left">
        <header className="h-16 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-b dark:border-slate-700 flex items-center justify-between px-6 sticky top-0 z-40">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="lg:hidden text-slate-500 hover:text-blue-600 transition-colors"
          >
            <MenuIcon size={24} />
          </button>
          <div className="ml-auto flex items-center gap-4">
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className={`p-2 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800 hover:bg-blue-100 transition-all ${
                isRefreshing ? 'opacity-50 cursor-not-allowed' : 'shadow-sm'
              }`}
              title="Sinkronisasi Ulang Database"
            >
              <RotateCw
                size={16}
                className={isRefreshing ? 'animate-spin' : ''}
              />
            </button>
            <div className="hidden md:flex items-center gap-2 text-[10px] font-black uppercase text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-full border border-blue-100 dark:border-blue-800 tracking-widest font-mono font-bold">
              USER: {getSafeText(user.email)}
            </div>
          </div>
        </header>

        <div className="p-6 lg:p-8 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <DashboardView inventory={inventory} agenda={agenda} />
          )}
          {activeTab === 'inventory' && (
            <InventoryView
              inventory={filteredInventory}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              sortConfig={invSortConfig}
              setSortConfig={setInvSortConfig}
              onMutate={(type, item) => {
                setSelectedItem(
                  item ? { ...item, itemId: item.id, type } : { type }
                );
                setModalType('mutation');
              }}
              onDelete={(id) => {
                setInventory((prev) => prev.filter((i) => i.id !== id));
                syncToCloud('delete', 'Inventory', { id });
                showToast('Bahan dihapus.');
              }}
              onEdit={(item) => {
                setSelectedItem({ ...item, isEdit: true });
                setModalType('mutation');
              }}
              onExport={() => exportToCSV(inventory, 'Inventory')}
            />
          )}
          {activeTab === 'procurement' && (
            <ProcurementView
              procurements={procurements}
              onAdd={() => {
                setSelectedItem(null);
                setModalType('procurement');
              }}
              onArrived={(p) => {
                const updatedP = {
                  ...p,
                  status: 'completed',
                  completedAt: { seconds: Math.floor(Date.now() / 1000) },
                };
                setProcurements((prev) =>
                  prev.map((x) => (x.id === p.id ? updatedP : x))
                );
                syncToCloud('save', 'Procurements', updatedP);
                let newHistory = [];
                (p.items || []).forEach((item) => {
                  const exist = inventory.find(
                    (i) => i.nama?.toLowerCase() === item.name?.toLowerCase()
                  );
                  let finalItem;
                  const itemQty = parseFloat(parseFloat(item.qty).toFixed(2));
                  if (exist) {
                    finalItem = {
                      ...exist,
                      stok: parseFloat(
                        (parseFloat(exist.stok) + itemQty).toFixed(2)
                      ),
                    };
                  } else {
                    finalItem = {
                      id: Math.random().toString(36).substr(2, 9),
                      nama: item.name,
                      kategori: 'Belanja',
                      satuan: item.unit,
                      stok: itemQty,
                      min_stok: 5,
                    };
                  }
                  setInventory((prev) =>
                    exist
                      ? prev.map((i) => (i.id === finalItem.id ? finalItem : i))
                      : [...prev, finalItem]
                  );
                  syncToCloud('save', 'Inventory', finalItem);

                  const histItem = {
                    id: Math.random().toString(36).substr(2, 9),
                    nama: item.name,
                    tipe: 'MASUK',
                    jumlah: itemQty,
                    note: `Belanja: ${p.title}`,
                    timestamp: { seconds: Math.floor(Date.now() / 1000) },
                  };
                  newHistory.push(histItem);
                  syncToCloud('save', 'History', histItem);
                });
                setHistory((prev) => [...newHistory, ...prev]);
                showToast('Stok & Pembelanjaan Sinkron.');
              }}
              onDelete={(id) => {
                setProcurements((prev) => prev.filter((x) => x.id !== id));
                syncToCloud('delete', 'Procurements', { id });
              }}
              onEdit={(p) => {
                setSelectedItem(p);
                setModalType('procurement');
              }}
              onDetail={(p) => {
                setSelectedItem(p);
                setModalType('procurementDetail');
              }}
            />
          )}
          {activeTab === 'menus' && (
            <MenusView
              menus={menus}
              onAdd={() => {
                setSelectedItem(null);
                setModalType('menu');
              }}
              onEdit={(m) => {
                setSelectedItem(m);
                setModalType('menu');
              }}
              onDelete={(id) => {
                setMenus((m) => m.filter((x) => x.id !== id));
                syncToCloud('delete', 'Menus', { id });
              }}
              onDetail={(m) => {
                setSelectedItem(m);
                setModalType('detail');
              }}
              onExportAI={async (m) => {
                showToast('Menyusun laporan AI...');
                const prompt = `Sebagai Executive Chef dan Ahli Logistik, buatlah laporan riset produksi masakan profesional untuk menu: "${
                  m.namaMenu
                }". Detail Porsi Target: ${
                  m.porsi
                } Porsi. Komposisi Hidangan per porsi: ${JSON.stringify(
                  m.hidangan
                )}. Kebutuhan Bahan Baku Mentah: ${JSON.stringify(
                  m.bahanBaku
                )}. Instruksi Output: Tulis laporan HANYA dalam format HTML murni (tanpa tag markdown backtick atau \`\`\`html) dengan struktur berikut: 1. Judul Dokumen (H1: Laporan Riset Produksi Logistik) 2. Ringkasan Eksekutif (Bahas menu dan skala porsi) 3. Rincian Porsi & Hidangan (gunakan list ul/li) 4. Tabel Rincian Kebutuhan Bahan Baku (gunakan tag <table> lengkap dengan <thead>, <tbody>, <th>, <td> beserta inline style border: 1px solid black; border-collapse: collapse; width: 100%; text-align: left;) 5. Rekomendasi/Catatan Operasional Produksi. Gunakan gaya bahasa formal, rapi, dan sangat profesional.`;
                const content = await callGemini(
                  prompt,
                  'Anda adalah Executive Chef ahli. Berikan jawaban dalam HTML murni.'
                );
                const htmlContent = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${m.namaMenu}</title><style>body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #000; padding: 20px; } h1 { color: #1e3a8a; text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 20px;} h2 { color: #2563eb; margin-top: 25px; margin-bottom: 10px;} table { width: 100%; border-collapse: collapse; margin-top: 15px; margin-bottom: 20px; } th, td { border: 1px solid #000; padding: 8px 12px; text-align: left; } th { background-color: #f1f5f9; font-weight: bold; color: #0f172a; }</style></head><body>${content}</body></html>`;
                const blob = new Blob(['\ufeff', htmlContent], {
                  type: 'application/msword',
                });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `Laporan_Produksi_${m.namaMenu.replace(
                  /\s+/g,
                  '_'
                )}.doc`;
                link.click();
              }}
            />
          )}
          {activeTab === 'agenda' && (
            <AgendaView
              agenda={agenda}
              menus={menus}
              onAdd={(date) => {
                setSelectedItem({ date });
                setModalType('agenda');
              }}
              onDelete={(id) => {
                setAgenda((prev) => prev.filter((a) => a.id !== id));
                syncToCloud('delete', 'Agenda', { id });
              }}
            />
          )}
          {activeTab === 'history' && (
            <HistoryView
              history={filteredHistory}
              sortDirection={histSortDirection}
              setSortDirection={setHistSortDirection}
              filterDate={histFilterDate}
              setFilterDate={setHistFilterDate}
              onExportAll={() => exportToCSV(history, 'MBGSTOCK_History_All')}
              onExportFiltered={() =>
                exportToCSV(
                  filteredHistory,
                  `MBGSTOCK_History_${histFilterDate || 'Selected'}`
                )
              }
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView
              isDarkMode={isDarkMode}
              setIsDarkMode={setIsDarkMode}
              onLogout={() => setUser(null)}
            />
          )}
        </div>

        <div className="fixed bottom-4 right-6 text-[10px] font-black tracking-[0.2em] text-black/20 dark:text-white/10 pointer-events-none uppercase z-0">
          created by MRC
        </div>
      </main>

      {/* --- RENDER MODALS --- */}
      {modalType === 'mutation' && (
        <MutationModal
          type={selectedItem?.type || 'MASUK'}
          initialData={selectedItem}
          items={inventory}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
          onSubmit={handleMutationSubmit}
        />
      )}
      {modalType === 'procurement' && (
        <ProcurementFormModal
          proc={selectedItem}
          menus={menus}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
          onSave={(data) => {
            const final = data.id
              ? data
              : {
                  ...data,
                  id: Date.now().toString(),
                  status: 'draft',
                  createdAt: { seconds: Math.floor(Date.now() / 1000) },
                };
            if (data.id)
              setProcurements((prev) =>
                prev.map((p) => (p.id === data.id ? final : p))
              );
            else setProcurements((prev) => [...prev, final]);
            syncToCloud('save', 'Procurements', final);
            setModalType(null);
            showToast('Daftar belanja disimpan!');
          }}
        />
      )}
      {modalType === 'procurementDetail' && selectedItem && (
        <ProcurementDetailModal
          proc={selectedItem}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
          onExport={() => exportToCSV(selectedItem.items, 'Detail_Belanja')}
        />
      )}
      {modalType === 'menu' && (
        <MenuModal
          menu={selectedItem}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
          onSave={(data) => {
            const final = data.id
              ? data
              : { ...data, id: Date.now().toString() };
            if (data.id)
              setMenus((prev) =>
                prev.map((m) => (m.id === data.id ? final : m))
              );
            else setMenus((prev) => [...prev, final]);
            syncToCloud('save', 'Menus', final);
            setModalType(null);
            showToast('Menu disimpan!');
          }}
        />
      )}
      {modalType === 'detail' && selectedItem && (
        <MenuDetailModal
          menu={selectedItem}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
        />
      )}
      {modalType === 'agenda' && (
        <AgendaModal
          menus={menus}
          initialDate={selectedItem?.date}
          onClose={() => {
            setModalType(null);
            setSelectedItem(null);
          }}
          onSave={(data) => {
            const final = { ...data, id: Date.now().toString() };
            setAgenda((prev) => [...prev, final]);
            syncToCloud('save', 'Agenda', final);
            setModalType(null);
            showToast('Agenda dijadwalkan!');
          }}
        />
      )}

      {toast.show && (
        <div className="fixed bottom-8 right-8 z-[200] animate-in slide-in-from-right">
          <div
            className={`px-6 py-4 rounded-2xl bg-slate-900 text-white shadow-2xl flex items-center gap-3 border ${
              toast.type === 'error' ? 'border-rose-500' : 'border-emerald-500'
            }`}
          >
            <span className="text-sm font-medium">
              {getSafeText(toast.message)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
