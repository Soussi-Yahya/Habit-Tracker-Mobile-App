import { Account, Client, Databases } from 'react-native-appwrite';



const rawEndpoint = process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT ?? '';
const endpoint = rawEndpoint.replace(/;+$/g, '').replace(/^'+|'+$/g, '').trim();
const projectId = (process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID ?? '').replace(/;+$/g, '').replace(/^'+|'+$/g, '').trim();
const platform = (process.env.EXPO_PUBLIC_APPWRITE_PLATFORM ?? '').replace(/;+$/g, '').replace(/^'+|'+$/g, '').trim();

if (!endpoint) {
    throw new Error('Missing EXPO_PUBLIC_APPWRITE_ENDPOINT environment variable');
}
export const client = new Client();
client.setEndpoint(endpoint).setProject(projectId).setPlatform(platform);

export const account = new Account(client);
export const databases = new Databases(client);

export const DATABASE_ID = (process.env.EXPO_PUBLIC_DB_ID ?? '').replace(/;+$/g, '').replace(/^'+|'+$/g, '').trim();


export interface RealTimeResponse
{
    events : string[] ;
    payload : any ;
}