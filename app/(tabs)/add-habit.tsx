import { DATABASE_ID, databases } from '@/lib/appwrite';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from "expo-router";
import { useState } from 'react';
import { StyleSheet, Text, View } from "react-native";
import { ID } from 'react-native-appwrite';
import { Button, SegmentedButtons, TextInput } from "react-native-paper";

const FREQUENCIES = ["daily", "weekly", "monthly"];

const COLORS = {
    primary: '#0046FF',
    inactive: '#8E8E93',
    background: '#FFFFFF',
};

export default function AddHabitScreen() {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [frequency, setFrequency] = useState(FREQUENCIES[0]);
    const [error,setError] = useState<string | null>(null) ;
    const auth = useAuth()
    const canSubmit = title.trim().length > 0;
    const router = useRouter();
    const handleSubmit = async () => {
        
        if(!auth?.user) return ;
        try{
        await databases.createDocument(DATABASE_ID , "habits" , ID.unique() , {
            user_id : auth.user.$id ,
            title ,
            description ,
            frequency ,
            streak_count : 0 ,
            last_completed: new Date().toISOString()
        });
        router.back()
    }catch(error)
    {
        if(error instanceof Error){
            setError(error.message) ;
            return;
        }
        setError("An error occurred while adding the habit.") ;
    }
    }

    return (
        <View style={styles.container}>
         

            <TextInput
                label="Title"
                mode="outlined"
                value={title}
                onChangeText={setTitle}
                outlineColor={COLORS.inactive}
                activeOutlineColor={COLORS.primary}
                style={styles.input}
            />

            <TextInput
                label="Description"
                mode="outlined"
                multiline
                numberOfLines={4}
                value={description}
                onChangeText={setDescription}
                outlineColor={COLORS.inactive}
                activeOutlineColor={COLORS.primary}
                style={[styles.input, styles.description]}
            />

                    <View style={styles.frequenciesContainer}>
                        <SegmentedButtons
                            value={frequency}
                            onValueChange={setFrequency}
                            buttons={FREQUENCIES.map((f) => ({ value: f, label: f.charAt(0).toUpperCase() + f.slice(1) }))}
                            style={styles.segmentedButtons}
                            density="regular"
                            theme={{ colors: { primary: COLORS.primary } }}
                        />
                    </View>

            <Button
                style={styles.button}
                mode="contained"
                onPress={handleSubmit}
                disabled={!canSubmit}
                contentStyle={styles.buttonContent}
                buttonColor={COLORS.primary}
            >
                Add Habit
            </Button>
            {error && <Text style={{color : 'red' , marginTop : 10}}>{error}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
    },
    logo: {
        color: COLORS.primary,
        fontWeight: '700',
        marginBottom: 14,
    },
    input: {
        marginBottom: 12,
    },
    description: {
        minHeight: 100,
        textAlignVertical: 'top',
    },
    frequenciesContainer: {
        marginVertical: 18,
    },
    segmentedButtons: {
        width: '100%',
    },
    button: {
        marginTop: 8,
        borderRadius: 10,
        elevation: 2,
    },
    buttonContent: {
        paddingVertical: 8,
    },
});
