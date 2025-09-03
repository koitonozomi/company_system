import { initializeApp } from "firebase/app";
import { getAuth } from 'firebase/auth';
import { getFirestore } from "firebase/firestore";

// TODO: ここにFirebaseプロジェクトの設定情報を貼り付けてください
const firebaseConfig = {
  apiKey: "AIzaSyDKpJM-we05wDZKD8SspFeg0RkfvPpreKU",
  authDomain: "my-app-6da18.firebaseapp.com",
  projectId: "my-app-6da18",
  storageBucket: "my-app-6da18.firebasestorage.app",
  messagingSenderId: "319166562206",
  appId: "1:319166562206:web:1abcf2202c2c0fe947208f"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };
