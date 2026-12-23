import apiClient from './apiClient'
const unwrap = (r) => r?.data?.data ?? r?.data

export const getActiveDiscTest = async () => unwrap(await apiClient.get('/api/v1/candidate/disc/active'))
export const getLatestDiscResult = async () => unwrap(await apiClient.get('/api/v1/candidate/disc/result/latest'))
export const startDiscAttempt = async () => unwrap(await apiClient.post('/api/v1/candidate/disc/attempts'))
export const saveDiscAnswer = async (attemptId, questionId, choiceId) => unwrap(await apiClient.put(`/api/v1/candidate/disc/attempts/${attemptId}/answers`, { questionId, choiceId }))
export const submitDiscAttempt = async (attemptId) => unwrap(await apiClient.post(`/api/v1/candidate/disc/attempts/${attemptId}/submit`))
