import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401 && error.config.url !== '/login') {
    localStorage.clear()
    window.location.assign('/login')
  }
  return Promise.reject(error)
})

export const errorText = (e) => e.response?.data?.message || 'Something went wrong. Check the server and try again.'
export default api
