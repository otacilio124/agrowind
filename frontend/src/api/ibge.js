import axios from "axios";

const IBGE_BASE_URL = "https://servicodados.ibge.gov.br/api/v1/localidades";

// Cliente separado: aponta direto para a API pública do IBGE, sem os
// interceptors de autenticação usados para falar com o backend do AgroWind.
const ibge = axios.create({ baseURL: IBGE_BASE_URL, timeout: 15000 });

export const listStates = () => ibge.get("/estados?orderBy=nome");

export const listCitiesByState = (uf) =>
  ibge.get(`/estados/${uf}/municipios?orderBy=nome`);
