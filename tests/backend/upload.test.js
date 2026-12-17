const request = require('supertest');
const app = require('../app');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');

// Get a token for an owner user
async function getAuthToken() {
  const User = require('../models/User');
  let owner = await User.findOne({ email: 'owner@gmail.com' });
  if (!owner) {
    owner = new User({ email: 'owner@gmail.com', passwordHash: 'test1234', roles: ['owner'] });
    await owner.save();
  }
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@gmail.com', password: 'test1234' });
  return res.body.token;
}

describe('Image Upload API', () => {
  let token;

  beforeAll(async () => {
    token = await getAuthToken();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('should upload an image successfully', async () => {
    const imagePath = path.join(__dirname, 'test-image.jpg');
    // Create a dummy image file for testing
    fs.writeFileSync(imagePath, 'fake image data');

    const res = await request(app)
      .post('/api/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', imagePath);

    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('imageUrl');
    expect(res.body.imageUrl).toMatch(/\/uploads\/image-.+\.jpg/);

    // Clean up the dummy file
    fs.unlinkSync(imagePath);
  });

  it('should return an error if no file is uploaded', async () => {
    const res = await request(app)
      .post('/api/upload/image')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('error', 'No file selected');
  });

  it('should return an error for non-image files', async () => {
    const textFilePath = path.join(__dirname, 'test-file.txt');
    fs.writeFileSync(textFilePath, 'this is not an image');

    const res = await request(app)
      .post('/api/upload/image')
      .set('Authorization', `Bearer ${token}`)
      .attach('image', textFilePath);

    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('error', 'Error: Images Only!');

    fs.unlinkSync(textFilePath);
  });
});
