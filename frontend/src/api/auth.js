import api from "./client";

export const registerRequest = (payload) => api.post("/auth/register/", payload);

export const loginRequest = (payload) => api.post("/auth/login/", payload);

export const refreshRequest = (refresh) => api.post("/auth/refresh/", { refresh });

export const meRequest = () => api.get("/auth/me/");

export const updateMeRequest = (payload) => api.patch("/auth/me/", payload);

export const listTeamRequest = () => api.get("/auth/team/");

export const updateTeamMemberRequest = (id, payload) => api.patch(`/auth/team/${id}/`, payload);
