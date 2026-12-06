export function formatearFechaEspana(fecha: string | null | undefined): string {
  if (!fecha) return '';

  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(
    fecha,
  );
  if (!coincidencia) return fecha;

  const [, anio, mes, dia, horas, minutos] = coincidencia;
  return `${dia}/${mes}/${anio} ${horas}:${minutos}`;
}
