import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
  Context,
} from "aws-lambda";
import { createYoga } from "graphql-yoga";
import { schema } from "./schema.js";

const yoga = createYoga<{
  event: APIGatewayProxyEventV2;
  lambdaContext: Context;
}>({
  schema,
  landingPage: false,
});

export async function handler(
  event: APIGatewayProxyEventV2,
  lambdaContext: Context,
): Promise<APIGatewayProxyStructuredResultV2> {
  const url = new URL(
    event.rawPath + (event.rawQueryString ? `?${event.rawQueryString}` : ""),
    `https://${event.requestContext.domainName}`,
  );

  const response = await yoga.fetch(
    url,
    {
      method: event.requestContext.http.method,
      headers: event.headers as Record<string, string>,
      body:
        event.body != null
          ? event.isBase64Encoded
            ? Buffer.from(event.body, "base64")
            : event.body
          : undefined,
    },
    { event, lambdaContext },
  );

  const headers: Record<string, string> = {};
  response.headers.forEach((value, key) => {
    headers[key] = value;
  });

  return {
    statusCode: response.status,
    headers,
    body: await response.text(),
    isBase64Encoded: false,
  };
}
