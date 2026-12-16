"""
Convierte fotos de Open Food Facts (tomadas por usuarios, con fondo) en fotos tipo estudio:
quita el fondo con rembg (modelo isnet-general-use), recorta al producto, lo centra
en un lienzo blanco cuadrado y agrega una sombra suave.

Uso: python fotos_estudio.py carpeta_entrada carpeta_salida [fotos-config.json]
Licencia de las fotos de origen: CC BY-SA (Open Food Facts). Las fotos resultantes
quedan bajo la misma licencia y se atribuyen en la app.
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageFilter
from rembg import new_session, remove

SIZE = 600          # lado del lienzo final
FILL = 0.84         # alto/ancho máximo que ocupa el producto
SESSIONS: dict = {}


def session_for(name: str):
    if name not in SESSIONS:
        SESSIONS[name] = new_session(name)
    return SESSIONS[name]


MODEL = "isnet-general-use"


def studio(src: Path, dst: Path) -> str:
    img = Image.open(src).convert("RGB")
    # Subir resolución antes de recortar para que el borde quede limpio
    if max(img.size) > 1400:
        img.thumbnail((1400, 1400), Image.LANCZOS)
    if max(img.size) < 800:
        f = 800 / max(img.size)
        img = img.resize((round(img.width * f), round(img.height * f)), Image.LANCZOS)
    cut = remove(img, session=session_for(MODEL))
    alpha = cut.getchannel("A")
    # Limpia restos semitransparentes del fondo
    alpha = alpha.point(lambda v: 0 if v < 40 else v)
    cut.putalpha(alpha)
    box = alpha.getbbox()
    if not box:
        return "sin producto"
    obj = cut.crop(box)
    ratio = (obj.width * obj.height) / (img.width * img.height)
    # Control de calidad: si el recorte es muy chico, la foto ya era un primer plano
    # o se cortó parte del empaque → se usa la foto original centrada sobre blanco.
    touches = sum([box[0] <= 2, box[1] <= 2, box[2] >= img.width - 2, box[3] >= img.height - 2])
    if ratio < 0.18 or touches >= 3 or FORCE_ORIGINAL:
        return padded(img, dst, f"original ({ratio:.2f}, bordes {touches})")

    scale = min(SIZE * FILL / obj.width, SIZE * FILL / obj.height)
    obj = obj.resize((max(1, round(obj.width * scale)), max(1, round(obj.height * scale))), Image.LANCZOS)

    canvas = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 255))
    x = (SIZE - obj.width) // 2
    y = (SIZE - obj.height) // 2 - int(SIZE * 0.02)

    # Sombra de contacto: elipse difuminada bajo el producto
    shadow = Image.new("L", (SIZE, SIZE), 0)
    sw, sh = int(obj.width * 0.78), max(10, int(SIZE * 0.035))
    from PIL import ImageDraw
    ImageDraw.Draw(shadow).ellipse([SIZE // 2 - sw // 2, y + obj.height - sh // 2, SIZE // 2 + sw // 2, y + obj.height + sh // 2], fill=70)
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))
    canvas.paste((0, 0, 0, 255), (0, 0), shadow)
    # Se aclara la sombra mezclando con blanco
    canvas = Image.blend(Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 255)), canvas, 0.55)
    canvas.alpha_composite(obj, (x, y))
    canvas.convert("RGB").save(dst, "WEBP", quality=86, method=6)
    return f"ok ({ratio:.2f})"


FORCE_ORIGINAL = False


def padded(img: Image.Image, dst: Path, note: str) -> str:
    """Foto original sin quitar fondo, centrada en lienzo blanco con margen."""
    im = img.copy()
    im.thumbnail((int(SIZE * 0.9), int(SIZE * 0.9)), Image.LANCZOS)
    canvas = Image.new("RGB", (SIZE, SIZE), (255, 255, 255))
    canvas.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2))
    canvas.save(dst, "WEBP", quality=86, method=6)
    return note


if __name__ == "__main__":
    src_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    cfg = json.loads(Path(sys.argv[3]).read_text()) if len(sys.argv) > 3 else {}
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in sorted(src_dir.glob("*.jpg")):
        code = f.stem
        if code in cfg.get("excluir", []):
            print(code, "excluido", flush=True)
            continue
        MODEL = "u2net" if code in cfg.get("u2net", []) else "isnet-general-use"
        FORCE_ORIGINAL = code in cfg.get("original", [])
        print(code, MODEL if not FORCE_ORIGINAL else "-", studio(f, out_dir / f"{code}.webp"), flush=True)
