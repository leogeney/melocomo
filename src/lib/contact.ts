/** El correo se arma al tocar el botón: no queda escrito en la página, donde lo recogen los robots de spam. */
const parts = ["gmail.com", "leo26josegeney"];

export function writeTo(subject: string, body = "") {
  location.href = `mailto:${parts[1]}@${parts[0]}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
