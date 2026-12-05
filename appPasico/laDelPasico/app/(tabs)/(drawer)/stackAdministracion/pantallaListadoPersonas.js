import { View } from "react-native";
import { router } from "expo-router";
import ListadoPersonas from "../../../../componentes/persona/ListadoPersonas";
import { Boton } from "../../../../componentes/componentesUI/ComponentesUI";
import { useRol } from "../../../../hooks/useRol";

export default function PantallaListadoPersonas() {
  const { esRol } = useRol();
  return (
    <View style={{ flex: 1 }}>
      <ListadoPersonas />
    </View>
  );
}
