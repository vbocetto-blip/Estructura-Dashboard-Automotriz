/* Pulso Motor multi-ciudad.
   Un solo código para todas las ciudades. Cada ciudad es un proyecto de Cloudflare Pages con su propia base D1
   y su variable CIUDAD (ver wrangler.toml en la raíz = Copiapó, y ciudades/<ciudad>/wrangler.toml).
   Los datos NUNCA se mezclan: cada proyecto solo ve su base. Este middleware solo rellena los textos de la ciudad
   ({{PM_...}}) en las páginas y scripts antes de entregarlos.
   Para abrir una ciudad nueva: agregarla aquí, crear su carpeta en ciudades/ y su proyecto en Cloudflare. */

const CIUDADES = {
  // Ansar Automotriz (La Serena): primer cliente de Pulso Motor. Mismo código que los paneles de Pulso Motor SpA
  // (Copiapó y Ovalle), con su marca, su base D1 y su link propios.
  ansar: {
    PM_SLUG: "ansar",
    PM_MARCA: "Ansar Automotriz",
    PM_HASHMARCA: "AnsarAutomotriz",
    PM_APP: "Ansar Automotriz",
    PM_CIUDAD: "La Serena",
    PM_REGION: "IV Región",
    PM_HASH: "LaSerena",
    PM_HASH2: "Coquimbo",
    PM_IG: "ansarautomotriz",
    PM_INICIO: "2026-11-02",
    PM_INICIO_TXT: "2 nov 2026",
    PM_DIRECCION: "Av. Balmaceda 1351, La Serena, al lado del estadio La Portada, frente al Unimarc.",
    PM_ZONA_RADAR: "La Serena, Coquimbo y el resto de la IV Región",
    PM_ZONA_LOCAL: "La Serena|Coquimbo|Vicuña|Andacollo|La Higuera|Paihuano",
    PM_ZONA_LOCAL_TXT: "La Serena, Coquimbo, Vicuña, Andacollo, La Higuera y Paihuano",
    PM_COMUNAS: ["La Serena", "Coquimbo", "Ovalle", "Vicuña", "Andacollo", "La Higuera", "Paihuano", "Monte Patria", "Punitaqui", "Río Hurtado", "Combarbalá", "Illapel", "Salamanca", "Los Vilos", "Canela"],
  },
};

const ATTR = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const TIPOS = /text\/html|javascript|manifest\+json/;
const SUF = c => "-pm-" + c.PM_SLUG;

function ciudadDe(env) {
  return CIUDADES[String((env && env.CIUDAD) || "ansar").toLowerCase()] || CIUDADES.ansar;
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) return next();

  const c = ciudadDe(env);

  // Si el navegador trae un ETag nuestro (con sufijo de ciudad), se lo quitamos para que el servidor de archivos responda 304.
  let req = request;
  const inm = request.headers.get("If-None-Match");
  if (inm && inm.includes(SUF(c))) {
    const h = new Headers(request.headers);
    h.set("If-None-Match", inm.split(SUF(c)).join(""));
    req = new Request(request, { headers: h });
  }

  const res = await next(req);
  const ct = res.headers.get("content-type") || "";
  if (res.status !== 200 || !TIPOS.test(ct)) return res;

  const texto = await res.text();
  if (!texto.includes("{{PM_")) return new Response(texto, res);

  const vals = {
    ...c,
    PM_ORIGIN: url.origin,
    PM_COMUNAS_OPTS: c.PM_COMUNAS.map(n => `<option value="${ATTR(n)}">`).join(""),
  };
  const salida = texto.replace(/\{\{(PM_[A-Z0-9_]+)\}\}/g, (m, k) => (k in vals && typeof vals[k] === "string" ? vals[k] : m));

  const h = new Headers(res.headers);
  h.delete("content-length");
  const et = h.get("etag");
  if (et) h.set("etag", et.replace(/"$/, SUF(c) + '"'));
  return new Response(salida, { status: 200, headers: h });
}
