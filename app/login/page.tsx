'use client';
import { useState } from 'react';
import { auth } from '../../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useRouter } from 'next/navigation';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [esRegistro, setEsRegistro] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (esRegistro) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      router.push('/'); // Al entrar, nos manda al dashboard
    } catch (err: any) {
      setError('Error: Verifica tus datos o conexión.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-purple-100">
        <div className="text-center mb-8">
          <span className="text-5xl">💰</span>
          <h1 className="text-3xl font-bold text-gray-800 mt-4">FinanzasApp</h1>
          <p className="text-gray-500">{esRegistro ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <input 
            type="email" placeholder="Correo electrónico" 
            className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
            value={email} onChange={(e) => setEmail(e.target.value)} required
          />
          <input 
            type="password" placeholder="Contraseña" 
            className="w-full p-3 border rounded-xl focus:ring-2 focus:ring-purple-400 outline-none"
            value={password} onChange={(e) => setPassword(e.target.value)} required
          />
          
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}

          <button className="w-full bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 transition shadow-lg">
            {esRegistro ? 'Registrarse' : 'Entrar'}
          </button>
        </form>

        <button 
          onClick={() => setEsRegistro(!esRegistro)}
          className="w-full mt-6 text-purple-600 text-sm font-medium hover:underline"
        >
          {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate gratis'}
        </button>
      </div>
    </div>
  );
}