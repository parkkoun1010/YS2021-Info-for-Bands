import axios from 'axios';

function createInstance() {
  return axios.create({
    baseURL: process.env.VUE_APP_API_URL,
  });
}

export const instance = createInstance();

// CREATE - posts
// POST - posts
// PUT - posts {id}
// DELETE - posts {id}
