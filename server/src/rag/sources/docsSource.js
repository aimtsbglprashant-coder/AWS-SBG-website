import fs from 'fs/promises';
import path from 'path';

export async function loadDocsSources(docsDir) {
  const entries = await fs.readdir(docsDir, { withFileTypes: true }).catch(() => []);
  const docs = [];
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(md|txt)$/i.test(entry.name)) continue;
    const fullPath = path.join(docsDir, entry.name);
    const content = await fs.readFile(fullPath, 'utf8');
    docs.push({
      sourceKey: `doc:${entry.name}`,
      sourceType: 'doc',
      title: entry.name,
      url: '',
      text: content.trim(),
    });
  }
  return docs;
}
