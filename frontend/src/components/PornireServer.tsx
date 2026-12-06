import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { API_URL } from '../api/client';

// Pe planul gratuit Render, backend-ul „adoarme” dupa ~15 minute fara cereri si are
// nevoie de aproximativ 30-60 de secunde sa porneasca. Pana raspunde, aratam un ecran
// de incarcare in loc de pagini goale sau erori.

const INTARZIERE_AFISARE_MS = 700; // sub acest prag (server treaz) nu apare nimic
const TIMEOUT_CERERE_MS = 10_000;
const PAUZA_INTRE_INCERCARI_MS = 2_000;
const RENUNTA_DUPA_MS = 120_000;

async function serverulRaspunde(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_CERERE_MS);
  try {
    const raspuns = await fetch(`${API_URL}/`, { signal: controller.signal, cache: 'no-store' });
    return raspuns.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

type Stare = 'verificare' | 'pregatit' | 'esuat';

export function PornireServer({ children }: { children: ReactNode }) {
  // Offline, aplicatia instalata trebuie sa porneasca oricum din cache.
  const [stare, setStare] = useState<Stare>(navigator.onLine ? 'verificare' : 'pregatit');
  const [arataEcran, setArataEcran] = useState(false);
  const [incercare, setIncercare] = useState(0);

  useEffect(() => {
    if (stare === 'pregatit') return;
    const timerAfisare = setTimeout(() => setArataEcran(true), INTARZIERE_AFISARE_MS);
    return () => clearTimeout(timerAfisare);
  }, [stare]);

  useEffect(() => {
    if (!navigator.onLine) return;
    let anulat = false;
    const start = Date.now();

    async function verifica() {
      while (!anulat) {
        if (await serverulRaspunde()) {
          if (!anulat) setStare('pregatit');
          return;
        }
        if (anulat) return;
        if (!navigator.onLine) {
          // a cazut conexiunea: nu blocam aplicatia, ea stie sa lucreze cu ce are in cache
          setStare('pregatit');
          return;
        }
        if (Date.now() - start > RENUNTA_DUPA_MS) {
          setStare('esuat');
          return;
        }
        await new Promise((r) => setTimeout(r, PAUZA_INTRE_INCERCARI_MS));
      }
    }

    setStare('verificare');
    verifica();
    return () => {
      anulat = true;
    };
  }, [incercare]);

  if (stare === 'pregatit') return <>{children}</>;
  if (!arataEcran && stare === 'verificare') return null;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        px: 3,
        textAlign: 'center',
      }}
    >
      {stare === 'verificare' ? (
        <>
          <CircularProgress />
          <Typography variant="h6">Se porneste serverul...</Typography>
          <Typography variant="body2" color="text.secondary">
            Dupa o perioada fara folosire serverul are nevoie de pana la un minut ca sa porneasca.
            Aplicatia se deschide singura.
          </Typography>
        </>
      ) : (
        <>
          <Typography variant="h6">Nu am putut contacta serverul</Typography>
          <Typography variant="body2" color="text.secondary">
            Verifica conexiunea la internet si incearca din nou.
          </Typography>
          <Button variant="contained" onClick={() => setIncercare((i) => i + 1)}>
            Incearca din nou
          </Button>
        </>
      )}
    </Box>
  );
}
