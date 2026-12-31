import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { createHandler } from './handler.mjs';

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}), { marshallOptions: { removeUndefinedValues: true } });
const TableName = process.env.TABLE_NAME || 'Resumes';

const db = {
  async get(employeeId) {
    return (await client.send(new GetCommand({ TableName, Key: { employeeId }, ConsistentRead: true }))).Item;
  },
  async put(item, previousKeyHash) {
    await client.send(new PutCommand({
      TableName, Item: item,
      // Stops a second person claiming the same new ID between our read and write.
      ...(previousKeyHash
        ? { ConditionExpression: 'keyHash = :h', ExpressionAttributeValues: { ':h': previousKeyHash } }
        : { ConditionExpression: 'attribute_not_exists(keyHash)' }),
    }));
  },
};

export const handler = createHandler(db, {
  origin: process.env.ALLOWED_ORIGIN || '*',
  allowLegacyClaim: process.env.ALLOW_LEGACY_CLAIM === 'true',
});
