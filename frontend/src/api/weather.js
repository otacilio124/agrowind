import api from "./client";

export const getWeatherSettingsRequest = () => api.get("/weather/settings/");

export const updateWeatherSettingsRequest = (payload) => api.patch("/weather/settings/", payload);

export const refreshWeatherNowRequest = () => api.post("/weather/refresh/");
