const http = require('http');

const data = JSON.stringify({
  email: 'admin@cre.com.bo',
  password: '123456'
});

const options = {
  hostname: 'localhost',
  port: 8080,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  let responseData = '';
  res.on('data', d => { responseData += d; });
  res.on('end', () => { console.log(responseData); });
});

req.on('error', error => {
  console.error(error);
});

req.write(data);
req.end();
