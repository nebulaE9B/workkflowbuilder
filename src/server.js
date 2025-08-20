import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const express = require('express');
const cors = require('cors');
const { MongoClient } = require('mongodb');
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// MongoDB connection setup
// Set your MongoDB URI in the environment variable MONGO_URI

// "mongodb+srv://<user>:<password>@<cluster-url>?retryWrites=true&w=majority"

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://m220student:Ur1KnXufp22HByhY@mflix.wm8gp.mongodb.net/?retryWrites=true&w=majority&appName=mflix';
const DB_NAME = 'daap';
const COLLECTION_NAME = 'workflow_registry';

let db, workflowRegistry;

// Connect to MongoDB (no useUnifiedTopology option)
MongoClient.connect(MONGO_URI)
  .then(client => {
    db = client.db(DB_NAME);
    workflowRegistry = db.collection(COLLECTION_NAME);
    console.log('Connected to MongoDB');
    // Start server only after DB connection
    app.listen(PORT, () => {
      console.log(`Workflow API server running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to connect to MongoDB:', err);
    process.exit(1);
  });

app.get('/api/workflows', async (req, res) => {
  if (!workflowRegistry) {
    return res.status(503).json({ error: 'Database not connected' });
  }
  try {
    const workflows = await workflowRegistry.find({}).toArray();
    res.json(workflows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch workflows' });
  }
});

// POST /api/workflows - save a new workflow to MongoDB
app.post('/api/workflows', async (req, res) => {
  if (!workflowRegistry) {
    return res.status(503).json({ error: 'Database not connected' });
  }
  const workflow = req.body;
  try {
    const result = await workflowRegistry.insertOne(workflow);
    res.status(201).json({ success: true, id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save workflow' });
  }
});
