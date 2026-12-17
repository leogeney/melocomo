import "@fontsource/young-serif";
import "@fontsource-variable/figtree";
import "./index.css";
import { writeTo } from "./lib/contact";

document.querySelectorAll<HTMLButtonElement>("[data-correo]").forEach((b) => b.addEventListener("click", () => writeTo(`¿Me lo como?: ${b.dataset.correo}`)));
