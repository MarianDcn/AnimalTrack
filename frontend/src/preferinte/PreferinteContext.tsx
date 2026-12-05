import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { actualizeazaPreferinteServer, getPreferinteServer } from '../api/preferinte';
import { API_URL } from '../api/client';
import { useAuth } from '../auth/AuthContext';

export type TemaMod = 'deschis' | 'intunecat' | 'automat';
export type DensitateTabel = 'compacta' | 'confortabila';
export type MarimeText = 'normal' | 'mare';
export type PaginaImplicita = '/' | '/pasari' | '/perechi' | '/statistici';

export interface PreferinteInterfata {
  tema: TemaMod;
  culoarePrincipala: string;
  densitateTabele: DensitateTabel;
  marimeText: MarimeText;
  paginaImplicita: PaginaImplicita;
  /** Data URL (PNG/JPEG/WEBP, max 512x512) sau null pentru iconita implicita. */
  iconitaPersonalizata: string | null;
}

export const PREFERINTE_IMPLICITE: PreferinteInterfata = {
  tema: 'deschis',
  culoarePrincipala: '#2e7d32',
  densitateTabele: 'compacta',
  marimeText: 'normal',
  paginaImplicita: '/',
  iconitaPersonalizata: null,
};

export const CULORI_PRESTABILITE = [
  { nume: 'Verde', valoare: '#2e7d32' },
  { nume: 'Albastru', valoare: '#1565c0' },
  { nume: 'Mov', valoare: '#6a1b9a' },
  { nume: 'Portocaliu', valoare: '#ef6c00' },
  { nume: 'Turcoaz', valoare: '#00838f' },
  { nume: 'Rosu', valoare: '#c62828' },
];

const ICONITA_IMPLICITA = { href: '/favicon.svg', type: 'image/svg+xml' };

// Schimba iconita din tab-ul browserului. Linkul exista deja in index.html;
// il cream doar ca masura de siguranta.
function aplicaFavicon(dataUrl: string | null) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  if (dataUrl) {
    link.type = dataUrl.slice(5, dataUrl.indexOf(';')); // "data:image/png;base64,..." -> "image/png"
    link.href = dataUrl;
  } else {
    link.type = ICONITA_IMPLICITA.type;
    link.href = ICONITA_IMPLICITA.href;
  }
}

// Valorile originale din index.html (manifestul e adaugat la build de vite-plugin-pwa).
// Le retinem la prima schimbare, ca sa le putem pune la loc.
const originale = new Map<string, string>();

function seteazaLink(rel: string, href: string | null) {
  const link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) return;
  if (!originale.has(rel)) originale.set(rel, link.getAttribute('href') ?? '');
  link.href = href ?? originale.get(rel)!;
}

