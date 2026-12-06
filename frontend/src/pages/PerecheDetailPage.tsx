import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import EggIcon from '@mui/icons-material/Egg';
import {
  actualizeazaOu,
  actualizeazaSerie,
  adaugaOu,
  creazaSerie,
  eclozeazaOu,
  stergeSerie,
} from '../api/cuibarit';
import { getPasari } from '../api/pasari';
import { getPereche, getSeriiPereche, stergePereche } from '../api/perechi';
import { PerecheFormDialog } from '../components/PerecheFormDialog';
import type { Pasare, SexPasare } from '../types/pasare';
import type { Pereche } from '../types/pereche';
import type { EclozeazaValues, Ou, SerieCuibarit, StatusOu } from '../types/cuibarit';

// Data de azi in ora locala, ca YYYY-MM-DD (toISOString ar da data UTC, gresita
// intre miezul noptii si ora 2-3 dimineata).
function azi(): string {
  const d = new Date();
  const luna = String(d.getMonth() + 1).padStart(2, '0');
  const zi = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${luna}-${zi}`;
}

const SEX_LABEL: Record<string, string> = {
  MASCUL: 'Mascul',
  FEMELA: 'Femela',
  NECUNOSCUT: 'Necunoscut',
};

const STATUS_OU_LABEL: Record<StatusOu, string> = {
  DEPUS: 'Depus',
  FECUNDAT: 'Fecundat',
  NEFECUNDAT: 'Nefecundat',
  ECLOZAT: 'Eclozat',
  PIERDUT: 'Pierdut',
};

const STATUS_OU_CULOARE: Record<StatusOu, 'default' | 'success' | 'error' | 'warning'> = {
  DEPUS: 'default',
  FECUNDAT: 'success',
  NEFECUNDAT: 'error',
  ECLOZAT: 'success',
  PIERDUT: 'error',
};

export function PerecheDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [pereche, setPereche] = useState<Pereche | null>(null);
  const [serii, setSerii] = useState<SerieCuibarit[] | null>(null);
  const [eroare, setEroare] = useState<string | null>(null);
  const [dialogSerieDeschis, setDialogSerieDeschis] = useState(false);
  const [serieEditata, setSerieEditata] = useState<SerieCuibarit | null>(null);
  const [ouEclozare, setOuEclozare] = useState<Ou | null>(null);
  // Dialogul pentru data oului: { serieId } = ou nou in acea serie, { ou } = editare.
  const [dialogOu, setDialogOu] = useState<{ serieId: string; ou?: Ou } | null>(null);
  const [dialogEditareDeschis, setDialogEditareDeschis] = useState(false);
  const [toatePasarile, setToatePasarile] = useState<Pasare[]>([]);

  async function incarca() {
    if (!id) return;
    try {
      const [perecheData, seriiData, toate] = await Promise.all([
        getPereche(id),
        getSeriiPereche(id),
        getPasari(),
      ]);
      setPereche(perecheData);
      setSerii(seriiData);
      setToatePasarile(toate);
    } catch {
      setEroare('Nu am putut incarca perechea');
    }
  }

  useEffect(() => {
    incarca();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onSchimbaStatus(ouId: string, status: StatusOu) {
    await actualizeazaOu(ouId, { status });
    incarca();
  }

  async function onStergeSerie(serie: SerieCuibarit) {
    const confirmat = confirm(
      serie.oua.length > 0
        ? `Stergi aceasta serie cuibar? Se sterg si cele ${serie.oua.length} oua asociate.`
        : 'Stergi aceasta serie cuibar?',
    );
    if (!confirmat) return;
    await stergeSerie(serie.id);
    incarca();
  }

  async function onStergePereche() {
    if (!pereche) return;
    const confirmat = confirm(
      `Stergi perechea ${pereche.mascul.nrInel} × ${pereche.femela.nrInel}? Se sterg si toate seriile cuibar si ouale asociate.`,
    );
    if (!confirmat) return;
    await stergePereche(pereche.id);
    navigate('/perechi');
  }

  if (eroare) return <Alert severity="error">{eroare}</Alert>;
  if (!pereche || !serii) return <Skeleton variant="rounded" height={300} />;

  return (
    <>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/perechi')} sx={{ mb: 2 }}>
        Inapoi la perechi
      </Button>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
          >
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 600 }}>
                <Link component={RouterLink} to={`/pasari/${pereche.mascul.id}`} underline="hover">
                  {pereche.mascul.nrInel}
                </Link>
                {' × '}
                <Link component={RouterLink} to={`/pasari/${pereche.femela.id}`} underline="hover">
                  {pereche.femela.nrInel}
                </Link>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Mascul: {pereche.mascul.nrInel}
                {pereche.mascul.rnc ? ` (${pereche.mascul.rnc})` : ''} · Femela:{' '}
                {pereche.femela.nrInel}
                {pereche.femela.rnc ? ` (${pereche.femela.rnc})` : ''}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
              <Chip
                label={pereche.status === 'ACTIVA' ? 'Activa' : 'Inactiva'}
                color={pereche.status === 'ACTIVA' ? 'success' : 'default'}
              />
              <Button
                size="small"
                startIcon={<EditIcon />}
                onClick={() => setDialogEditareDeschis(true)}
              >
                Editeaza
              </Button>
              <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={onStergePereche}>
                Sterge
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 1,
          mb: 2,
        }}
      >
        <Typography variant="h6">Serii cuibar</Typography>
        <Button variant="contained" size="small" onClick={() => setDialogSerieDeschis(true)}>
          Serie noua
        </Button>
      </Box>

      <Stack spacing={2}>
        {serii.map((serie, index) => (
          <Card key={serie.id} variant="outlined">
            <CardContent>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1}
                sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, mb: 1 }}
              >
                <Typography variant="subtitle1">
                  Seria {index + 1} — Imperechere:{' '}
                  {serie.dataImperechere
                    ? new Date(serie.dataImperechere).toLocaleDateString('ro-RO')
                    : '-'}
                  {serie.dataPrimOu &&
                    ` · Primul ou: ${new Date(serie.dataPrimOu).toLocaleDateString('ro-RO')}`}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
                  <Button
                    size="small"
                    startIcon={<EggIcon />}
                    onClick={() => setDialogOu({ serieId: serie.id })}
                  >
                    Adauga ou
                  </Button>
                  <IconButton size="small" onClick={() => setSerieEditata(serie)}>
                    <EditIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => onStergeSerie(serie)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
              <Divider sx={{ mb: 1 }} />

              {serie.oua.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Niciun ou adaugat inca.
                </Typography>
              )}

              <Stack spacing={1}>
                {serie.oua.map((ou) => (
                  <Stack
                    key={ou.id}
                    direction="row"
                    spacing={2}
                    sx={{ alignItems: 'center', py: 0.5, flexWrap: 'wrap', rowGap: 1 }}
                  >
                    <Typography variant="body2" sx={{ minWidth: 110 }}>
                      {new Date(ou.dataDepunere).toLocaleDateString('ro-RO')}
                      <IconButton
                        size="small"
                        aria-label="Editeaza data oului"
                        onClick={() => setDialogOu({ serieId: serie.id, ou })}
                      >
                        <EditIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Typography>
                    <Chip
                      size="small"
                      label={STATUS_OU_LABEL[ou.status]}
                      color={STATUS_OU_CULOARE[ou.status]}
                    />
                    <TextField
                      select
                      size="small"
                      value={ou.status}
                      onChange={(e) => onSchimbaStatus(ou.id, e.target.value as StatusOu)}
                      sx={{ width: 160 }}
                    >
                      {Object.entries(STATUS_OU_LABEL).map(([valoare, label]) => (
                        <MenuItem key={valoare} value={valoare}>
                          {label}
                        </MenuItem>
                      ))}
                    </TextField>
                    {ou.pasareId && ou.pasare ? (
                      <Link
                        component={RouterLink}
                        to={`/pasari/${ou.pasare.id}`}
                        variant="body2"
                        underline="hover"
                      >
                        {ou.pasare.nrInel}
                        {' · '}
                        {SEX_LABEL[ou.pasare.sex]}
                        {ou.pasare.mutatii.length > 0 ? ` · ${ou.pasare.mutatii.join(', ')}` : ''}
                      </Link>
                    ) : (
                      <Button size="small" onClick={() => setOuEclozare(ou)}>
                        Marcheaza eclozat → creeaza pasare
                      </Button>
                    )}
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        ))}

        {serii.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Nicio serie cuibar inca pentru aceasta pereche.
          </Typography>
        )}
      </Stack>

      <SerieFormDialog
        open={dialogSerieDeschis}
        perecheId={pereche.id}
        onClose={() => setDialogSerieDeschis(false)}
        onSaved={incarca}
      />

      <SerieFormDialog
        open={serieEditata !== null}
        perecheId={pereche.id}
        serie={serieEditata}
        onClose={() => setSerieEditata(null)}
        onSaved={incarca}
      />

      <OuFormDialog
        deschis={dialogOu !== null}
        serieId={dialogOu?.serieId ?? null}
        ou={dialogOu?.ou ?? null}
        onClose={() => setDialogOu(null)}
        onSaved={incarca}
      />

      <EclozeazaDialog ou={ouEclozare} onClose={() => setOuEclozare(null)} onSaved={incarca} />

      <PerecheFormDialog
        open={dialogEditareDeschis}
        onClose={() => setDialogEditareDeschis(false)}
        onSaved={incarca}
        pereche={pereche}
        masculi={toatePasarile.filter((p) => p.sex === 'MASCUL')}
        femele={toatePasarile.filter((p) => p.sex === 'FEMELA')}
      />
    </>
  );
}

function SerieFormDialog({
  open,
  perecheId,
  serie,
  onClose,
  onSaved,
}: {
  open: boolean;
  perecheId: string;
  serie?: SerieCuibarit | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [dataImperechere, setDataImperechere] = useState('');
  const [dataPrimOu, setDataPrimOu] = useState('');
  const [eroare, setEroare] = useState<string | null>(null);
  const editare = !!serie;

  useEffect(() => {
    if (open) {
      setDataImperechere(
        serie?.dataImperechere?.slice(0, 10) ??
          (editare ? '' : azi()),
      );
      setDataPrimOu(serie?.dataPrimOu?.slice(0, 10) ?? '');
      setEroare(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, serie]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setEroare(null);
    try {
      if (editare && serie) {
        await actualizeazaSerie(serie.id, {
          dataImperechere: dataImperechere || undefined,
          dataPrimOu: dataPrimOu || undefined,
        });
      } else {
        await creazaSerie({ perecheId, dataImperechere: dataImperechere || undefined });
      }
      onSaved();
      onClose();
    } catch {
      setEroare('Salvarea a esuat');
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{editare ? 'Editeaza seria cuibar' : 'Serie cuibar noua'}</DialogTitle>
      <form onSubmit={onSubmit}>
        <DialogContent>
          {eroare && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {eroare}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              label="Data imperecherii"
              type="date"
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
              value={dataImperechere}
              onChange={(e) => setDataImperechere(e.target.value)}
            />
            {editare && (
              <TextField
                label="Data primului ou"
                type="date"
                fullWidth
                slotProps={{ inputLabel: { shrink: true } }}
                value={dataPrimOu}
                onChange={(e) => setDataPrimOu(e.target.value)}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Anuleaza</Button>
          <Button type="submit" variant="contained">
            Salveaza
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function OuFormDialog({
  deschis,
  serieId,
  ou,
  onClose,
  onSaved,
}: {
  deschis: boolean;
  serieId: string | null;
  ou: Ou | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [dataDepunere, setDataDepunere] = useState('');
  const [eroare, setEroare] = useState<string | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);

  useEffect(() => {
    if (deschis) {
      setDataDepunere(ou ? ou.dataDepunere.slice(0, 10) : azi());
      setEroare(null);
    }
  }, [deschis, ou]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!serieId || !dataDepunere) return;
    setEroare(null);
    setSeSalveaza(true);
    try {
      if (ou) {
        await actualizeazaOu(ou.id, { dataDepunere });
      } else {
        await adaugaOu(serieId, { dataDepunere });
      }
      onSaved();
      onClose();
    } catch {
      setEroare('Salvarea a esuat');
    } finally {
      setSeSalveaza(false);
    }
  }

  return (
    <Dialog open={deschis} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{ou ? 'Editeaza data oului' : 'Ou nou'}</DialogTitle>
      <form onSubmit={onSubmit}>
        <DialogContent>
          {eroare && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {eroare}
            </Alert>
          )}
          <TextField
            label="Data depunerii"
            type="date"
            fullWidth
            required
            slotProps={{ inputLabel: { shrink: true } }}
            value={dataDepunere}
            onChange={(e) => setDataDepunere(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Anuleaza</Button>
          <Button type="submit" variant="contained" disabled={seSalveaza || !dataDepunere}>
            Salveaza
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

const STARE_INITIALA_ECLOZARE = (): EclozeazaValues => ({ nrInel: '', dataEclozare: azi() });

function EclozeazaDialog({
  ou,
  onClose,
  onSaved,
}: {
  ou: Ou | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [valori, setValori] = useState<EclozeazaValues>(STARE_INITIALA_ECLOZARE);
  const [eroare, setEroare] = useState<string | null>(null);
  const [seSalveaza, setSeSalveaza] = useState(false);

  useEffect(() => {
    if (ou) {
      setValori(STARE_INITIALA_ECLOZARE());
      setEroare(null);
    }
  }, [ou]);

  function actualizeaza<K extends keyof EclozeazaValues>(camp: K, val: EclozeazaValues[K]) {
    setValori((prev) => ({ ...prev, [camp]: val }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ou) return;
    setEroare(null);
    setSeSalveaza(true);
    try {
      await eclozeazaOu(ou.id, {
        ...valori,
        rnc: valori.rnc || undefined,
        dataEclozare: valori.dataEclozare || undefined,
        observatii: valori.observatii || undefined,
      });
      onSaved();
      onClose();
    } catch (err: unknown) {
      const mesaj =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Salvarea a esuat';
      setEroare(Array.isArray(mesaj) ? mesaj.join(', ') : mesaj);
    } finally {
      setSeSalveaza(false);
    }
  }

  return (
    <Dialog open={!!ou} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Ou eclozat — creeaza pasarea</DialogTitle>
      <form onSubmit={onSubmit}>
        <DialogContent>
          {eroare && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {eroare}
            </Alert>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Se completeaza automat tata/mama din aceasta pereche.
          </Typography>
          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField
                label="Nr. inel"
                fullWidth
                required
                value={valori.nrInel}
                onChange={(e) => actualizeaza('nrInel', e.target.value)}
              />
            </Grid>
            <Grid size={6}>
              <TextField
                label="Rnc"
                fullWidth
                value={valori.rnc ?? ''}
                onChange={(e) => actualizeaza('rnc', e.target.value)}
              />
            </Grid>
            <Grid size={6}>
              <TextField
                label="Data eclozarii"
                type="date"
                fullWidth
                slotProps={{ inputLabel: { shrink: true } }}
                value={valori.dataEclozare ?? ''}
                onChange={(e) => actualizeaza('dataEclozare', e.target.value)}
              />
            </Grid>
            <Grid size={6}>
              <TextField
                select
                label="Sex"
                fullWidth
                value={valori.sex ?? 'NECUNOSCUT'}
                onChange={(e) => actualizeaza('sex', e.target.value as SexPasare)}
              >
                <MenuItem value="MASCUL">Mascul</MenuItem>
                <MenuItem value="FEMELA">Femela</MenuItem>
                <MenuItem value="NECUNOSCUT">Necunoscut</MenuItem>
              </TextField>
            </Grid>
            <Grid size={12}>
              <Autocomplete
                multiple
                freeSolo
                options={[]}
                value={valori.mutatii ?? []}
                onChange={(_e, val) => actualizeaza('mutatii', val)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Culoare / Mutatie"
                    helperText="Scrie o valoare si apasa Enter; poti adauga mai multe"
                  />
                )}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                label="Observatii"
                fullWidth
                multiline
                minRows={2}
                value={valori.observatii ?? ''}
                onChange={(e) => actualizeaza('observatii', e.target.value)}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Anuleaza</Button>
          <Button type="submit" variant="contained" disabled={seSalveaza || !valori.nrInel}>
            Salveaza
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
