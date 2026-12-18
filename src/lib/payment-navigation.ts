/** Los destinos de regreso son internos y explícitos, incluso al abrir un enlace en otra pestaña. */
export function paymentReturn(
  origin?: string,
  commitmentId?: string,
  detailId?: string,
) {
  if (origin === "inicio") return { href: "/", label: "Volver a Inicio" };
  if (origin === "dinero")
    return { href: "/mi-dinero", label: "Volver a Mi dinero" };
  if (origin === "reservas")
    return { href: "/reservas", label: "Volver a Apartados" };
  if (origin === "detalle" && (detailId || commitmentId))
    return {
      href: `/compromisos/${encodeURIComponent(detailId ?? commitmentId!)}`,
      label: "Volver al compromiso",
    };
  if (origin === "compromisos" || commitmentId)
    return { href: "/compromisos", label: "Volver a Compromisos" };
  return { href: "/", label: "Volver a Inicio" };
}
