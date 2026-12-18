export type HelpSection = "home" | "money" | "commitments" | "payments" | "calendar" | "settings";

export const HELP: Record<HelpSection, { title: string; steps: { title: string; text: string }[] }> = {
  home: { title: "Tu primer paso", steps: [
    { title: "Elige lo que quieres llevar", text: "Puedes usar solo tus saldos, ingresos y gastos, solo tus compromisos o ambos. No tienes que configurar todo." },
    { title: "Empieza con lo que tienes hoy", text: "Añade una cuenta, una billetera o efectivo y escribe tu saldo real. No necesitas reconstruir todos los ingresos anteriores." },
    { title: "Los compromisos son opcionales", text: "Si quieres llevar una deuda o un aporte, créalo y registra sus pagos. También puedes registrar esos pagos sin descontar cuentas." },
  ] },
  money: { title: "Lleva tu dinero a tu ritmo", steps: [
    { title: "Añade dónde tienes tu dinero", text: "El nombre es tuyo: una cuenta bancaria, una billetera o efectivo. Después actualiza su saldo real." },
    { title: "Registra lo que entra o sale", text: "Recibí dinero suma; Registrar salida descuenta. No necesitas un compromiso para llevar tus gastos." },
    { title: "Mover no es gastar", text: "Transferir entre tus cuentas conserva el dinero total. Si un saldo real ya incluía ese movimiento, indícalo al revisar para no repetir su efecto." },
  ] },
  commitments: { title: "Organiza lo pendiente", steps: [
    { title: "Usa nombres que entiendas", text: "Crea tu compromiso y su tipo. Tú decides cómo llamarlo y si tiene intereses, cuotas o aportes." },
    { title: "Configura las cuotas juntas", text: "Elige cantidad, fechas, frecuencia e importe; luego ajusta solo las diferentes. Si no sabes cuántas faltan, usa la opción sin cantidad conocida." },
    { title: "Consulta y registra", text: "Abre un compromiso para ver sus fechas e historial. Registrar un pago no exige que lleves también saldos de cuentas." },
  ] },
  payments: { title: "Registra el pago con claridad", steps: [
    { title: "Elige qué pagaste", text: "Necesitas un compromiso para asociar el pago. Para un gasto cotidiano sin compromiso, usa Registrar salida en Mi dinero." },
    { title: "Decide qué saldo cambia", text: "Puedes descontar una cuenta o registrar sin afectar tus saldos. Antes de confirmar verás lo que cambiará." },
    { title: "Si lo hiciste antes", text: "Si solo la cuenta ya lo incluye, conserva ese saldo y aplica lo pendiente del compromiso. Si la deuda también lo incluye, añade un antecedente al historial sin volver a descontarlo." },
  ] },
  calendar: { title: "Consulta tus próximas fechas", steps: [
    { title: "Elige el mes o un día", text: "Seleccionar un día filtra la agenda. Mostrar todo el mes vuelve a mostrarla completa." },
    { title: "Abre el compromiso", text: "Desde la agenda puedes consultar su detalle. Las cuotas cubiertas quedan visibles en cero; reservar dinero o guardar un borrador no las paga." },
  ] },
  settings: { title: "Ajusta tus preferencias", steps: [
    { title: "Vencimientos e inactividad son distintos", text: "Puedes configurarlos por separado. Cada compromiso puede heredar las preferencias de vencimiento o usar las suyas." },
    { title: "Guardar no envía avisos", text: "Guarda los plazos para tu cuenta y activa los avisos en cada dispositivo donde quieras recibirlos." },
  ] },
};

export function helpSection(path: string): HelpSection {
  if (path.startsWith("/pagos")) return "payments";
  if (path.startsWith("/mi-dinero")) return "money";
  if (path === "/calendario") return "calendar";
  if (path === "/ajustes") return "settings";
  return path === "/" ? "home" : "commitments";
}
