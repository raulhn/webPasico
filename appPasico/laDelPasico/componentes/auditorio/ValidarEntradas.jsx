import { useContext, useRef, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { AuthContext } from "../../providers/AuthContext";
import { useRol } from "../../hooks/useRol";
import { Boton } from "../componentesUI/ComponentesUI";
import ServiceValidacionEntradas from "../../servicios/serviceValidacionEntradas";

function interpretarQr(datos) {
  try {
    const qr = JSON.parse(datos);
    if (qr && qr.id_reserva && qr.id_evento) return qr;
  } catch {
    return null;
  }
  return null;
}

export default function ValidarEntradas() {
  const { cerrarSesion } = useContext(AuthContext);
  const { esRol } = useRol();
  const [permiso, solicitarPermiso] = useCameraPermissions();
  const [resultado, setResultado] = useState(null);
  const procesando = useRef(false);

  if (!esRol(["ADMINISTRADOR"])) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>No tienes permisos para validar entradas.</Text>
      </View>
    );
  }

  if (!permiso) return <View style={estilos.centrado} />;

  if (!permiso.granted) {
    return (
      <View style={estilos.centrado}>
        <Text style={estilos.texto}>
          Se necesita acceso a la cámara para leer los QR.
        </Text>
        <Boton
          onPress={solicitarPermiso}
          nombre="Permitir cámara"
          color="#007BFF"
          colorTexto="#FFF"
        />
      </View>
    );
  }

  const alLeer = async ({ data }) => {
    if (procesando.current) return;
    procesando.current = true;
    const qr = interpretarQr(data);
    if (!qr) {
      setResultado({ tipo: "INVALIDA", mensaje: "QR no reconocido" });
      return;
    }
    try {
      const respuesta = await ServiceValidacionEntradas.validarEntrada(
        qr.id_reserva,
        qr.id_evento,
        cerrarSesion
      );
      if (respuesta.error) {
        setResultado({
          tipo: "ERROR",
          mensaje: respuesta.mensaje || "No se pudo validar la entrada",
        });
      } else {
        const v = respuesta.validacion;
        setResultado({
          tipo: v.estado,
          evento: v.evento,
          asientos: v.asientos || [],
          mensaje:
            v.estado === "VALIDA"
              ? `Entrada válida. Validaciones: ${v.veces}`
              : "Entrada no válida",
        });
      }
    } catch {
      setResultado({ tipo: "ERROR", mensaje: "Error de red al validar" });
    }
  };

  const siguiente = () => {
    procesando.current = false;
    setResultado(null);
  };

  if (resultado) {
    const color = resultado.tipo === "VALIDA" ? "#2e9e44" : "#d33";
    return (
      <View style={[estilos.centrado, { backgroundColor: color }]}>
        <Text style={estilos.titulo}>{resultado.tipo}</Text>
        <Text style={estilos.titulo}>{resultado.mensaje}</Text>
        {resultado.evento ? (
          <View style={estilos.detalles}>
            <Text style={estilos.detalleTitulo}>Evento: {resultado.evento}</Text>
            <Text style={estilos.detalleTitulo}>Asientos:</Text>
            {resultado.asientos.map((asiento) => (
              <Text
                key={`${asiento.tipo}-${asiento.num_asiento}`}
                style={estilos.asiento}
              >
                • {asiento.tipo} - Fila {Math.floor(asiento.num_asiento / 100)} -
                Asiento {asiento.num_asiento % 100}
              </Text>
            ))}
          </View>
        ) : null}
        <Boton
          onPress={siguiente}
          nombre="Escanear otra"
          color="#FFF"
          colorTexto="#000"
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        onBarcodeScanned={alLeer}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  centrado: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    gap: 16,
  },
  texto: { fontSize: 16, textAlign: "center" },
  titulo: { fontSize: 22, fontWeight: "bold", color: "#fff", textAlign: "center" },
  detalles: { alignSelf: "stretch", gap: 6 },
  detalleTitulo: { fontSize: 18, fontWeight: "bold", color: "#fff" },
  asiento: { fontSize: 16, color: "#fff" },
});
