#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const axios = require('axios');

const [token, filePath] = process.argv.slice(2);

if (!token || !filePath) {
  console.error('Usage: upload <token> <file-path>');
  process.exit(1);
}

const UPLOAD_URL = 'http://localhost:3000/api/cli/upload';

const form = new FormData();
form.append('file', fs.createReadStream(filePath));

axios.post(UPLOAD_URL, form, {
  headers: {
    ...form.getHeaders(),
    'Authorization': `Bearer ${token}`,
  },
})
.then(response => {
  console.log('File uploaded successfully:', response.data.message);
})
.catch(error => {
  console.error('Error uploading file:', error.response ? error.response.data : error.message);
  process.exit(1);
});
