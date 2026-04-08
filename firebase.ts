import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth"; // 1. Importa getAuth

const firebaseConfig = {
  apiKey: "AIzaSyAL6-5Pl_M8oUycsYRP-tbdnCCKrZyZj4M",
  authDomain: "finanzasapp-699eb.firebaseapp.com",
  projectId: "finanzasapp-699eb",
  storageBucket: "finanzasapp-699eb.firebasestorage.app",
  messagingSenderId: "14061624596",
  appId: "1:14061624596:web:8363234beb41c404463601"
};

// Inicializar Firebase (evita errores de duplicidad en Next.js)
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// 2. Inicializa y EXPORTA ambos servicios
export const db = getFirestore(app);
export const auth = getAuth(app); 