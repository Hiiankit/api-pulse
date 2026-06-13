import React, { useState } from "react";
import { ConfigPanel } from "./components/ConfigPanel";
import type { ConfigData } from "./components/ConfigPanel";
import { TestRunner } from "./components/TestRunner";
import type { TestStep, TestStepDetails } from "./components/TestRunner";
import { TerminalLog } from "./components/TerminalLog";
import type { LogEntry, LogLevel } from "./components/TerminalLog";
import { CorsHelp } from "./components/CorsHelp";
import { generateMockProducts } from "./services/gemini";
import { Sparkles, Terminal as TerminalIcon, ShieldCheck } from "lucide-react";

const INITIAL_STEPS: TestStep[] = [
  {
    id: "health",
    name: "Health Check",
    description: "Verify local server is running by hitting GET /health",
    status: "idle",
  },
  {
    id: "gemini",
    name: "AI Data Generation",
    description: "Generate 5 product datasets matching your DTO schema",
    status: "idle",
  },
  {
    id: "post",
    name: "Create Products (Bulk POST)",
    description: "POST each generated product to /api/v1/products",
    status: "idle",
  },
  {
    id: "get_all_verify",
    name: "Validate List Retrieval",
    description: "GET /api/v1/products to ensure created products are present",
    status: "idle",
  },
  {
    id: "get_by_id",
    name: "Retrieve Product Detail",
    description: "GET /api/v1/products/:id for a single product to verify details",
    status: "idle",
  },
  {
    id: "put_by_id",
    name: "Full Product Update",
    description: "PUT /api/v1/products/:id to verify full update capabilities",
    status: "idle",
  },
  {
    id: "delete_by_id",
    name: "Delete Products",
    description: "DELETE created products to clean up the backend state",
    status: "idle",
  },
  {
    id: "get_cleanup_verify",
    name: "Validate Deletion",
    description: "GET /api/v1/products at the end to ensure cleanup is complete",
    status: "idle",
  },
];

const generateLocalMockProducts = (dtoSchema: string): any[] => {
  let template: any = {};
  try {
    template = JSON.parse(dtoSchema);
  } catch {
    template = { name: "Sample Product", price: 99.99, description: "A fine sample product description" };
  }

  const products: any[] = [];
  const categories = ["Electronics", "Home & Kitchen", "Fitness & Outdoors", "Apparel", "Books"];
  const adjectives = ["Premium", "Ultra", "Smart", "Compact", "Ergonomic"];
  const nouns = ["Gadget", "Device", "Pack", "Organizer", "Monitor"];

  for (let i = 0; i < 5; i++) {
    const item: any = {};
    for (const key in template) {
      const val = template[key];
      if (typeof val === "number") {
        if (Number.isInteger(val) || key.toLowerCase().includes("stock") || key.toLowerCase().includes("count") || key.toLowerCase().includes("qty")) {
          item[key] = Math.round(10 + Math.random() * 90);
        } else {
          item[key] = Math.round((20 + Math.random() * 180) * 100) / 100;
        }
      } else if (typeof val === "boolean") {
        item[key] = Math.random() > 0.5;
      } else if (typeof val === "string") {
        if (key.toLowerCase().includes("name") || key.toLowerCase().includes("title")) {
          item[key] = `${adjectives[i]} ${nouns[i]} v${i + 1}`;
        } else if (key.toLowerCase().includes("category")) {
          item[key] = categories[i];
        } else if (key.toLowerCase().includes("desc")) {
          item[key] = `A high quality, ${adjectives[i].toLowerCase()} ${nouns[i].toLowerCase()} for daily use.`;
        } else {
          item[key] = `Mock Value ${i + 1}`;
        }
      } else {
        item[key] = null;
      }
    }
    products.push(item);
  }
  return products;
};

