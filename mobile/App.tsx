import { StyleSheet, Text, View } from "react-native";

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>CírculoApp</Text>
      <Text style={styles.subtitle}>Em construção</Text>
      <Text style={styles.description}>
        O app nativo será desenvolvido a partir da Fase 2.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1e3a8a",
  },
  subtitle: {
    fontSize: 20,
    fontWeight: "600",
    marginBottom: 20,
    color: "#4b5563",
  },
  description: {
    fontSize: 16,
    textAlign: "center",
    color: "#6b7280",
  },
});
