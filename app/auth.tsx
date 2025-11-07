import { useAuth } from "@/lib/auth-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { Button, Text, TextInput, useTheme } from "react-native-paper";


export default function AuthScreen()
{
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error , setError] = useState<string | null>(null);

    const theme = useTheme();
    const router = useRouter();

    const {signIn , signUp} = useAuth();


    const handleSwitchMode = () => {
        setIsSignUp(!isSignUp);
    }
    const handleAuth =  async() => {
        if(!email || !password) {
            setError("Please enter both email and password.");
            return;
        }
        if(password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }
        setError(null);
        
        if(isSignUp){
            const signUpError = await signUp(email,password);
            if(signUpError){
                setError(signUpError);
                return ; 
            }
                // after successful sign up (which signs in), navigate to the app
                router.replace("/");
        }else{
            const signInError = await signIn(email,password);
            if(signInError){
                setError(signInError);
                return ; 
            }
            router.replace("/");
        }
    }

    return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
        <View>
            <Text style={styles.title} variant="headlineMedium">{isSignUp ? "Create Account" : "Sign In"}</Text>
            <TextInput style = {styles.input} onChangeText={setEmail} label="Email" autoCapitalize="none" placeholder="example@gmail.com" keyboardType="email-address" mode ="outlined" />
            <TextInput style={styles.input} onChangeText={setPassword} label="Password" autoCapitalize="none" placeholder="********" secureTextEntry mode ="outlined" />
            <Button  style={styles.button} mode="contained" onPress={() => {handleAuth()}}>{isSignUp ? "Sign Up" : "Sign In"}</Button>
            
            {error ? <Text style={{color: theme.colors.error, marginTop: 8}}>{error}</Text> : null}
            
            <Button style={styles.button} mode="text" onPress={handleSwitchMode}>{isSignUp ? "Already have an account? Sign In" : "Don't have an account? Create one"}</Button>
        </View>
    </KeyboardAvoidingView>
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",

        padding: 16,

    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 16,
    },
    input: {
        marginBottom: 12,
    },
    button: {
        marginTop: 12,
    },
});