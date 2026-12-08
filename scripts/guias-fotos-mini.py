# Reduce una foto de las guías (máx. 560 px de ancho, calidad 50) y la saca en base64 para meterla dentro del HTML.
# Uso: python3 -I scripts/guias-fotos-mini.py <foto.jpg>
import base64, io, sys
from PIL import Image

im = Image.open(sys.argv[1]).convert('RGB')
if im.width > 560:
    im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS)
buf = io.BytesIO()
im.save(buf, 'JPEG', quality=50, optimize=True)
print(base64.b64encode(buf.getvalue()).decode())
