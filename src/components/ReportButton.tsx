import { writeTo } from "../lib/contact";

/** Para avisar de un dato o una foto equivocada. */
export function ReportButton({ about }: { about: string }) {
  return (
    <button className="link" onClick={() => writeTo(`¿Me lo como?: revisar ${about}`, "Qué está mal:\n\n")}>
      Reportar un error
    </button>
  );
}
