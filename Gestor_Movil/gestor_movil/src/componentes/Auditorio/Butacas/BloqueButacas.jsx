import Butaca from "./Butaca";

export default function BloqueButacas({
  filas,
  butacas,
  indice,
  reverse = 0,
  tipo,
  lado,
  filtro,
  ocupados,
  seleccionados,
  onToggle,
}) {
  function numeroAsiento(fila, posicion) {
    const pasilloAlFinal = (lado === "IZQ") === (reverse === 0);
    const desdePasillo = pasilloAlFinal ? butacas - posicion + 1 : posicion;
    return fila * 100 + 2 * desdePasillo - (lado === "IZQ" ? 1 : 0);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {Array.from({ length: filas }, (_, index) => {
        const fila = filas - index + (indice - 1);
        return (
          <div
            key={fila}
            style={{
              display: "flex",
              flexDirection: reverse ? "row-reverse" : "row",
              gap: 5,
            }}
          >
            {Array.from({ length: butacas }, (_, position) => {
              const asiento = { tipo, num_asiento: numeroAsiento(fila, position + 1) };
              if (filtro && (asiento.num_asiento % 2 === 0) !== (filtro === "PARES")) {
                return null;
              }
              const clave = `${tipo}-${asiento.num_asiento}`;
              return (
                <Butaca
                  key={clave}
                  asiento={asiento}
                  ocupada={ocupados.has(clave)}
                  seleccionada={seleccionados.has(clave)}
                  onClick={onToggle}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
