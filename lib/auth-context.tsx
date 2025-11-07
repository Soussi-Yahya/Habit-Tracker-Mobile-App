import React, { useContext, useEffect, useState } from "react";
import { ID, Models } from "react-native-appwrite";
import { account } from "./appwrite";


type AuthContextType = {
    user: Models.User<Models.Preferences> | null;
    isLoadingUser : boolean;
    signIn: (email: string, password: string) => Promise<string | null>;
    signUp: (email: string, password: string) => Promise<string | null>;
    signOut: () => Promise<void>;
};

const AuthContext = React.createContext<AuthContextType | null>(null);


export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<Models.User<Models.Preferences> | null>(null);

    const [isLoadingUser, setIsLoadingUser] = useState(true);
   
    useEffect(() => {
        getUser();
    },[])


    const getUser = async()=>
    {
        try{
            const session = await account.get() ; 
            setUser(session) ; 
        }catch(error){
            setUser(null) ;
        }finally{
            setIsLoadingUser(false) ;
        }
    }

    const signUp = async (email: string, password: string) => {
        try{
            await account.create(ID.unique(),email,password)  ;
            await signIn(email,password);
            return null;

        }catch(error){
            if(error instanceof Error){
                return error.message;
            }
            return "An error occurred during sign up.";
        }
    }
    const signIn = async (email: string, password: string) => {
        try{
            await account.createEmailPasswordSession(email,password)  ;
            const session =  await account.get() ;
            setUser(session) ;
            return null
        }catch(error){
            if(error instanceof Error){
                return error.message;
            }
            return "An error occurred during sign in.";
        }
    }
    const signOut = async () => {
        try{
            await account.deleteSession("current")  ;
        }catch(error){
            console.log("Error signing out:",error) ;
        }finally{
            setUser(null) ;
        }
    }

    return <AuthContext.Provider value={{ user , isLoadingUser , signIn, signUp , signOut }}>{children}</AuthContext.Provider>;
}


export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
