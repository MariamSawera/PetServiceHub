import { initializeApp } from "firebase/app";
import { deleteToken, getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import serviceWorkerUrl from "./firebase-messaging-sw.js?worker&url";
import { registerPushToken, removePushToken } from "../features/Notifications/services/notificationApi";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);

const getFirebaseServiceWorkerRegistration = () => navigator.serviceWorker.register(serviceWorkerUrl, { type: "module" });

export async function getFirebaseMessaging() {
  if (!(await isSupported())) return null;

  return getMessaging(app);
}

export async function enablePushNotifications() {
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  const messaging = await getFirebaseMessaging();
  if (!messaging) return "unsupported";
  if (!import.meta.env.VITE_FIREBASE_VAPID_KEY) {
    throw new Error("VITE_FIREBASE_VAPID_KEY is not configured");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";

  const serviceWorkerRegistration = await getFirebaseServiceWorkerRegistration();
  const token = await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration,
  });
  if (!token) throw new Error("Firebase did not return a push token");

  await registerPushToken(token);
  return "enabled";
}

export async function listenForPushMessages(callback) {
  const messaging = await getFirebaseMessaging();
  return messaging ? onMessage(messaging, callback) : () => {};
}

export async function removePushNotifications() {
  if (!("serviceWorker" in navigator) || !("Notification" in window)
    || Notification.permission !== "granted" || !import.meta.env.VITE_FIREBASE_VAPID_KEY) return;
  const messaging = await getFirebaseMessaging();
  if (!messaging) return;

  const token = await getToken(messaging, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: await getFirebaseServiceWorkerRegistration(),
  });
  if (token) {
    await removePushToken(token);
  }
  await deleteToken(messaging);
}