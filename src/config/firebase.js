import { initializeApp, getApps, getApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyB88KMYqgG5PDManj9z9NHjK_t2vczZMNY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "hot-crm-panel.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hot-crm-panel",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "hot-crm-panel.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "416195678586",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:416195678586:web:8f9233689b682ac229c6c3",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-RB11DTXD8E",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let analytics = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

export { firebaseConfig, analytics };
export default app;
