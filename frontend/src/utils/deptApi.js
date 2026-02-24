import axios from 'axios';

// Dedicated client for department auth flows that should not be impacted by the main auth interceptor.
const deptApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default deptApi;
