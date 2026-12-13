export default function Butaca({ asiento, ocupada, seleccionada, onClick }) {
  const etiqueta = `${asiento.tipo} - Fila ${Math.floor(asiento.num_asiento / 100)} - Asiento ${asiento.num_asiento % 100}`;
  return (
    <button
      type="button"
      title={etiqueta}
      disabled={ocupada}
      onClick={() => onClick(asiento)}
      style={{
        width: 28,
        height: 28,
        padding: 0,
        border: "1px solid #555",
        borderRadius: 5,
        cursor: ocupada ? "not-allowed" : "pointer",
        background: ocupada ? "#777" : seleccionada ? "#3182ce" : "#e8f1fb",
        color: ocupada ? "#fff" : seleccionada ? "#fff" : "#123",
      }}
      aria-label={etiqueta}
    >
      {asiento.num_asiento % 100}
    </button>
  );
}
