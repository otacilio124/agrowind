import api from "./client";

export const listAlerts = () => api.get("/alerts/");
export const createAlert = (data) => api.post("/alerts/", data);
export const updateAlert = (id, data) => api.put(`/alerts/${id}/`, data);
export const deleteAlert = (id) => api.delete(`/alerts/${id}/`);

export const listNotifications = () => api.get("/notifications/");
