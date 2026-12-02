/* Criterio del Radar automático, por ciudad.
   Se ajusta aquí (cambiar como máximo 2 pesos por revisión, cada 2 semanas, contra los mandatos firmados).
   Cada ciudad recibe SOLO los avisos de sus comunas; la mediana de mercado se calcula con toda la III y IV Región. */

export const PESOS = { margen: 30, motivacion: 20, salida: 20, frescura: 10, riesgo: 10, facilidad: 10 };

export const CIUDADES = {
  /* Ansar Automotriz · La Serena. Criterio de Ansar: solo particulares, ganancia de $1,5M para arriba,
     avisos frescos primero (los de 0 a 5 días puntúan más), autos 2015 o más nuevos (el Radar ya oculta los anteriores).
     Zona: provincia de Elqui. Ovalle/Limarí queda para el Radar de Pulso Motor Ovalle, para no llamar dos veces al mismo dueño. */
  ansar: {
    nombre: "La Serena",
    panel: "https://estructura-dashboard-automotriz.pages.dev",
    comunas: ["La Serena", "Coquimbo", "Vicuña", "Andacollo", "La Higuera", "Paihuano"],
    comunaCentral: "La Serena",
    precioMin: 5_000_000, precioMax: 60_000_000,
    anioMin: 2015,
    kmMaxCamioneta: 250_000, kmMaxAuto: 200_000,
    diasMax: 30,
    gananciaMin: 1_500_000,
    anioMenosMargen: 2100,            // sin excepción: todo auto debe dejar $1,5M o más
    gananciaMinNuevos: 1_500_000,
    soloSegmentoCConPuntaje: 80,
    maxNuevosPorDia: 60,
    minimoEnRadar: 0,
    /* Pedidos especiales de Ansar (2-dic-2026): modelos que Ansar quiere consignar sí o sí.
       Se buscan en Mercado Libre de TODO Chile (solo particulares) y entran con criterio flojo:
       si no dan la ganancia de $1,5M igual entran, ordenados por puntaje y con el margen a la vista.
       El dueño trae el auto a la sucursal de La Serena para tasar. */
    pedidos: [
      { nombre: "Audi Q3 2022+", rutas: ["audi/q3"], modelos: ["Q3"], anioMin: 2022, precioMax: 23_000_000 },
      /* 2-dic-2026: Cherokee solo de La Serena / Coquimbo y alrededores (los de otras regiones salen del Radar) */
      { nombre: "Jeep Cherokee / Grand Cherokee", rutas: ["jeep/cherokee", "jeep/grand-cherokee"], modelos: ["Cherokee", "Grand Cherokee"], anioMin: 2012, precioMax: 23_000_000, region: "coquimbo", soloZona: true },
      /* 2-dic-2026: Suzuki Baleno 2023, solo La Serena / Coquimbo y alrededores (comunas de la ciudad) */
      { nombre: "Suzuki Baleno 2023", rutas: ["suzuki/baleno"], modelos: ["Baleno"], anioMin: 2023, anioMax: 2023, precioMax: 60_000_000, region: "coquimbo", soloZona: true },
    ],
    pedidoMaxPorModelo: 40,
  },
};

/* Palabras que sacan un aviso (no se puede consignar) */
export const EXCLUIR = /sin papeles|con deuda|para desarme|desarme|solo repuestos|por partes|remate|siniestrad|sin permiso de circulaci|embargad|prenda vigente|leasing/i;
/* Señales de que el aviso es de automotora aunque diga particular */
export const AUTOMOTORA = /automotora|financiamiento|cr[eé]dito (inmediato|automotriz|directo)|pie \$?0|recibimos tu auto|parte de pago|stock|seminuevos|showroom|concesionari/i;
/* Motivación del dueño */
export const MOTIVO = [
  [/urgente|urge/i, "urgente"], [/viaj|me voy|cambio de ciudad|me cambio|traslado/i, "viaje / traslado"],
  [/conversable|negociable|escucho ofertas|recibo ofertas|acepto ofertas|precio a conversar|conversamos/i, "conversable"],
  [/necesito vender|debo vender|por necesidad|liquido|liquidar|oportunidad/i, "necesita vender"],
  [/por renovaci|compr[eé] otro|cambio de auto|por cambio/i, "renovación"],
];
/* Riesgo mecánico o de trámite */
export const RIESGO = /detalle|falla|chocad|choque|golpe|para reparar|reparar|motor malo|caja mala|sin revisi[oó]n|humo|ruido/i;
