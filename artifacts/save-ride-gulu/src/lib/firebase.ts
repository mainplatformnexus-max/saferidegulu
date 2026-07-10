import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";

// Realtime Database only — admin auth is handled locally (see auth-context.tsx),
// not via Firebase Auth.
const firebaseConfig = {
  apiKey: "AIzaSyAir5LupRljH7_CnawojR_TO6gMB55YP8Q",
  authDomain: "lets-bet-ceec7.firebaseapp.com",
  databaseURL: "https://lets-bet-ceec7-default-rtdb.firebaseio.com",
  projectId: "lets-bet-ceec7",
  storageBucket: "lets-bet-ceec7.firebasestorage.app",
  messagingSenderId: "925590056310",
  appId: "1:925590056310:web:5fbb9f0151b026b20bde57",
  measurementId: "G-ZX6PS518T6",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const storage = getStorage(app);
export default app;
