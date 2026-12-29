/**
 * Validates tool arguments against the input schemas published in tools.ts.
 */

import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { tools } from './tools.js';

const ajv = new AjvJsonSchemaValidator();
const validators = new Map(tools.map(tool => [tool.name, ajv.getValidator(tool.inputSchema)]));

/** Throws a readable error when the tool is unknown or its arguments don't match the schema. */
export function validateToolArgs(name: string, args: unknown): void {
  const validate = validators.get(name);
  if (!validate) throw new Error(`Unknown tool: ${name}`);

  const result = validate(args);
  if (!result.valid) throw new Error(`Invalid arguments for ${name}: ${result.errorMessage}`);
}
