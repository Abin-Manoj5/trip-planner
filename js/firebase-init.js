const firebaseConfig = {
  apiKey: "AIzaSyAUCn-3D6bFedm417WrQRX6m79jiCX2sXI",
  authDomain: "trip-planner-f11b4.firebaseapp.com",
  projectId: "trip-planner-f11b4",
  storageBucket: "trip-planner-f11b4.firebasestorage.app",
  messagingSenderId: "721857948863",
  appId: "1:721857948863:web:8518fd8b49fde0f7ceaa0a",
  measurementId: "G-NNK7W5EH3G",
};
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const auth = firebase.auth();
const db = firebase.firestore();
window.firebaseAuth = auth;
window.firebaseDb = db;
