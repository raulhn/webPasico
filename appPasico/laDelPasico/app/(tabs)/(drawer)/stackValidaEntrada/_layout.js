import { Stack, router } from "expo-router";
import * as Constantes from "../../../../config/constantes.js";
import { CustomHeaderInicio } from "../../../../componentes/cabecera.jsx";
import { MaterialIcons } from "@expo/vector-icons";
import { TouchableOpacity } from "react-native";

export default function StackIndex() {
  return (
    <Stack
      screenOptions={{
        animation: "slide_from_right", // Animación al navegar
      }}
    >
      <Stack.Screen
        name="pantallaValidarEntradas"
        options={() => ({
          headerShown: true,
          title: "Validar entradas (QR)",
          header: (props) => <CustomHeaderInicio {...props} />,
        })}
      />
    </Stack>
  );
}
