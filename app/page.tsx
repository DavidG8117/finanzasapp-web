'use client';
import { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { onAuthStateChanged, User, signOut } from 'firebase/auth'; 
import { useRouter } from 'next/navigation';
import { db, auth } from '../firebase'; 

const formatCOP = (valor: number) => {
  return valor.toLocaleString('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
  });
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const CATEGORIAS = ['🍔 Comida', '🚗 Transporte', '🏠 Hogar', '💊 Salud',
  '🎮 Entretenimiento', '📚 Educación', '👕 Ropa', '📦 Otros'];

const COLORES = ['#6c63ff', '#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff922b', '#cc5de8', '#20c997'];

export default function Home() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [cargando, setCargando] = useState(true);
  const [ingresos, setIngresos] = useState<any[]>([]);
  const [gastos, setGastos] = useState<any[]>([]);
  const [metas, setMetas] = useState<any[]>([]);
  const [mesFiltro, setMesFiltro] = useState(new Date().getMonth());
  const [anioFiltro, setAnioFiltro] = useState(new Date().getFullYear());
  const [vistaActiva, setVistaActiva] = useState('dashboard');
  const [modal, setModal] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  
  const router = useRouter();

  // --- BLOQUE CORREGIDO PARA EVITAR ERRORES DE PERMISOS ---
  useEffect(() => {
    let unsubs: (() => void)[] = []; // Array para guardar todas las suscripciones

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUsuario(user);
        
        // Creamos las suscripciones y las guardamos
        const unsubIng = onSnapshot(collection(db, 'usuarios', user.uid, 'ingresos'),
          (snapshot) => setIngresos(snapshot.docs.map(d => ({ ...d.data(), id: d.id })))
        );
        const unsubGas = onSnapshot(collection(db, 'usuarios', user.uid, 'gastos'),
          (snapshot) => setGastos(snapshot.docs.map(d => ({ ...d.data(), id: d.id })))
        );
        const unsubMet = onSnapshot(collection(db, 'usuarios', user.uid, 'metas'),
          (snapshot) => setMetas(snapshot.docs.map(d => ({ ...d.data(), id: d.id })))
        );

        unsubs.push(unsubIng, unsubGas, unsubMet);
        setCargando(false);
      } else {
        // Al cerrar sesión, ejecutamos todas las cancelaciones
        unsubs.forEach(unsub => unsub());
        setUsuario(null);
        setIngresos([]);
        setGastos([]);
        setMetas([]);
        setCargando(false);
      }
    });

    return () => {
      unsubscribeAuth();
      unsubs.forEach(unsub => unsub());
    };
  }, []);
  // -------------------------------------------------------

  const guardarIngreso = async () => {
    if (!usuario) return;
    if (!form.descripcion || !form.monto) return alert('Completa todos los campos');
    const id = form.id || Date.now().toString();
    await setDoc(doc(db, 'usuarios', usuario.uid, 'ingresos', id), {
      ...form, id, monto: parseFloat(form.monto),
    });
    cerrarModal();
  };

  const eliminarIngreso = async (id: string) => {
    if (!usuario || !confirm('¿Eliminar?')) return;
    await deleteDoc(doc(db, 'usuarios', usuario.uid, 'ingresos', id));
  };

  const guardarGasto = async () => {
    if (!usuario) return;
    const id = form.id || Date.now().toString();
    await setDoc(doc(db, 'usuarios', usuario.uid, 'gastos', id), {
      ...form, id, monto: parseFloat(form.monto), categoria: form.categoria || '📦 Otros',
    });
    cerrarModal();
  };

  const eliminarGasto = async (id: string) => {
    if (!usuario || !confirm('¿Eliminar?')) return;
    await deleteDoc(doc(db, 'usuarios', usuario.uid, 'gastos', id));
  };

  const guardarMeta = async () => {
    if (!usuario) return;
    const id = form.id || Date.now().toString();
    await setDoc(doc(db, 'usuarios', usuario.uid, 'metas', id), {
      ...form, id, montoMeta: parseFloat(form.montoMeta),
      montoAhorro: parseFloat(form.montoAhorro || 0),
      ahorroActual: parseFloat(form.ahorroActual || 0),
    });
    cerrarModal();
  };

  const eliminarMeta = async (id: string) => {
    if (!usuario || !confirm('¿Eliminar?')) return;
    await deleteDoc(doc(db, 'usuarios', usuario.uid, 'metas', id));
  };

  const ingresosFiltrados = ingresos.filter(i => i.mes === mesFiltro && i.anio === anioFiltro);
  const gastosFiltrados = gastos.filter(g => g.mes === mesFiltro && g.anio === anioFiltro);
  const totalIngresos = ingresosFiltrados.reduce((sum, i) => sum + i.monto, 0);
  const totalGastos = gastosFiltrados.reduce((sum, g) => sum + g.monto, 0);
  const balance = totalIngresos - totalGastos;
  const porcentaje = totalIngresos > 0 ? (totalGastos / totalIngresos) * 100 : 0;

  const gastosPorCategoria = gastosFiltrados.reduce((acc: any, g) => {
    acc[g.categoria] = (acc[g.categoria] || 0) + g.monto;
    return acc;
  }, {});

  const abrirModal = (tipo: string, item?: any) => {
    setModal(tipo);
    if (item) setForm({ ...item, monto: item.monto?.toString() });
    else {
      const ahora = new Date();
      setForm({
        descripcion: '', monto: '', categoria: '', notas: '',
        fecha: ahora.toLocaleDateString('es-CO'), mes: ahora.getMonth(), anio: ahora.getFullYear(),
      });
    }
  };

  const cerrarModal = () => { setModal(null); setForm({}); };

  if (cargando) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>
  );

  if (!usuario) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
      <span className="text-6xl mb-4">🔒</span>
      <h2 className="text-2xl font-bold text-gray-800">Acceso Restringido</h2>
      <button onClick={() => router.push('/login')} className="mt-4 bg-purple-600 text-white px-6 py-3 rounded-xl font-bold">
        Ir al Login
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-gradient-to-r from-purple-600 to-purple-400 text-white p-4 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-3xl">💰</span>
            <div>
              <h1 className="text-2xl font-bold">FinanzasApp</h1>
              <p className="text-purple-100 text-xs truncate max-w-[150px]">{usuario.email}</p>
            </div>
          </div>
          <div className="flex gap-2 items-center">
            {['dashboard', 'ingresos', 'gastos', 'metas'].map(v => (
              <button key={v} onClick={() => setVistaActiva(v)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${vistaActiva === v ? 'bg-white text-purple-600' : 'hover:bg-purple-500'}`}>
                {v === 'dashboard' ? '📊' : v === 'ingresos' ? '💵' : v === 'gastos' ? '💸' : '🎯'}
              </button>
            ))}
            <button onClick={() => signOut(auth)} className="ml-2 p-2 bg-purple-700 rounded-lg text-xs">🚪</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-2xl p-4 mb-6 shadow flex items-center justify-between">
          <button onClick={() => mesFiltro === 0 ? (setMesFiltro(11), setAnioFiltro(anioFiltro - 1)) : setMesFiltro(mesFiltro - 1)} className="bg-purple-100 text-purple-600 px-4 py-2 rounded-lg font-bold">◀</button>
          <span className="text-xl font-bold">{MESES[mesFiltro]} {anioFiltro}</span>
          <button onClick={() => mesFiltro === 11 ? (setMesFiltro(0), setAnioFiltro(anioFiltro + 1)) : setMesFiltro(mesFiltro + 1)} className="bg-purple-100 text-purple-600 px-4 py-2 rounded-lg font-bold">▶</button>
        </div>

        {vistaActiva === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-gradient-to-br from-purple-500 to-purple-700 text-white rounded-2xl p-6 shadow-lg">
                <p className="text-purple-200 text-sm">⚖️ Balance</p>
                <p className="text-3xl font-bold">{formatCOP(balance)}</p>
              </div>
              <div className="bg-gradient-to-br from-green-400 to-green-600 text-white rounded-2xl p-6 shadow-lg">
                <p className="text-green-100 text-sm">💵 Ingresos</p>
                <p className="text-3xl font-bold">{formatCOP(totalIngresos)}</p>
              </div>
              <div className="bg-gradient-to-br from-red-400 to-red-600 text-white rounded-2xl p-6 shadow-lg">
                <p className="text-red-100 text-sm">💸 Gastos</p>
                <p className="text-3xl font-bold">{formatCOP(totalGastos)}</p>
              </div>
            </div>
            
            <div className="bg-white rounded-2xl p-6 shadow mb-6">
                <div className="flex justify-between mb-2">
                  <span className="font-semibold">Progreso de gastos</span>
                  <span className="font-bold">{porcentaje.toFixed(1)}%</span>
                </div>
                <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full transition-all ${porcentaje > 90 ? 'bg-red-500' : 'bg-purple-500'}`} style={{ width: `${Math.min(porcentaje, 100)}%` }} />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-6 shadow">
                  <h2 className="font-bold mb-4">🥧 Por Categoría</h2>
                  {Object.entries(gastosPorCategoria).map(([cat, monto]: any, i) => (
                    <div key={cat} className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span>{cat}</span>
                        <span className="font-bold">{formatCOP(monto)}</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full">
                        <div className="h-full rounded-full" style={{ width: `${(monto / totalGastos) * 100}%`, backgroundColor: COLORES[i % COLORES.length] }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="bg-white rounded-2xl p-6 shadow">
                  <h2 className="font-bold mb-4">🕐 Últimos Gastos</h2>
                  {gastosFiltrados.slice(0, 5).map((g, i) => (
                    <div key={i} className="flex justify-between py-2 border-b last:border-0 text-sm">
                      <div><p className="font-medium">{g.descripcion}</p><p className="text-xs text-gray-400">{g.fecha}</p></div>
                      <span className="font-bold text-red-500">{formatCOP(g.monto)}</span>
                    </div>
                  ))}
                </div>
            </div>
          </>
        )}

        {vistaActiva === 'ingresos' && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <div className="bg-green-500 p-6 text-white flex justify-between items-center">
              <div><p className="text-sm">Total Mensual</p><p className="text-3xl font-bold">{formatCOP(totalIngresos)}</p></div>
              <button onClick={() => abrirModal('ingreso')} className="bg-white text-green-600 px-4 py-2 rounded-xl font-bold">+ Nuevo</button>
            </div>
            <div className="p-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left border-b text-gray-400"><th>Detalle</th><th className="text-right">Monto</th><th className="text-right">Acción</th></tr></thead>
                <tbody>
                  {ingresosFiltrados.map(ing => (
                    <tr key={ing.id} className="border-b">
                      <td className="py-3"><div><p className="font-bold">{ing.descripcion}</p><p className="text-xs text-gray-400">{ing.fecha}</p></div></td>
                      <td className="text-right font-bold text-green-600">{formatCOP(ing.monto)}</td>
                      <td className="text-right"><button onClick={() => eliminarIngreso(ing.id)} className="text-red-400 text-xs">🗑️</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {vistaActiva === 'gastos' && (
           <div className="bg-white rounded-2xl shadow overflow-hidden">
             <div className="bg-red-500 p-6 text-white flex justify-between items-center">
               <div><p className="text-sm text-red-100">Gasto del mes</p><p className="text-3xl font-bold">{formatCOP(totalGastos)}</p></div>
               <button onClick={() => abrirModal('gasto')} className="bg-white text-red-600 px-4 py-2 rounded-xl font-bold">+ Nuevo</button>
             </div>
             <div className="p-4">
                {gastosFiltrados.map(g => (
                  <div key={g.id} className="flex justify-between items-center py-3 border-b text-sm">
                    <div><p className="font-bold">{g.descripcion}</p><p className="text-xs text-gray-400">{g.categoria} • {g.fecha}</p></div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-red-500">{formatCOP(g.monto)}</span>
                      <button onClick={() => eliminarGasto(g.id)} className="text-gray-300">🗑️</button>
                    </div>
                  </div>
                ))}
             </div>
           </div>
        )}

        {vistaActiva === 'metas' && (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metas.map(m => {
                const perc = Math.min((m.ahorroActual / m.montoMeta) * 100, 100);
                return (
                  <div key={m.id} className="bg-white p-5 rounded-2xl shadow">
                    <div className="flex justify-between mb-2"><h3 className="font-bold">{m.nombre}</h3><button onClick={() => eliminarMeta(m.id)}>🗑️</button></div>
                    <div className="h-3 bg-gray-100 rounded-full mb-2"><div className="h-full bg-purple-500 rounded-full" style={{ width: `${perc}%` }} /></div>
                    <div className="flex justify-between text-xs font-bold text-gray-500"><span>{formatCOP(m.ahorroActual)}</span><span>{perc.toFixed(0)}% de {formatCOP(m.montoMeta)}</span></div>
                  </div>
                );
              })}
              <button onClick={() => abrirModal('meta')} className="border-2 border-dashed border-purple-200 rounded-2xl p-6 text-purple-400 font-bold hover:bg-purple-50">+ Agregar Meta</button>
           </div>
        )}
      </main>

      {modal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between mb-4"><h3 className="font-bold text-lg">Nuevo Registro</h3><button onClick={cerrarModal} className="text-gray-400 text-xl">✕</button></div>
            <div className="space-y-4">
              <input className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-300" placeholder="Descripción / Nombre" value={modal === 'meta' ? form.nombre : form.descripcion} onChange={e => setForm(modal === 'meta' ? {...form, nombre: e.target.value} : {...form, descripcion: e.target.value})} />
              <input className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-300" placeholder="Monto" type="number" value={modal === 'meta' ? form.montoMeta : form.monto} onChange={e => setForm(modal === 'meta' ? {...form, montoMeta: e.target.value} : {...form, monto: e.target.value})} />
              {modal === 'gasto' && (
                <select className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-300" value={form.categoria} onChange={e => setForm({...form, categoria: e.target.value})}>
                  <option value="">Categoría</option>
                  {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              )}
              {modal === 'meta' && (
                 <>
                   <input className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-300" placeholder="Ahorro Mensual" type="number" value={form.montoAhorro} onChange={e => setForm({...form, montoAhorro: e.target.value})} />
                   <input className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-300" placeholder="Ahorro Actual" type="number" value={form.ahorroActual} onChange={e => setForm({...form, ahorroActual: e.target.value})} />
                 </>
              )}
              <button onClick={modal === 'ingreso' ? guardarIngreso : modal === 'gasto' ? guardarGasto : guardarMeta} className="w-full bg-purple-600 text-white py-3 rounded-xl font-bold shadow-lg shadow-purple-200">Guardar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}