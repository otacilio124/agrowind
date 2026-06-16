import api from "./client";

export const listProperties = () => api.get("/properties/");
export const getProperty = (id) => api.get(`/properties/${id}/`);
export const createProperty = (data) => api.post("/properties/", data);
export const updateProperty = (id, data) => api.put(`/properties/${id}/`, data);
export const deleteProperty = (id) => api.delete(`/properties/${id}/`);
export const getPropertyForecast = (id) => api.get(`/properties/${id}/forecast/`);

export const listPlots = (propertyId) =>
  api.get("/plots/", { params: propertyId ? { property: propertyId } : {} });
export const getPlot = (id) => api.get(`/plots/${id}/`);
export const createPlot = (data) => api.post("/plots/", data);
export const updatePlot = (id, data) => api.put(`/plots/${id}/`, data);
export const patchPlot = (id, data) => api.patch(`/plots/${id}/`, data);
export const deletePlot = (id) => api.delete(`/plots/${id}/`);
export const getPlotForecast = (id) => api.get(`/plots/${id}/forecast/`);
export const registerSpray = (id) => api.post(`/plots/${id}/register_spray/`);

export const listMarkers = (propertyId) =>
  api.get("/markers/", { params: propertyId ? { property: propertyId } : {} });
export const createMarker = (data) => api.post("/markers/", data);
export const updateMarker = (id, data) => api.patch(`/markers/${id}/`, data);
export const deleteMarker = (id) => api.delete(`/markers/${id}/`);

export const listPlotOperations = (params) => api.get("/plot-operations/", { params });
export const createPlotOperation = (data) => api.post("/plot-operations/", data);
export const updatePlotOperation = (id, data) => api.put(`/plot-operations/${id}/`, data);
export const deletePlotOperation = (id) => api.delete(`/plot-operations/${id}/`);
