import BloqueButacas from "./BloqueButacas";

const bloques = [
  [4, 13, 12],
  [8, 12, 4],
  [3, 11, 1],
];

export default function PatioButacas(props) {
  return (
    <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
      {["IZQ", "DER"].map((lado) => (
        <div key={lado} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          {bloques.map(([filas, butacas, indice]) => (
            <BloqueButacas
              key={`${lado}-${indice}`}
              {...props}
              filas={filas}
              butacas={butacas}
              indice={indice}
              tipo="PATIO"
              lado={lado}
              reverse={lado === "DER" ? 1 : 0}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
