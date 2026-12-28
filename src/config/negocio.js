/**
 * Datos públicos del local: la única fuente para el pie de página, el
 * JSON-LD, la carta en HTML y las pruebas. Sin dependencias ni alias `@/`,
 * porque también lo lee Vite en el build.
 *
 * Fuera del código hay dos copias que se cambian a mano: public/llms.txt
 * (npm test avisa si se desfasa) y la ficha de Google Maps.
 */
export const SITE_URL = "https://frostbyte.com.co";

export const NEGOCIO = {
  name: "Frostbyte",
  streetAddress: "Cra. 8 #18-13",
  city: "Cumbal",
  region: "Nariño",
  country: "Colombia",
  phone: "+573164277879",
  phoneDisplay: "316 427 7879",
  whatsapp: "https://wa.me/573164277879",
  map: "https://maps.google.com/maps?cid=6516754935463884621",
};

export const OPENING_HOURS = [
  {
    days: "Lunes a jueves",
    hours: "2:00 p. m. a 10:00 p. m.",
    schema: { dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday"], opens: "14:00", closes: "22:00" },
  },
  {
    days: "Viernes y sábado",
    hours: "2:00 p. m. a 1:00 a. m.",
    schema: { dayOfWeek: ["Friday", "Saturday"], opens: "14:00", closes: "01:00" },
  },
  {
    days: "Domingo",
    hours: "1:00 p. m. a 9:00 p. m.",
    schema: { dayOfWeek: ["Sunday"], opens: "13:00", closes: "21:00" },
  },
];
