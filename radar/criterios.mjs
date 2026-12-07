/* Criterio del Radar automático, por ciudad.
   Se ajusta aquí (cambiar como máximo 2 pesos por revisión, cada 2 semanas, contra los mandatos firmados).
   Cada ciudad recibe SOLO los avisos de sus comunas; la mediana de mercado se calcula con toda la III y IV Región. */

export const PESOS = { margen: 30, motivacion: 20, salida: 20, frescura: 10, riesgo: 10, facilidad: 10 };

export const CIUDADES = {
  /* Ansar Automotriz · La Serena. Criterio de Ansar: solo particulares, ganancia de $1,5M para arriba,
     avisos frescos primero (los de 0 a 5 días puntúan más), autos 2015 o más nuevos (el Radar ya oculta los anteriores).
     Zona: provincia de Elqui + provincia de Choapa (4-dic-2026: potenciar consignación en toda la IV Región).
     Ovalle/Limarí queda para el Radar de Pulso Motor Ovalle, para no llamar dos veces al mismo dueño. */
  ansar: {
    nombre: "La Serena",
    panel: "https://estructura-dashboard-automotriz.pages.dev",
    comunas: ["La Serena", "Coquimbo", "Vicuña", "Andacollo", "La Higuera", "Paihuano",
              "Illapel", "Salamanca", "Los Vilos", "Canela"],
    comunaCentral: "La Serena",
    precioMin: 3_000_000, precioMax: 120_000_000,  // 4-dic: desde $3M · 7-dic-2026: hasta $120M para sumar alta gama
    anioMin: 2015,
    kmMaxCamioneta: 125_000, kmMaxAuto: 125_000,  // 7-dic-2026: solo autos con menos de 125.000 km (también en el relleno)
    diasMax: 20,                      // 4-dic-2026: avisos de hasta 20 días publicados (antes 30); aplica también al relleno
    gananciaMin: 1_500_000,
    anioMenosMargen: 2100,            // sin excepción: todo auto debe dejar $1,5M o más
    gananciaMinNuevos: 1_500_000,
    soloSegmentoCConPuntaje: 80,
    maxNuevosPorDia: 250,             // 7-dic-2026: la mayor cantidad posible con margen (antes 150)
    minimoEnRadar: 150,               // 7-dic: 150 (antes 120) · manda hasta ese mínimo para que, descontando los ya contactados, queden 55 libres; completa con los mejores bajo la mediana (marcados "completa mínimo diario")
    contactarHoy: 55,                 // el panel pone bandera "contactar hoy" a los 55 mejores AVISOS LIBRES (sin contactar), aunque no lleguen a 75 puntos
    rellenoAnioMin: 2015, rellenoPrecioMin: 3_000_000,  // piso del relleno; nunca anteriores a 2015 (el panel los oculta)
    /* Pedidos especiales de Ansar (2-dic-2026): modelos que Ansar quiere consignar sí o sí.
       Se buscan en Mercado Libre de TODO Chile (solo particulares) y entran con criterio flojo:
       si no dan la ganancia de $1,5M igual entran, ordenados por puntaje y con el margen a la vista.
       El dueño trae el auto a la sucursal de La Serena para tasar. */
    pedidos: [
      /* 4-dic-2026: todos los pedidos solo IV Región (nada de Región Metropolitana ni otras regiones) */
      { nombre: "Audi Q3 2022+", rutas: ["audi/q3"], modelos: ["Q3"], anioMin: 2022, precioMax: 23_000_000, region: "coquimbo" },
      { nombre: "Jeep Cherokee / Grand Cherokee", rutas: ["jeep/cherokee", "jeep/grand-cherokee"], modelos: ["Cherokee", "Grand Cherokee"], anioMin: 2012, precioMax: 23_000_000, region: "coquimbo" },
      /* 2-dic-2026: Suzuki Baleno 2023, solo La Serena / Coquimbo y alrededores (comunas de la ciudad) */
      { nombre: "Suzuki Baleno 2023", rutas: ["suzuki/baleno"], modelos: ["Baleno"], anioMin: 2023, anioMax: 2023, precioMax: 60_000_000, region: "coquimbo", soloZona: true },
      /* 4-dic-2026: Ford Ranger diésel 2024 en adelante, toda la IV Región. Hay compradores esperando con pago al contado:
         va primero en el Radar. La Ranger nueva en Chile es diésel salvo la Raptor (bencina): se excluye Raptor y cualquier aviso que diga bencina. */
      { nombre: "Ford Ranger diésel 2024+", rutas: ["ford/ranger"], modelos: ["Ranger"], anioMin: 2024, precioMax: 60_000_000, region: "coquimbo",
        excluir: /raptor|bencina|gasolina|nafta|ecoboost/i, prioridad: 25, nota: "compradores al contado esperando · confirmar diésel en el llamado" },
    ],
    pedidoMaxPorModelo: 40,
  },
};

/* Las 15 comunas de la IV Región. Los pedidos especiales (region: "coquimbo") solo aceptan avisos de estas comunas,
   y el panel saca del Radar los avisos automáticos sin tomar que queden fuera de esta lista. */
export const IV_REGION = ["La Serena", "Coquimbo", "Andacollo", "La Higuera", "Paihuano", "Vicuña",
  "Illapel", "Canela", "Los Vilos", "Salamanca", "Ovalle", "Combarbalá", "Monte Patria", "Punitaqui", "Río Hurtado"];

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
