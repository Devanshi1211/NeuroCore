import { teamData } from '../data/team';
import { simulateDelay } from './api';

export const getTeamData = async () => {
  // Simulate network request
  await simulateDelay(300);
  
  // Later: return (await api.get('/team')).data;
  return teamData;
};
