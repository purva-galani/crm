import { Client, Account, Avatars } from 'react-native-appwrite';

// Initialize the Appwrite client
export const client = new Client()
  .setEndpoint('https://fra.cloud.appwrite.io/v1') // Your Appwrite endpoint
  .setProject('681884cf00016b7744dc')              // Your Appwrite project ID
  .setPlatform('com.test.servicevale');            // Your bundle ID / package name

// Initialize services
export const account = new Account(client);
export const avatars = new Avatars(client);
