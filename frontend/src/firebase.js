// Firebase configuration and initialization for KiranaStock AI
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAYRNxZgqXsLkXvtSDOYQrkm2BideP0B4E",
  authDomain: "kirana-9c045.firebaseapp.com",
  projectId: "kirana-9c045",
  storageBucket: "kirana-9c045.firebasestorage.app",
  messagingSenderId: "569137412393",
  appId: "1:569137412393:web:7ec9ad458b60ce61759f38",
  measurementId: "G-3NYV1897KK",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Secondary Firebase app/auth instance for customer storefront login
// so logging in as a customer never signs out a shop owner previewing their own store.
const customerApp = initializeApp(firebaseConfig, "customer-storefront");
export const customerAuth = getAuth(customerApp);
export const customerGoogleProvider = new GoogleAuthProvider();

let dbInstance;
try {
  dbInstance = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  });
} catch (_) {
  dbInstance = getFirestore(app);
}

export const db = dbInstance;
export default app;