// Hash scurt al pozei: schimba URL-ul cand se schimba poza, ca browserul/telefonul
// sa nu ramana cu varianta veche din cache.
function versiuneIconita(dataUrl: string): string {
  let h = 0;
  for (let i = 0; i < dataUrl.length; i += 1) h = (Math.imul(31, h) + dataUrl.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// Pentru aplicatia instalata (PWA): manifestul si iconita iOS se iau de pe backend,
// personalizate pentru acest utilizator. Telefonul le citeste in momentul instalarii.
function aplicaIconitaPWA(utilizatorId: string | null, dataUrl: string | null) {
  if (!utilizatorId || !dataUrl) {
    seteazaLink('manifest', null);
    seteazaLink('apple-touch-icon', null);
    return;
  }
  const baza = `${API_URL.replace(/\/$/, '')}/preferinte/public/${utilizatorId}`;
  const v = versiuneIconita(dataUrl);
  seteazaLink('manifest', `${baza}/manifest.webmanifest?v=${v}`);
  seteazaLink('apple-touch-icon', `${baza}/iconita?v=${v}`);
}

const CHEIE_STOCARE = 'animaltrack.preferinteInterfata';

function incarcaPreferinte(): PreferinteInterfata {
  try {
    const bruta = localStorage.getItem(CHEIE_STOCARE);
    if (!bruta) return PREFERINTE_IMPLICITE;
    const parsate = JSON.parse(bruta) as Partial<PreferinteInterfata>;
    return { ...PREFERINTE_IMPLICITE, ...parsate };
  } catch {
    return PREFERINTE_IMPLICITE;
  }
}

function salveazaLocal(preferinte: PreferinteInterfata) {
  try {
    localStorage.setItem(CHEIE_STOCARE, JSON.stringify(preferinte));
  } catch {
    // localStorage indisponibil (mod privat etc.) - ramane doar sincronizarea cu serverul
  }
}

interface PreferinteContextValoare {
  preferinte: PreferinteInterfata;
  /** Aplica imediat local; promisiunea se respinge daca salvarea pe server esueaza. */
  actualizeazaPreferinte: (partiale: Partial<PreferinteInterfata>) => Promise<void>;
  reseteazaPreferinte: () => void;
}

const PreferinteContext = createContext<PreferinteContextValoare | null>(null);

export function usePreferinte(): PreferinteContextValoare {
  const ctx = useContext(PreferinteContext);
  if (!ctx) throw new Error('usePreferinte trebuie folosit in interiorul PreferinteProvider');
  return ctx;
}

export function PreferinteProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [preferinte, setPreferinte] = useState<PreferinteInterfata>(incarcaPreferinte);
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)');
  const utilizatorSincronizat = useRef<string | null>(null);

  // Oglindeste mereu ultima valoare a lui `preferinte`, ca operatiile din coada
  // (mai jos) sa poata citi starea reala din momentul in care chiar ruleaza,
  // nu din momentul in care au fost programate.
  const preferinteRef = useRef(preferinte);
  useEffect(() => {
    preferinteRef.current = preferinte;
  }, [preferinte]);

  // Cererile catre server se trimit una dupa alta (nu in paralel), ca sa nu poata
  // ajunge doua PATCH-uri intr-o ordine gresita si sa se suprascrie reciproc -
  // de exemplu migrarea initiala si o schimbare facuta chiar atunci de utilizator.
  const coadaSincronizare = useRef<Promise<unknown>>(Promise.resolve());
  function trimitePeCoada(operatie: () => Promise<unknown>) {
    coadaSincronizare.current = coadaSincronizare.current.then(operatie, operatie);
  }

  // La autentificare (sau la reincarcarea paginii cu o sesiune existenta), aducem
  // preferintele salvate pe cont, ca sa fie aceleasi pe orice dispozitiv. Daca acest
  // cont nu are inca nimic salvat pe server, urcam ce avem local (migrare unica).
  useEffect(() => {
    if (!user || utilizatorSincronizat.current === user.id) return;
    utilizatorSincronizat.current = user.id;

    trimitePeCoada(() =>
      getPreferinteServer()
        .then((dinServer) => {
          if (dinServer && Object.keys(dinServer).length > 0) {
            // Iconita tine strict de cont: nu o mostenim din localStorage (unde poate
            // fi ramasa de la alt utilizator logat inainte pe acelasi dispozitiv).
            const combinate = {
              ...preferinteRef.current,
              ...dinServer,
              iconitaPersonalizata: dinServer.iconitaPersonalizata ?? null,
            };
            salveazaLocal(combinate);
            setPreferinte(combinate);
          } else {
            // executat abia cand ii vine randul in coada, deci citeste starea
            // cea mai proaspata (poate include, intre timp, o schimbare a utilizatorului)
            // Iconita nu se migreaza: ce e local poate apartine altui cont.
            setPreferinte((prev) => {
              const faraIconita = { ...prev, iconitaPersonalizata: null };
              salveazaLocal(faraIconita);
              return faraIconita;
            });
            trimitePeCoada(() =>
              actualizeazaPreferinteServer({ ...preferinteRef.current, iconitaPersonalizata: null }).catch(
                () => {},
              ),
            );
          }
        })
        .catch(() => {
          // fara conexiune sau server indisponibil - continuam cu preferintele locale
        }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (user) return;
    utilizatorSincronizat.current = null;
    // La delogare stergem iconita din copia locala, ca urmatorul cont logat pe acest
    // dispozitiv sa nu o vada nici pentru o clipa. Ea ramane salvata pe server.
    setPreferinte((prev) => {
      if (prev.iconitaPersonalizata === null) return prev;
      const faraIconita = { ...prev, iconitaPersonalizata: null };
      salveazaLocal(faraIconita);
      return faraIconita;
    });
  }, [user]);

  function actualizeazaPreferinte(partiale: Partial<PreferinteInterfata>): Promise<void> {
    setPreferinte((prev) => {
      const actualizate = { ...prev, ...partiale };
      salveazaLocal(actualizate);
      return actualizate;
    });
    if (!user) return Promise.resolve();
    const rezultat = new Promise<void>((resolve, reject) => {
      trimitePeCoada(() =>
        actualizeazaPreferinteServer(partiale).then(
          () => resolve(),
          (err: unknown) => {
            // preferinta ramane aplicata local; cine a apelat decide daca anunta utilizatorul
            reject(err);
          },
        ),
      );
    });
    // Majoritatea apelurilor (tema, culoare...) nu asteapta rezultatul; fara acest
    // handler, un esec ar aparea in consola ca "Uncaught (in promise)".
    rezultat.catch(() => {});
    return rezultat;
  }

  function reseteazaPreferinte() {
    setPreferinte(PREFERINTE_IMPLICITE);
    salveazaLocal(PREFERINTE_IMPLICITE);
    if (user) {
      trimitePeCoada(() => actualizeazaPreferinteServer(PREFERINTE_IMPLICITE).catch(() => {}));
    }
  }

  // Iconita personalizata apare doar cat timp utilizatorul e logat;
  // pe pagina de login si dupa delogare revine iconita implicita.
  const iconitaActiva = user ? preferinte.iconitaPersonalizata : null;
  const idUtilizator = user?.id ?? null;
  useEffect(() => {
    aplicaFavicon(iconitaActiva);
    aplicaIconitaPWA(idUtilizator, iconitaActiva);
  }, [idUtilizator, iconitaActiva]);

  const modEfectiv: 'light' | 'dark' =
    preferinte.tema === 'automat'
      ? prefersDark
        ? 'dark'
        : 'light'
      : preferinte.tema === 'intunecat'
        ? 'dark'
        : 'light';

  const tema = useMemo(
    () =>
      createTheme({
        palette: {
          mode: modEfectiv,
          primary: { main: preferinte.culoarePrincipala },
          secondary: { main: '#ff8f00' },
        },
        shape: { borderRadius: 8 },
        typography: {
          fontSize: preferinte.marimeText === 'mare' ? 16 : 14,
        },
        components: {
          MuiTable: {
            defaultProps: {
              size: preferinte.densitateTabele === 'compacta' ? 'small' : 'medium',
            },
          },
        },
      }),
    [modEfectiv, preferinte.culoarePrincipala, preferinte.densitateTabele, preferinte.marimeText],
  );

  return (
    <PreferinteContext.Provider
      value={{ preferinte, actualizeazaPreferinte, reseteazaPreferinte }}
    >
      <ThemeProvider theme={tema}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </PreferinteContext.Provider>
  );
}
