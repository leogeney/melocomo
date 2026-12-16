import { useEffect, useRef, useState, type FormEvent } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";

interface Props {
  onCode: (code: string) => void;
  onClose: () => void;
}

/** Escáner de código de barras con la cámara (EAN-13 de los empaques). */
export function Scanner({ onCode, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let controls: IScannerControls | undefined;
    let done = false;
    reader
      .decodeFromConstraints({ video: { facingMode: "environment" } }, video.current!, (result) => {
        if (result && !done) {
          done = true;
          controls?.stop();
          navigator.vibrate?.(80);
          onCode(result.getText());
        }
      })
      .then((c) => {
        controls = c;
        if (done) c.stop();
      })
      .catch(() => setError("No se pudo abrir la cámara. Da permiso en el navegador o escribe el código abajo."));
    return () => controls?.stop();
  }, [onCode]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const c = manual.replace(/\D/g, "");
    if (c.length >= 8) onCode(c);
  }

  return (
    <div className="scanner" role="dialog" aria-modal="true" aria-label="Escanear código de barras">
      <div className="scan-card">
        <div className="scan-head">
          <h2>Escanear</h2>
          <button onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>
        <div className="viewport">
          <video ref={video} muted playsInline />
          <div className="aim" aria-hidden="true" />
        </div>
        <p className="muted">Apunta al código de barras del empaque.</p>
        {error && <p className="error">{error}</p>}
        <form onSubmit={submit} className="manual">
          <input
            id="manual-code"
            inputMode="numeric"
            placeholder="O escribe el código (ej. 7702011…)"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
          <button className="primary" type="submit">
            Buscar
          </button>
        </form>
      </div>
    </div>
  );
}
