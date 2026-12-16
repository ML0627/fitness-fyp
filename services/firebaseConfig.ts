import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, initializeAuth } from 'firebase/auth';
// @ts-ignore: some firebase versions miss this export in their typings
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: 'AIzaSyCGv_BJIHwMGX5XnT4TYzY5y9cCMHjRsbo',
  authDomain: 'fyp-project-aabad.firebaseapp.com',
  projectId: 'fyp-project-aabad',
  storageBucket: 'fyp-project-aabad.firebasestorage.app',
  messagingSenderId: '732108859162',
  appId: '1:732108859162:web:292118575f08089660eea3',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createAuth() {
  if (Platform.OS === 'web') return getAuth(app);
  try {
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    return getAuth(app); // already initialised (Fast Refresh)
  }
}

export const auth = createAuth();
export const db = getFirestore(app);