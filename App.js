import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "habit-tracker:v1";

function todayKey() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function calcStreak(completedDates) {
  const set = new Set(completedDates || []);
  let streak = 0;

  const d = new Date();
  while (true) {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const key = `${yyyy}-${mm}-${dd}`;

    if (!set.has(key)) break;
    streak += 1;
    d.setDate(d.getDate() - 1);
  }

  return streak;
}

export default function App() {
  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");
  const [loaded, setLoaded] = useState(false);

  const today = useMemo(() => todayKey(), []);

  // Load on start
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setHabits(JSON.parse(raw));
      } catch (e) {
        console.log("Load error", e);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // Save on change (after first load)
  useEffect(() => {
    if (!loaded) return;
    (async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
      } catch (e) {
        console.log("Save error", e);
      }
    })();
  }, [habits, loaded]);

  function addHabit() {
    const n = name.trim();
    if (!n) return;

    setHabits((prev) => [
      { id: String(Date.now()), name: n, completedDates: [] },
      ...prev,
    ]);
    setName("");
  }

  function toggleToday(id) {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;

        const done = h.completedDates.includes(today);
        const nextDates = done
          ? h.completedDates.filter((d) => d !== today)
          : [...new Set([...h.completedDates, today])];

        return { ...h, completedDates: nextDates };
      })
    );
  }

  function removeHabit(id) {
    Alert.alert("Delete habit?", "This will remove it permanently.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => setHabits((prev) => prev.filter((h) => h.id !== id)),
      },
    ]);
  }

  // Portfolio polish: progress count
  const doneCount = habits.filter((h) => h.completedDates.includes(today)).length;
  const totalCount = habits.length;

  // Portfolio polish: sort not-done first
  const sortedHabits = [...habits].sort((a, b) => {
    const aDone = a.completedDates.includes(today) ? 1 : 0;
    const bDone = b.completedDates.includes(today) ? 1 : 0;
    return aDone - bDone; // not-done first
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Habit Tracker</Text>
        <Text style={styles.sub}>
          Today: {today} • Progress: {doneCount}/{totalCount}
        </Text>
      </View>

      <View style={styles.addRow}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Add a habit (e.g., Walk 10 min)"
          placeholderTextColor="#999"
          style={styles.input}
          returnKeyType="done"
          onSubmitEditing={addHabit}
        />
        <Pressable style={styles.addBtn} onPress={addHabit}>
          <Text style={styles.addBtnText}>Add</Text>
        </Pressable>
      </View>

      <FlatList
        data={sortedHabits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptyText}>Add one above to get started.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const done = item.completedDates.includes(today);
          const streak = calcStreak(item.completedDates);

          return (
            <View style={styles.card}>
              <View style={{ flex: 1 }}>
                <Text style={styles.habitName}>{item.name}</Text>
                <Text style={styles.habitSub}>
                  {done ? "Done today ✅" : "Not done today"} • Streak: {streak}
                </Text>
              </View>

              <Pressable
                style={[styles.btn, done ? styles.btnDone : styles.btnPrimary]}
                onPress={() => toggleToday(item.id)}
              >
                <Text style={styles.btnText}>{done ? "Undo" : "Done"}</Text>
              </Pressable>

              <Pressable style={styles.trash} onPress={() => removeHabit(item.id)}>
                <Text style={styles.trashText}>🗑️</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0b0b0b", padding: 16, gap: 12 },
  header: { marginTop: 8, gap: 4 },
  title: { color: "white", fontSize: 28, fontWeight: "900" },
  sub: { color: "#bdbdbd" },

  addRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  input: {
    flex: 1,
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: "white",
  },
  addBtn: {
    backgroundColor: "#1b1b1b",
    borderWidth: 1,
    borderColor: "#333",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  addBtnText: { color: "white", fontWeight: "900" },

  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#262626",
    borderRadius: 16,
    padding: 14,
    marginTop: 10,
  },
  habitName: { color: "white", fontSize: 18, fontWeight: "800" },
  habitSub: { color: "#bdbdbd", marginTop: 4 },

  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  btnPrimary: { backgroundColor: "#1f1f1f", borderColor: "#333" },
  btnDone: { backgroundColor: "#0f2a18", borderColor: "#245b36" },
  btnText: { color: "white", fontWeight: "900" },

  trash: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#2a2a2a",
    alignItems: "center",
    justifyContent: "center",
  },
  trashText: { fontSize: 16 },

  empty: { marginTop: 40, alignItems: "center", gap: 6 },
  emptyTitle: { color: "white", fontSize: 18, fontWeight: "800" },
  emptyText: { color: "#bdbdbd" },
});