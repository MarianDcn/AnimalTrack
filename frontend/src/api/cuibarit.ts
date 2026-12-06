import type {
  CreateOuValues,
  CreateSerieValues,
  EclozeazaValues,
  Ou,
  SerieCuibarit,
  UpdateOuValues,
  UpdateSerieValues,
} from '../types/cuibarit';
import { apiClient } from './client';

export async function creazaSerie(values: CreateSerieValues): Promise<SerieCuibarit> {
  const { data } = await apiClient.post<SerieCuibarit>('/serii', values);
  return data;
}

export async function getSerie(id: string): Promise<SerieCuibarit> {
  const { data } = await apiClient.get<SerieCuibarit>(`/serii/${id}`);
  return data;
}

export async function actualizeazaSerie(
  id: string,
  values: UpdateSerieValues,
): Promise<SerieCuibarit> {
  const { data } = await apiClient.patch<SerieCuibarit>(`/serii/${id}`, values);
  return data;
}

export async function stergeSerie(id: string): Promise<void> {
  await apiClient.delete(`/serii/${id}`);
}

export async function adaugaOu(serieId: string, values: CreateOuValues): Promise<Ou> {
  const { data } = await apiClient.post<Ou>(`/serii/${serieId}/oua`, values);
  return data;
}

export async function actualizeazaOu(id: string, values: UpdateOuValues): Promise<Ou> {
  const { data } = await apiClient.patch<Ou>(`/oua/${id}`, values);
  return data;
}

export async function eclozeazaOu(id: string, values: EclozeazaValues): Promise<Ou> {
  const { data } = await apiClient.post<Ou>(`/oua/${id}/eclozeaza`, values);
  return data;
}
