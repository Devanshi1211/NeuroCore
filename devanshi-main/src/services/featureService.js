import { featuresData, categorizedFeatures } from '../data/features';
import { simulateDelay } from './api';

export const getFeaturesData = async () => {
  // Simulate network request
  await simulateDelay(300);
  
  // Later: return (await api.get('/features/core')).data;
  return featuresData;
};

export const getCategorizedFeatures = async () => {
  // Simulate network request
  await simulateDelay(300);
  
  // Later: return (await api.get('/features/categorized')).data;
  return categorizedFeatures;
};
