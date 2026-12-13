import BloqueButacas from "./BloqueButacas";

const bloques = [
  [1, 13, 9],
  [3, 12, 6],
  [3, 11, 3],
  [1, 9, 1],
];

export default function Platea(props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 30, alignItems: "center" }}>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        {["IZQ", "DER"].map((lado) => (
          <div key={lado} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            {bloques.map(([filas, butacas, indice]) => (
              <BloqueButacas
                key={`${lado}-${indice}`}
                {...props}
                filas={filas}
                butacas={butacas}
                indice={indice}
                tipo="PLATEA"
                lado={lado}
                reverse={lado === "DER" ? 1 : 0}
              />
            ))}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", justifyContent: "center" }}>
        {["PLATEA_LAT_IZQ", "PLATEA_LAT_DER"].map((tipo, index) => (
          <div key={tipo} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <BloqueButacas
              {...props}
              filas={1}
              butacas={7}
              indice={2}
              tipo={tipo}
              lado={index ? "DER" : "IZQ"}
              reverse={index ? 1 : 0}
            />
            <BloqueButacas
              {...props}
              filas={1}
              butacas={6}
              indice={1}
              tipo={tipo}
              lado={index ? "DER" : "IZQ"}
              reverse={index ? 1 : 0}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
