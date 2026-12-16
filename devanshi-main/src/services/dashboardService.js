import { mockDashboardData } from '../data/mockDashboardData';
import { simulateDelay } from './api';

export const getDashboardData = async () => {
  // Simulate network request
  await simulateDelay(600);
  
  // Later: return (await api.get('/dashboard')).data;
  return mockDashboardData;
};
