import dns from 'dns';
import https from 'https';
import mongoose from 'mongoose';

let bucket = null;

const isLoopbackDnsOnly = () => {
  const servers = dns.getServers();
  return servers.length > 0 && servers.every((s) => s === '127.0.0.1' || s === '::1');
};

const fetchJson = (url) =>
  new Promise((resolve, reject) => {
    const req = https.get(url, { timeout: 6000 }, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (err) {
          reject(err);
        }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('DoH request timed out')));
  });

const resolveSrvToDirectUri = async (srvUri) => {
  const parsed = new URL(srvUri.replace('mongodb+srv://', 'https://'));
  const [srvRes, txtRes] = await Promise.all([
    fetchJson(`https://dns.google/resolve?name=_mongodb._tcp.${parsed.hostname}&type=SRV`),
    fetchJson(`https://dns.google/resolve?name=${parsed.hostname}&type=TXT`).catch(() => ({}))
  ]);

  const hosts = (srvRes.Answer || [])
    .map((ans) => ans.data?.trim().split(/\s+/))
    .filter((parts) => parts && parts.length >= 4)
    .map((parts) => `${parts[3].replace(/\.$/, '')}:${parts[2]}`);

  if (hosts.length === 0) {
    throw new Error(`No SRV records resolved for ${parsed.hostname}`);
  }

  const query = new URLSearchParams(parsed.search);
  const txtRaw = (txtRes.Answer?.[0]?.data || '').replace(/^"|"$/g, '');
  if (txtRaw) {
    const txtParams = new URLSearchParams(txtRaw);
    for (const [key, val] of txtParams) {
      if (!query.has(key)) query.set(key, val);
    }
  }
  if (!query.has('tls') && !query.has('ssl')) {
    query.set('tls', 'true');
  }

  const auth = parsed.username
    ? `${parsed.username}${parsed.password ? `:${parsed.password}` : ''}@`
    : '';
  return `mongodb://${auth}${hosts.join(',')}${parsed.pathname}?${query.toString()}`;
};

export const connectDB = async (uri) => {
  const mongoURI = uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/aws_sbg_aimt';

  // Work around local Windows DNS stubs (127.0.0.1) that refuse SRV/TXT lookups for mongodb+srv://
  if (mongoURI.startsWith('mongodb+srv://') && isLoopbackDnsOnly()) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  try {
    let conn;
    try {
      const poolOptions = {
        maxPoolSize: 20,
        minPoolSize: 2,
        maxIdleTimeMS: 60000,
        socketTimeoutMS: 20000,
        compressors: ['zlib']
      };
      conn = await mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 10000,
        ...poolOptions
      });
    } catch (firstErr) {
      if (mongoURI.startsWith('mongodb+srv://') && /querySrv|ETIMEOUT|ENOTFOUND/i.test(firstErr.message)) {
        try {
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          conn = await mongoose.connect(mongoURI, {
            serverSelectionTimeoutMS: 8000,
            maxPoolSize: 20,
            minPoolSize: 2,
            maxIdleTimeMS: 60000,
            socketTimeoutMS: 20000,
            compressors: ['zlib']
          });
        } catch (secondErr) {
          if (/querySrv|ETIMEOUT|ENOTFOUND/i.test(secondErr.message)) {
            const directUri = await resolveSrvToDirectUri(mongoURI);
            conn = await mongoose.connect(directUri, {
              serverSelectionTimeoutMS: 10000,
              maxPoolSize: 20,
              minPoolSize: 2,
              maxIdleTimeMS: 60000,
              socketTimeoutMS: 20000,
              compressors: ['zlib']
            });
          } else {
            throw secondErr;
          }
        }
      } else {
        throw firstErr;
      }
    }
    console.log(`[MongoDB] AWS SBG AIMT Connected: ${conn.connection.host}/${conn.connection.name}`);
    
    // Initialize GridFS bucket for persistent PDF certificates
    bucket = new mongoose.mongo.GridFSBucket(conn.connection.db, {
      bucketName: 'certificates'
    });
    console.log('[GridFS] certificates bucket initialized for AWS SBG');
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${error.message}`);
    throw error;
  }
};

export const getGridFSBucket = () => {
  if (!bucket) {
    if (mongoose.connection && mongoose.connection.db) {
      bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
        bucketName: 'certificates'
      });
      return bucket;
    }
    throw new Error('GridFS Bucket is not initialized. Database not connected.');
  }
  return bucket;
};
