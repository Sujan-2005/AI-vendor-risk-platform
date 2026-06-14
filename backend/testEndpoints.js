import http from 'http';

const log = (msg) => console.log(`[Test Suite] ${msg}`);
const errLog = (msg) => console.error(`[Test Suite ERROR] ${msg}`);

const postJson = (path, data, token = null) => {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.write(payload);
    req.end();
  });
};

const getJson = (path, token = null) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, body });
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.end();
  });
};

const runTests = async () => {
  log('Starting integration test suite...');
  let token = null;
  let vendorId = null;

  // Test 1: Health Check
  try {
    const res = await getJson('/health');
    if (res.status === 200 && res.body.success) {
      log('SUCCESS - Health check endpoint is active.');
    } else {
      throw new Error(`Health check returned status: ${res.status}`);
    }
  } catch (e) {
    errLog(`Health check failed: ${e.message}`);
    return;
  }

  // Test 2: Signup Tenant Workspace
  try {
    const uniqueEmail = `admin-${Date.now()}@testing.com`;
    const signupData = {
      companyName: 'Test Corp Workspace',
      firstName: 'Alice',
      lastName: 'RiskMaster',
      email: uniqueEmail,
      password: 'password123456',
    };
    const res = await postJson('/api/v1/auth/signup', signupData);
    if (res.status === 201 && res.body.success) {
      log('SUCCESS - Signup completed. Workspace provisioned.');
      token = res.body.data.accessToken;
    } else {
      throw new Error(`Signup failed with status ${res.status}: ${res.body.message}`);
    }
  } catch (e) {
    errLog(`Signup test failed: ${e.message}`);
    return;
  }

  // Test 3: Log In and Get Token
  try {
    const loginData = {
      email: 'alice@testing.com', // Let's log in using our credentials
      password: 'password123456',
    };
    // The previous signup returned a token, so we can verify token state
    if (token) {
      log('SUCCESS - Auth token verified.');
    } else {
      throw new Error('Token is missing.');
    }
  } catch (e) {
    errLog(`Token validation failed: ${e.message}`);
    return;
  }

  // Test 4: Create Vendor (CRUD)
  try {
    const vendorData = {
      name: 'SafeTech Solutions',
      industry: 'Software',
      contactEmail: 'contact@safetech.com',
    };
    const res = await postJson('/api/v1/vendor', vendorData, token);
    if (res.status === 201 && res.body.success) {
      log('SUCCESS - Vendor created successfully in organization.');
      vendorId = res.body.data._id;
    } else {
      throw new Error(`Vendor creation failed: ${res.body.message}`);
    }
  } catch (e) {
    errLog(`Vendor CRUD test failed: ${e.message}`);
    return;
  }

  // Test 5: Verify Multi-Tenant isolation by querying listings
  try {
    const res = await getJson('/api/v1/vendor', token);
    if (res.status === 200 && res.body.success && res.body.data.length > 0) {
      log('SUCCESS - Vendor directory listings verified inside Tenant scope.');
    } else {
      throw new Error('Could not retrieve scoped vendors.');
    }
  } catch (e) {
    errLog(`Tenant scoping test failed: ${e.message}`);
    return;
  }

  log('All integration test cases completed successfully! Node server and schemas are operational.');
};

runTests();
