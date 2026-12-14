import { mkdir, readFile, writeFile } from 'node:fs/promises';
import openapiTS, { astToString } from 'openapi-typescript';

const source = process.env.API_OPENAPI_URL ?? 'http://localhost:8000/openapi.json';
const output = 'src/shared/infrastructure/api-types/schema.d.ts';
await mkdir('src/shared/infrastructure/api-types', { recursive: true });

const schemaSource = /^https?:\/\//.test(source)
  ? source
  : JSON.parse(await readFile(source, 'utf8'));
const schema = await openapiTS(schemaSource);
await writeFile(output, astToString(schema));
console.info(`Generated API types from ${source} -> ${output}`);
