// Pregateste o poza aleasa de utilizator ca iconita: o taie patrat pe centru,
// o micsoreaza la 512x512 (marimea ceruta de PWA pe Android) si o transforma in
// data URL, destul de mica incat sa incapa in preferintele salvate pe server
// (limita: 500.000 de caractere).

const LATURA = 512;
const LUNGIME_MAXIMA = 480_000;

function incarcaImagine(fisier: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fisier);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Fisierul ales nu este o imagine valida.'));
    };
    img.src = url;
  });
}

export async function pregatesteIconita(fisier: File): Promise<string> {
  if (!fisier.type.startsWith('image/')) {
    throw new Error('Alege un fisier imagine (PNG, JPG, SVG, WEBP).');
  }

  const img = await incarcaImagine(fisier);
  const latime = img.naturalWidth || LATURA; // SVG-urile fara dimensiuni pot raporta 0
  const inaltime = img.naturalHeight || LATURA;
  const latura = Math.min(latime, inaltime);

  const canvas = document.createElement('canvas');
  canvas.width = LATURA;
  canvas.height = LATURA;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browserul nu poate procesa imaginea.');

  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    (latime - latura) / 2,
    (inaltime - latura) / 2,
    latura,
    latura,
    0,
    0,
    LATURA,
    LATURA,
  );

  // PNG pastreaza transparenta; daca iese prea mare (de ex. o fotografie),
  // incercam formate comprimate.
  const variante = [
    canvas.toDataURL('image/png'),
    canvas.toDataURL('image/webp', 0.85),
    canvas.toDataURL('image/jpeg', 0.85),
    canvas.toDataURL('image/jpeg', 0.6),
  ];
  const potrivita = variante.find(
    (v) => /^data:image\/(png|jpeg|webp);/.test(v) && v.length <= LUNGIME_MAXIMA,
  );
  if (!potrivita) throw new Error('Imaginea este prea complexa. Incearca o poza mai simpla.');
  return potrivita;
}
