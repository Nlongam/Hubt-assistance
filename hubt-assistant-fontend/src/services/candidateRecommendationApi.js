import apiClient from './apiClient'
import {enrichRecommendations} from './admission2026'
const unwrap = (r) => r?.data?.data ?? r?.data
export const getLatestRecommendations = async () => enrichRecommendations(unwrap(await apiClient.get('/api/v1/candidate/recommendations/latest')))
export const generateRecommendations = async () => enrichRecommendations(unwrap(await apiClient.post('/api/v1/candidate/recommendations/generate')))
