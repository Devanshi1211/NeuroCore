import { brainwavesData } from '../data/brainwaves';
import { simulateDelay } from './api';

export const getBrainwavesData = async () => {
  // Simulate network request
  await simulateDelay(300);
  
  // Later: return (await api.get('/brainwaves')).data;
  return brainwavesData;
};
