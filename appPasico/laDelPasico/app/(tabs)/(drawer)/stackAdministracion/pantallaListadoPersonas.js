import { View } from "react-native";
import { router } from "expo-router";
import ListadoPersonas from "../../../../componentes/persona/ListadoPersonas";
import { Boton } from "../../../../componentes/componentesUI/ComponentesUI";
import { useRol } from "../../../../hooks/useRol";

export default function PantallaListadoPersonas() {
  const { esRol } = useRol();
  return (
    <View style={{ flex: 1 }}>
      {esRol(["ADMINISTRADOR"]) && (
        <Boton
          onPress={() =>
            router.push(
              "/(tabs)/(drawer)/stackAdministracion/pantallaValidarEntradas"
            )
          }
          nombre="Validar entradas (QR)"
          color="#007BFF"
          colorTexto="#FFF"
        />
      )}
      <ListadoPersonas />
    </View>
  );
}
