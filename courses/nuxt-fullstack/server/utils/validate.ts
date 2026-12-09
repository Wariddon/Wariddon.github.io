import type { H3Event } from "h3";
import { z } from "zod";

// อ่าน body/query แล้วตรวจด้วย zod: ผิดได้ 422 พร้อมบอกว่าช่องไหนผิด
export async function parseBody<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.infer<T>> {
  return check(schema, await readBody(event).catch(() => undefined));
}

export function parseQuery<T extends z.ZodType>(event: H3Event, schema: T): z.infer<T> {
  return check(schema, getQuery(event));
}

function check<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid input",
      data: { fields: z.flattenError(result.error).fieldErrors },
    });
  }
  return result.data;
}
