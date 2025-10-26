// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAwsrg7BxkNNRg8SAQf18ZTfw6cucLwRRk",
  authDomain: "jupiterfurniturestore.firebaseapp.com",
  projectId: "jupiterfurniturestore",
  storageBucket: "jupiterfurniturestore.firebasestorage.app",
  messagingSenderId: "1074329508627",
  appId: "1:1074329508627:web:c8e5c265ed6aa510a758e6",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
