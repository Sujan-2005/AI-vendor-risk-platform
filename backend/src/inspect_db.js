import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/test';

async function run() {
  try {
    console.log('Connecting to MongoDB at:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI);
    console.log('Connected!');

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections in database:', collections.map(c => c.name));

    const usersCol = db.collection('users');

    // Get and print indexes
    try {
      const indexes = await usersCol.indexes();
      console.log('Indexes on users collection:', JSON.stringify(indexes, null, 2));

      // Check for clerkId_1 index
      const hasClerkIndex = indexes.some(idx => idx.name === 'clerkId_1');
      if (hasClerkIndex) {
        console.log('Dropping clerkId_1 index...');
        await usersCol.dropIndex('clerkId_1');
        console.log('Dropped clerkId_1 index successfully!');
      }
    } catch (e) {
      console.error('Error fetching/dropping indexes:', e.message);
    }

    // List all users to see what fields they have (without showing full passwords)
    const users = await usersCol.find({}).toArray();
    console.log(`Found ${users.length} users in the database.`);
    users.forEach((u, i) => {
      console.log(`User ${i + 1}:`);
      console.log(`  _id: ${u._id}`);
      console.log(`  email: ${u.email}`);
      console.log(`  firstName: ${u.firstName}`);
      console.log(`  lastName: ${u.lastName}`);
      console.log(`  role: ${u.role}`);
      console.log(`  passwordHash: ${u.passwordHash ? 'Defined (Length: ' + u.passwordHash.length + ')' : 'UNDEFINED'}`);
      console.log(`  keys: ${Object.keys(u).join(', ')}`);
    });

  } catch (error) {
    console.error('Error in script:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

run();
