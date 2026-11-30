import { api } from './client';

// Contract (Phase 4): GET /availability/search?pickup&return&location -> [{ id, name, brand, category,
// engineCc, transmission, pricePerDay, imageUrl, availableUnits }]
export const searchAvailability = (params) => api.get('/availability/search', { params });

// Public catalogue (no dates needed): [{ id, name, brand, category, engineCc, transmission, pricePerDay, imageUrl }]
export const listCatalogue = () => api.get('/bikes');
export const listCategories = () => api.get('/bikes/categories');
