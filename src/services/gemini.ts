export interface GenerateProductsOptions {
  apiKey: string;
  dtoSchema: string;
}

export async function generateMockProducts({ apiKey, dtoSchema }: GenerateProductsOptions): Promise<any[]> {
  const prompt = `
Generate exactly 5 realistic, high-quality mock products that strictly adhere to the following JSON structure or description:

${dtoSchema}

Requirements:
1. Return a valid JSON array containing exactly 5 product objects.
2. Do NOT wrap the array in another object (e.g. do not return { "products": [...] }, return [...] directly).
3. Do NOT include database-generated IDs (such as "id", "_id", or auto-incrementing fields) unless the schema explicitly requires the client to supply them.
4. Ensure the content is realistic, varied, and professional. Avoid generic placeholders (like "Product A", "test description", etc.).
5. Output ONLY the JSON array.
`;

  const models = ["gemini-2.5-flash", "gemini-1.5-flash"];
  let lastError: any = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const message = errorData?.error?.message || `API error (${response.status})`;
        throw new Error(`Gemini API Error: ${message}`);
      }

      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        throw new Error("Invalid response structure from Gemini API");
      }

      const parsed = JSON.parse(text.trim());
      if (Array.isArray(parsed)) {
        return parsed;
      } else if (parsed && typeof parsed === "object") {
        // If the model wrapped it anyway (e.g. { "products": [...] } or similar)
        const keys = Object.keys(parsed);
        for (const key of keys) {
          if (Array.isArray(parsed[key])) {
            return parsed[key];
          }
        }
        return [parsed];
      }
      throw new Error("Generated response is not an array or object of products");
    } catch (err: any) {
      lastError = err;
      // If the error message indicates the model wasn't found or isn't supported, try the next model
      if (
        err.message.includes("not found") ||
        err.message.includes("not supported") ||
        err.message.includes("404")
      ) {
        continue;
      }
      throw err;
    }
  }

  throw lastError || new Error("Failed to generate mock products with any of the attempted models");
}

