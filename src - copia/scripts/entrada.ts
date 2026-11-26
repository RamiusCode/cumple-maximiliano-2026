// Animación de entrada de la invitación.
// Cada parte de una sección (título, foto, texto, botón...) entra por separado,
// cuando aparece en pantalla, deslizando desde la izquierda o la derecha.
// Al llegar hace un destello verde neón, como un cartel que se enciende.
// La usan todas las secciones, así entran todas igual.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const DISTANCIA = 70; // px desde el costado
const BRILLO_ON =
  "drop-shadow(0 0 14px rgba(34, 255, 102, 0.95)) brightness(1.3)";
const BRILLO_OFF = "drop-shadow(0 0 0px rgba(34, 255, 102, 0)) brightness(1)";

type Lado = "izq" | "der" | "centro";
/** Un selector (si encuentra varios elementos, entran uno tras otro) o un selector con lado fijo */
type Parte = string | { sel: string; lado: Lado };

interface Opciones {
  /** Partes que entran, en orden. Si no se indica el lado, alternan izq / der */
  partes: Parte[];
  /** Caja que envuelve las partes (tarjeta): solo aparece, sin moverse */
  contenedor?: string;
  /** Se ejecuta una sola vez, cuando entra la primera parte (animaciones continuas) */
  alEntrar?: () => void;
  /** Si la primera parte entra desde la derecha */
  empezarDerecha?: boolean;
}

interface Item {
  el: HTMLElement;
  lado: Lado;
  retraso: number;
}

const estadoInicial = (lado: Lado) =>
  lado === "centro"
    ? { opacity: 0, x: 0, scale: 0.6, filter: BRILLO_OFF }
    : { opacity: 0, x: lado === "izq" ? -DISTANCIA : DISTANCIA, filter: BRILLO_OFF };

export function entradaNeon({
  partes,
  contenedor,
  alEntrar,
  empezarDerecha = false,
}: Opciones) {
  const items: Item[] = [];
  let alternado = empezarDerecha ? 1 : 0;

  partes.forEach((parte) => {
    const sel = typeof parte === "string" ? parte : parte.sel;
    const fijo = typeof parte === "string" ? null : parte.lado;
    document.querySelectorAll<HTMLElement>(sel).forEach((el, i) => {
      const lado: Lado = fijo ?? (alternado++ % 2 === 0 ? "izq" : "der");
      // Los que comparten selector (ej. los números del contador) entran escalonados
      items.push({ el, lado, retraso: i * 0.15 });
    });
  });
  if (items.length === 0) return;

  // La tarjeta que los envuelve solo aparece
  const caja = contenedor ? document.querySelector<HTMLElement>(contenedor) : null;
  if (caja) {
    gsap.set(caja, { opacity: 0 });
    ScrollTrigger.create({
      trigger: caja,
      start: "top 92%",
      onEnter: () => gsap.to(caja, { opacity: 1, duration: 0.6, ease: "power1.out" }),
      onLeaveBack: () => gsap.set(caja, { opacity: 0 }),
    });
  }

  let yaEntro = false;

  items.forEach(({ el, lado, retraso }) => {
    gsap.set(el, estadoInicial(lado));

    ScrollTrigger.create({
      trigger: el,
      start: "top 92%",
      onEnter: () => {
        const d = retraso + (caja ? 0.15 : 0);
        gsap
          .timeline({ delay: d })
          .to(el, {
            opacity: 1,
            x: 0,
            scale: 1,
            duration: lado === "centro" ? 0.9 : 1.1,
            ease: lado === "centro" ? "back.out(1.6)" : "power3.out",
          })
          .to(el, { filter: BRILLO_ON, duration: 0.25, ease: "power1.out" }, "-=0.35")
          .to(el, {
            filter: BRILLO_OFF,
            duration: 0.6,
            ease: "power2.out",
            clearProps: "filter",
          });

        if (!yaEntro && alEntrar) alEntrar();
        yaEntro = true;
      },
      onLeaveBack: () => {
        gsap.killTweensOf(el, "opacity,x,scale,filter"); // deja vivos los pulsos/brillos
        gsap.set(el, estadoInicial(lado));
      },
    });
  });
}