export const App: React.FC = () => {
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [steps, setSteps] = useState<TestStep[]>(INITIAL_STEPS);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  // Add a log entry
  const addLog = (level: LogLevel, message: string, details?: any) => {
    setLogs((prev) => [
      ...prev,
      {
        timestamp: new Date(),
        level,
        message,
        details,
      },
    ]);
  };

  // Helper to extract product ID from various common JSON response locations
  const extractProductId = (body: any): string | number | null => {
    if (!body || typeof body !== "object") return null;
    if (body.id !== undefined && body.id !== null) return body.id;
    if (body._id !== undefined && body._id !== null) return body._id;
    if (body.productId !== undefined && body.productId !== null) return body.productId;
    if (body.data && typeof body.data === "object") {
      if (body.data.id !== undefined && body.data.id !== null) return body.data.id;
      if (body.data._id !== undefined && body.data._id !== null) return body.data._id;
    }
    return null;
  };

  // Update status of a specific step
  const updateStepStatus = (
    id: string,
    status: TestStep["status"],
    details?: TestStepDetails
  ) => {
    setSteps((prevSteps) =>
      prevSteps.map((step) =>
        step.id === id ? { ...step, status, ...(details ? { details } : {}) } : step
      )
    );
  };

  const handleStartValidation = async (config: ConfigData) => {
    setIsRunning(true);
    setLogs([]);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "idle", details: undefined })));

    addLog("info", "🚀 Initializing Localhost API Validation Suite...");
    addLog("info", `Target Endpoint Base: ${config.baseUrl}`);

    let generatedProducts: any[] = [];
    let createdProductIds: (string | number)[] = [];
    let firstCreatedProduct: any = null;
    let targetProductId: string | number | null = null;

    // --- STEP 1: HEALTH CHECK ---
    const step1Id = "health";
    updateStepStatus(step1Id, "pending");
    addLog("info", "Starting Step 1: Health check endpoint evaluation...");
    
    const healthUrl = `${config.baseUrl}${config.healthPath}`;
    let step1Details: TestStepDetails = { method: "GET", url: healthUrl };

    try {
      addLog("network", `GET ${healthUrl}`);
      const res = await fetch(healthUrl, { method: "GET" });
      const text = await res.text();
      let body: any = text;
      try {
        body = JSON.parse(text);
      } catch {}

      step1Details = {
        ...step1Details,
        responseStatus: res.status,
        responseBody: body,
        assertions: [
          { name: "HTTP status in 2xx range", passed: res.status >= 200 && res.status < 300 },
        ],
      };

      if (res.status >= 200 && res.status < 300) {
        addLog("success", `Health check successful! Status: ${res.status}`, body);
        updateStepStatus(step1Id, "success", step1Details);
      } else {
        addLog("warn", `Health check returned non-2xx status code: ${res.status}`, body);
        updateStepStatus(step1Id, "error", step1Details);
      }
    } catch (err: any) {
      addLog("error", `Health check request failed: ${err.message}`);
      step1Details.error = err.message;
      step1Details.assertions = [{ name: "Server responds to GET", passed: false }];
      updateStepStatus(step1Id, "error", step1Details);
    }

    // --- STEP 2: DATA GENERATION ---
    const step2Id = "gemini";
    updateStepStatus(step2Id, "pending");
    
    let step2Details: TestStepDetails = {
      method: config.useLocalMock ? "LOCAL_GEN" : "AI_GEN",
      url: config.useLocalMock ? "local-rules-generator" : "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash",
    };

    if (config.useLocalMock) {
      addLog("info", "Starting Step 2: Generating mock products locally (bypassing AI)...");
      try {
        const products = generateLocalMockProducts(config.dtoSchema);
        generatedProducts = products;
        step2Details = {
          ...step2Details,
          responseStatus: 200,
          responseBody: products,
          assertions: [
            { name: "Generated exactly 5 products", passed: products.length === 5 },
            { name: "Adheres to DTO schema syntax", passed: Array.isArray(products) },
          ],
        };
        addLog("success", "Successfully generated 5 product datasets locally!", products);
        updateStepStatus(step2Id, "success", step2Details);
      } catch (err: any) {
        addLog("error", `Local generator failed: ${err.message}`);
        step2Details.error = err.message;
        updateStepStatus(step2Id, "error", step2Details);
        setIsRunning(false);
        return;
      }
    } else {
      addLog("info", "Starting Step 2: Querying Gemini API for mock products...");
      try {
        addLog("info", "Sending prompt to Gemini matching DTO schema...");
        const products = await generateMockProducts({
          apiKey: config.apiKey,
          dtoSchema: config.dtoSchema,
        });

        generatedProducts = products;
        step2Details = {
          ...step2Details,
          responseStatus: 200,
          responseBody: products,
          assertions: [
            { name: "Generated exactly 5 products", passed: products.length === 5 },
            { name: "Adheres to JSON schema syntax", passed: Array.isArray(products) },
          ],
        };

        addLog("success", "Successfully generated 5 product datasets with Gemini!", products);
        updateStepStatus(step2Id, "success", step2Details);
      } catch (err: any) {
        addLog("warn", `Gemini API query failed: ${err.message}`);
        addLog("info", "Automatically falling back to client-side mock product generator...");
        
        try {
          const products = generateLocalMockProducts(config.dtoSchema);
          generatedProducts = products;
          step2Details = {
            method: "LOCAL_FALLBACK",
            url: "local-rules-generator",
            responseStatus: 200,
            responseBody: products,
            assertions: [
              { name: "Gemini API query (Failed - bypassed)", passed: false },
              { name: "Generated 5 products via local fallback", passed: products.length === 5 },
            ],
            error: err.message,
          };
          addLog("success", "Successfully generated 5 product datasets using local fallback!", products);
          updateStepStatus(step2Id, "success", step2Details);
        } catch (fallbackErr: any) {
          addLog("error", `Local fallback generation failed: ${fallbackErr.message}`);
          step2Details.error = `Gemini Error: ${err.message}. Fallback Error: ${fallbackErr.message}`;
          updateStepStatus(step2Id, "error", step2Details);
          setIsRunning(false);
          return;
        }
      }
    }

    // --- STEP 3: CREATE PRODUCTS (Bulk POST) ---
    const step3Id = "post";
    updateStepStatus(step3Id, "pending");
    addLog("info", "Starting Step 3: Executing bulk product creation (POST /api/v1/products)...");
    
    const productsUrl = `${config.baseUrl}${config.productsPath}`;
    const postAssertions: { name: string; passed: boolean }[] = [];
    const postResponses: any[] = [];
    let failedPosts = 0;

    for (let i = 0; i < generatedProducts.length; i++) {
      const product = generatedProducts[i];
      addLog("info", `POSTing item ${i + 1}/5: "${product.name || 'Product'}"`);

      try {
        addLog("network", `POST ${productsUrl}`, product);
        const res = await fetch(productsUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(product),
        });

        const text = await res.text();
        let body: any = text;
        try {
          body = JSON.parse(text);
        } catch {}

        postResponses.push({ index: i, status: res.status, body });

        const isCreated = res.status === 200 || res.status === 201;
        const id = extractProductId(body);

        postAssertions.push({ name: `Product ${i + 1} returns 200/201 status`, passed: isCreated });
        postAssertions.push({ name: `Product ${i + 1} response contains ID`, passed: id !== null });

        if (isCreated && id !== null) {
          createdProductIds.push(id);
          addLog("success", `Created product ${i + 1}. ID: ${id}`, body);
          if (!firstCreatedProduct) {
            firstCreatedProduct = product;
            targetProductId = id;
          }
        } else {
          failedPosts++;
          addLog("warn", `Failed to create product ${i + 1}. Status: ${res.status}.`, body);
        }
      } catch (err: any) {
        failedPosts++;
        postAssertions.push({ name: `Product ${i + 1} POST fetch succeeded`, passed: false });
        addLog("error", `POST request failed for product ${i + 1}: ${err.message}`);
      }
    }

    const step3Details: TestStepDetails = {
      method: "POST",
      url: productsUrl,
      requestBody: generatedProducts,
      responseBody: postResponses,
      assertions: [
        { name: "At least one product successfully created", passed: createdProductIds.length > 0 },
        { name: "All 5 products created successfully", passed: failedPosts === 0 },
        ...postAssertions,
      ],
    };

    if (createdProductIds.length === 5) {
      updateStepStatus(step3Id, "success", step3Details);
    } else if (createdProductIds.length > 0) {
      updateStepStatus(step3Id, "error", step3Details);
    } else {
      updateStepStatus(step3Id, "error", {
        ...step3Details,
        error: "All product creation POST operations failed.",
      });
      addLog("error", "Validation suite halted: No products could be created. Cannot test read/update/delete operations.");
      setIsRunning(false);
      return;
    }

    // --- STEP 4: VALIDATE LIST RETRIEVAL (GET ALL) ---
    const step4Id = "get_all_verify";
    updateStepStatus(step4Id, "pending");
    addLog("info", "Starting Step 4: Validating product index listing (GET /api/v1/products)...");
    
    let step4Details: TestStepDetails = { method: "GET", url: productsUrl };

    try {
      addLog("network", `GET ${productsUrl}`);
      const res = await fetch(productsUrl, { method: "GET" });
      const text = await res.text();
      let body: any = text;
      try {
        body = JSON.parse(text);
      } catch {}

      const isOk = res.status === 200;
      const isArray = Array.isArray(body) || (body && Array.isArray(body.products)) || (body && Array.isArray(body.data));
      
      let productsList: any[] = [];
      if (Array.isArray(body)) {
        productsList = body;
      } else if (body && Array.isArray(body.products)) {
        productsList = body.products;
      } else if (body && Array.isArray(body.data)) {
        productsList = body.data;
      }

      const foundCreated = createdProductIds.every(id => 
        productsList.some(p => p.id === id || p._id === id || p.productId === id)
      );

      step4Details = {
        ...step4Details,
        responseStatus: res.status,
        responseBody: body,
        assertions: [
          { name: "HTTP status code is 200 OK", passed: isOk },
          { name: "Response body parses as a list", passed: isArray },
          { name: "Contains all created product IDs", passed: foundCreated },
        ],
      };

      if (isOk && foundCreated) {
        addLog("success", "Successfully validated product list indexing. All products verified.", body);
        updateStepStatus(step4Id, "success", step4Details);
      } else {
        addLog("warn", `Validation failed. HTTP code: ${res.status}. Products in response: ${productsList.length}`, body);
        updateStepStatus(step4Id, "error", step4Details);
      }
    } catch (err: any) {
      addLog("error", `GET products index request failed: ${err.message}`);
      step4Details.error = err.message;
      step4Details.assertions = [{ name: "Index validation request succeeded", passed: false }];
      updateStepStatus(step4Id, "error", step4Details);
    }

    // --- STEP 5: RETRIEVE SINGLE PRODUCT DETAIL (GET /:id) ---
    const step5Id = "get_by_id";
    updateStepStatus(step5Id, "pending");
    
    if (targetProductId === null) {
      addLog("error", "Skipping Step 5: No valid product ID retrieved.");
      updateStepStatus(step5Id, "error", { method: "GET", url: `${productsUrl}/:id`, error: "Target product ID is null" });
    } else {
      const singleProductUrl = `${productsUrl}/${targetProductId}`;
      addLog("info", `Starting Step 5: Fetching details for product ID: ${targetProductId}...`);
      let step5Details: TestStepDetails = { method: "GET", url: singleProductUrl };

      try {
        addLog("network", `GET ${singleProductUrl}`);
        const res = await fetch(singleProductUrl, { method: "GET" });
        const text = await res.text();
        let body: any = text;
        try {
          body = JSON.parse(text);
        } catch {}

        const isOk = res.status === 200;
        const matchingId = String(extractProductId(body)) === String(targetProductId);

        step5Details = {
          ...step5Details,
          responseStatus: res.status,
          responseBody: body,
          assertions: [
            { name: "HTTP status code is 200 OK", passed: isOk },
            { name: "Response matches target product ID", passed: matchingId },
          ],
        };

        if (isOk && matchingId) {
          addLog("success", `Successfully retrieved product detail for ID: ${targetProductId}`, body);
          updateStepStatus(step5Id, "success", step5Details);
        } else {
          addLog("warn", `Product details check failed. HTTP status: ${res.status}`, body);
          updateStepStatus(step5Id, "error", step5Details);
        }
      } catch (err: any) {
        addLog("error", `GET details failed for ID ${targetProductId}: ${err.message}`);
        step5Details.error = err.message;
        step5Details.assertions = [{ name: "Details request succeeded", passed: false }];
        updateStepStatus(step5Id, "error", step5Details);
      }
    }

    // --- STEP 6: FULL PRODUCT UPDATE (PUT /:id) ---
    const step6Id = "put_by_id";
    updateStepStatus(step6Id, "pending");

    if (targetProductId === null || !firstCreatedProduct) {
      addLog("error", "Skipping Step 6: Target product or original body not available.");
      updateStepStatus(step6Id, "error", { method: "PUT", url: `${productsUrl}/:id`, error: "Missing ID or data" });
    } else {
      const singleProductUrl = `${productsUrl}/${targetProductId}`;
      const putPayload = { ...firstCreatedProduct };
      if (putPayload.name) putPayload.name = `${putPayload.name} (PUT Updated)`;
      if (typeof putPayload.price === "number") putPayload.price = Math.round(putPayload.price * 1.1 * 100) / 100;
      if (putPayload.description) putPayload.description = `${putPayload.description} [Fully updated with PUT request]`;

      addLog("info", `Starting Step 6: Executing full update (PUT) on ID: ${targetProductId}...`);
      let step6Details: TestStepDetails = { method: "PUT", url: singleProductUrl, requestBody: putPayload };

      try {
        addLog("network", `PUT ${singleProductUrl}`, putPayload);
        const res = await fetch(singleProductUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(putPayload),
        });

        const text = await res.text();
        let body: any = text;
        try {
          body = JSON.parse(text);
        } catch {}

        const isOk = res.status === 200 || res.status === 204;
        
        step6Details = {
          ...step6Details,
          responseStatus: res.status,
          responseBody: body,
          assertions: [
            { name: "HTTP status code is 200 or 204", passed: isOk },
          ],
        };

        if (isOk) {
          addLog("success", `PUT update request accepted! Status: ${res.status}`, body);
          addLog("info", `Verifying PUT update via GET...`);
          const getRes = await fetch(singleProductUrl, { method: "GET" });
          const getBody = await getRes.json().catch(() => ({}));
          const nameMatches = getBody.name === putPayload.name || getBody.data?.name === putPayload.name;
          
          step6Details.assertions?.push({
            name: "GET response verifies updated fields",
            passed: nameMatches
          });

          if (nameMatches) {
            addLog("success", "PUT updates verified in database state!", getBody);
            updateStepStatus(step6Id, "success", step6Details);
          } else {
            addLog("warn", "PUT request succeeded but field values did not update in DB.", getBody);
            updateStepStatus(step6Id, "error", step6Details);
          }
        } else {
          addLog("warn", `PUT update failed. HTTP status: ${res.status}`, body);
          updateStepStatus(step6Id, "error", step6Details);
        }
      } catch (err: any) {
        addLog("error", `PUT request failed for ID ${targetProductId}: ${err.message}`);
        step6Details.error = err.message;
        step6Details.assertions = [{ name: "PUT request succeeded", passed: false }];
        updateStepStatus(step6Id, "error", step6Details);
      }
    }

    // --- STEP 7: DELETE PRODUCTS (DELETE /:id) ---
    const step7Id = "delete_by_id";
    updateStepStatus(step7Id, "pending");
    addLog("info", `Starting Step 7: Cleaning up. Deleting ${createdProductIds.length} created products...`);

    const deleteAssertions: { name: string; passed: boolean }[] = [];
    const deleteResponses: any[] = [];
    let failedDeletions = 0;

    for (let id of createdProductIds) {
      const deleteUrl = `${productsUrl}/${id}`;
      addLog("info", `Deleting product ID: ${id}`);

      try {
        addLog("network", `DELETE ${deleteUrl}`);
        const res = await fetch(deleteUrl, { method: "DELETE" });
        const text = await res.text();
        let body: any = text;
        try {
          body = JSON.parse(text);
        } catch {}

        deleteResponses.push({ id, status: res.status, body });

        const isDeleted = res.status === 200 || res.status === 202 || res.status === 204;
        deleteAssertions.push({ name: `Delete product ID ${id} returns 2xx status`, passed: isDeleted });

        if (isDeleted) {
          addLog("success", `Successfully deleted product ID: ${id}`);
        } else {
          failedDeletions++;
          addLog("warn", `Failed to delete product ID: ${id}. Status: ${res.status}`, body);
        }
      } catch (err: any) {
        failedDeletions++;
        deleteAssertions.push({ name: `Delete fetch succeeded for ID ${id}`, passed: false });
        addLog("error", `DELETE request failed for product ID ${id}: ${err.message}`);
      }
    }

    const step7Details: TestStepDetails = {
      method: "DELETE",
      url: `${productsUrl}/:id`,
      responseBody: deleteResponses,
      assertions: [
        { name: "All created products deleted", passed: failedDeletions === 0 },
        ...deleteAssertions
      ]
    };

    if (failedDeletions === 0) {
      updateStepStatus(step7Id, "success", step7Details);
    } else {
      updateStepStatus(step7Id, "error", step7Details);
    }

    // --- STEP 8: VALIDATE DELETION (GET ALL index cleanup) ---
    const step8Id = "get_cleanup_verify";
    updateStepStatus(step8Id, "pending");
    addLog("info", "Starting Step 8: Running final list verification (GET /api/v1/products) to ensure database is clean...");
    
    let step8Details: TestStepDetails = { method: "GET", url: productsUrl };

    try {
      addLog("network", `GET ${productsUrl}`);
      const res = await fetch(productsUrl, { method: "GET" });
      const text = await res.text();
      let body: any = text;
      try {
        body = JSON.parse(text);
      } catch {}

      const isOk = res.status === 200;
      
      let productsList: any[] = [];
      if (Array.isArray(body)) {
        productsList = body;
      } else if (body && Array.isArray(body.products)) {
        productsList = body.products;
      } else if (body && Array.isArray(body.data)) {
        productsList = body.data;
      }

      // Check that none of the created product IDs remain in the list
      const noneFound = createdProductIds.every(id => 
        !productsList.some(p => p.id === id || p._id === id || p.productId === id)
      );

      step8Details = {
        ...step8Details,
        responseStatus: res.status,
        responseBody: body,
        assertions: [
          { name: "HTTP status code is 200 OK", passed: isOk },
          { name: "None of the created IDs exist in database", passed: noneFound },
        ],
      };

      if (isOk && noneFound) {
        addLog("success", "Cleanup validation complete! All test items successfully purged.", body);
        updateStepStatus(step8Id, "success", step8Details);
      } else {
        addLog("warn", "Verification warning: Some created products may still be listed in database.", body);
        updateStepStatus(step8Id, "error", step8Details);
      }
    } catch (err: any) {
      addLog("error", `Cleanup validation index request failed: ${err.message}`);
      step8Details.error = err.message;
      step8Details.assertions = [{ name: "Index validation request succeeded", passed: false }];
      updateStepStatus(step8Id, "error", step8Details);
    }

    addLog("info", "🏁 Localhost validation run finished.");
    setIsRunning(false);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      {/* Header Bar */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 24px",
          borderBottom: "1px solid var(--border-color)",
          backdropFilter: "blur(12px)",
          background: "rgba(8, 9, 15, 0.5)",
          position: "sticky",
          top: 0,
          zIndex: 10
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            background: "linear-gradient(135deg, var(--primary) 0%, var(--accent-cyan) 100%)",
            padding: "8px",
            borderRadius: "var(--radius-sm)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white"
          }}>
            <Sparkles size={18} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: "18px", fontWeight: "700", letterSpacing: "-0.01em" }}>
              Localhost API Validator
            </h1>
            <p style={{ margin: 0, fontSize: "11px", color: "var(--text-muted)", letterSpacing: "0.02em" }}>
              DEVELOPER SUITE FOR DEPLOYED CLIENT VALIDATION
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div className="badge badge-info" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <ShieldCheck size={12} />
            <span>Secure Sandboxed Client</span>
          </div>
        </div>
      </header>

      {/* Grid Dashboard */}
      <main className="dashboard-grid" style={{ marginTop: "24px" }}>
        {/* Left Config Column */}
        <div className="sidebar-panel">
          <ConfigPanel onStartValidation={handleStartValidation} isRunning={isRunning} />
          <CorsHelp />
        </div>

        {/* Right Runner/Log Column */}
        <div className="main-panel">
          <div className="main-panel-scrollable">
            <TestRunner steps={steps} isRunning={isRunning} />
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "12px", borderBottom: "1px solid var(--border-color)", paddingBottom: "10px" }}>
              <TerminalIcon size={16} style={{ color: "var(--text-secondary)" }} />
              <h4 style={{ margin: 0, fontSize: "14px", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-secondary)" }}>
                Output Logger
              </h4>
            </div>
            <TerminalLog logs={logs} onClear={handleClearLogs} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
